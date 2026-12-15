import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CLI_PATH = path.join(REPO_ROOT, 'bin', 'kruai.js');

function runCli(args, cwd = REPO_ROOT) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '');
}

function makeTempDir(prefix = 'kruai-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

test('CLI help, version, unknown command, and invalid --ide flag', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

  const helpRes = runCli(['--help']);
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /PENGGUNAAN:/);
  assert.match(helpRes.stdout, /update/);
  assert.match(helpRes.stdout, /--ide/);
  assert.match(helpRes.stdout, /--with-hooks/);

  const verRes = runCli(['--version']);
  assert.equal(verRes.status, 0);
  assert.equal(verRes.stdout.trim(), `v${pkg.version}`);

  const unknownRes = runCli(['perintah-ngawur']);
  assert.equal(unknownRes.status, 1);

  const badIdeRes = runCli(['init', '--ide', 'vscode-unknown']);
  assert.equal(badIdeRes.status, 1);
  assert.match(badIdeRes.stderr, /tidak valid/);
});

test('Guard src === dest rejects init and update on KruAI source repo', () => {
  const initSelf = runCli(['init', '.']);
  assert.equal(initSelf.status, 1);
  assert.match(initSelf.stderr, /repositori sumber KruAI sendiri/);

  const updateSelf = runCli(['update', '.']);
  assert.equal(updateSelf.status, 1);
  assert.match(updateSelf.stderr, /repositori sumber KruAI sendiri/);
});

test('init creates Core-6 .agents without internal docs/, 4-col glossary, and doctor validates 14/14', () => {
  const tmpDir = makeTempDir();
  try {
    const emptyDoctor = runCli(['doctor'], tmpDir);
    assert.equal(emptyDoctor.status, 1);

    const initRes = runCli(['init', tmpDir]);
    assert.equal(initRes.status, 0, initRes.stderr);

    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'rules', 'team-protocol.md')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'docs')), false);
    assert.equal(fs.existsSync(path.join(tmpDir, 'docs', 'decisions.md')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'skills', 'role-inspektur', 'SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'skills', 'role-devops', 'SKILL.md')), false);

    const glossary = fs.readFileSync(path.join(tmpDir, 'docs', 'glossary.md'), 'utf8');
    assert.match(
      glossary,
      /\| Konsep \| Nama resmi \| Dipakai di \(UI \/ API \/ DB \/ kode\) \| Nama yang DILARANG \(alias lama\) \|/
    );

    const okDoctor = runCli(['doctor'], tmpDir);
    assert.equal(okDoctor.status, 0);
    assert.match(okDoctor.stdout, /14\/14 komponen inti aktif/);

    fs.rmSync(path.join(tmpDir, '.agents', 'skills', 'role-inspektur', 'SKILL.md'));
    const brokenDoctor = runCli(['doctor'], tmpDir);
    assert.equal(brokenDoctor.status, 1);
    assert.match(brokenDoctor.stdout, /13\/14 komponen inti aktif/);

    // init --full installs all 15 roles
    const fullInitRes = runCli(['init', tmpDir, '--full']);
    assert.equal(fullInitRes.status, 0, fullInitRes.stderr);
    const installedSkills = fs.readdirSync(path.join(tmpDir, '.agents', 'skills'));
    assert.equal(installedSkills.length, 15);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('update requires prior init and preserves custom roster tools & user docs', () => {
  const tmpDir = makeTempDir();
  try {
    const uninitUpdate = runCli(['update', tmpDir]);
    assert.equal(uninitUpdate.status, 1);
    assert.match(uninitUpdate.stderr, /belum ditemukan/);

    const initRes = runCli(['init', tmpDir]);
    assert.equal(initRes.status, 0);

    const rosterPath = path.join(tmpDir, '.agents', 'roster.md');
    const customRow = '| /custom-deploy | Deploy custom proyek | .agents/skills/custom-deploy/SKILL.md |';
    const updatedRoster = fs
      .readFileSync(rosterPath, 'utf8')
      .replace('| *(Belum ada tool lokal yang diadopsi)* | - | - |', customRow);
    fs.writeFileSync(rosterPath, updatedRoster, 'utf8');

    const decisionsPath = path.join(tmpDir, 'docs', 'decisions.md');
    fs.appendFileSync(decisionsPath, '\n## ADR-001: Keep custom note\n', 'utf8');

    const updateRes = runCli(['update', tmpDir]);
    assert.equal(updateRes.status, 0, updateRes.stderr);
    assert.match(updateRes.stdout, /Custom Project Tools di \.agents\/roster\.md dipertahankan/);

    assert.equal(fs.readFileSync(rosterPath, 'utf8').includes(customRow), true);
    assert.equal(fs.readFileSync(decisionsPath, 'utf8').includes('ADR-001: Keep custom note'), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Multi-IDE --ide all generates managed bridges and preserves custom unmanaged AGENTS.md', () => {
  const tmpDir = makeTempDir();
  try {
    const initAll = runCli(['init', tmpDir, '--ide', 'all']);
    assert.equal(initAll.status, 0, initAll.stderr);

    const agentsMdPath = path.join(tmpDir, 'AGENTS.md');
    const cursorRulePath = path.join(tmpDir, '.cursor', 'rules', 'kruai-protocol.mdc');
    const copilotPath = path.join(tmpDir, '.github', 'copilot-instructions.md');

    for (const filePath of [agentsMdPath, cursorRulePath, copilotPath]) {
      assert.equal(fs.existsSync(filePath), true, `Missing bridge file: ${filePath}`);
      const content = fs.readFileSync(filePath, 'utf8');
      assert.equal(content.includes('<!-- KRUAI:MANAGED -->'), true);
    }
    assert.match(fs.readFileSync(cursorRulePath, 'utf8'), /^---\r?\ndescription:/);

    // Modify managed cursor rule & replace AGENTS.md with custom unmanaged content
    fs.appendFileSync(cursorRulePath, '\n<!-- stale managed line -->\n', 'utf8');
    const customAgentsContent = '# My Custom Project AGENTS.md\nDo not overwrite me.\n';
    fs.writeFileSync(agentsMdPath, customAgentsContent, 'utf8');

    // Update without --ide still refreshes existing managed bridges and leaves custom AGENTS.md untouched
    const autoUpdateRes = runCli(['update', tmpDir]);
    assert.equal(autoUpdateRes.status, 0, autoUpdateRes.stderr);
    assert.equal(fs.readFileSync(agentsMdPath, 'utf8'), customAgentsContent);
    assert.equal(fs.readFileSync(cursorRulePath, 'utf8').includes('stale managed line'), false);

    // Update with --ide all preserves custom unmanaged AGENTS.md and logs preservation notice
    const updateAllRes = runCli(['update', tmpDir, '--ide', 'all']);
    assert.equal(updateAllRes.status, 0, updateAllRes.stderr);
    assert.equal(fs.readFileSync(agentsMdPath, 'utf8'), customAgentsContent);
    assert.match(updateAllRes.stdout, /AGENTS\.md kustom dipertahankan/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('--with-hooks installs starter hooks.json (2 core safety guards enabled) and never overwrites user hooks.json', () => {
  const tmpDir = makeTempDir();
  try {
    const initRes = runCli(['init', tmpDir, '--with-hooks']);
    assert.equal(initRes.status, 0, initRes.stderr);

    const hooksPath = path.join(tmpDir, '.agents', 'hooks.json');
    assert.equal(fs.existsSync(hooksPath), true);

    const hooksJson = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    assert.equal(hooksJson['kruai-destructive-command-guard'].enabled, true);
    assert.equal(hooksJson['kruai-readonly-trust-boundary'].enabled, true);
    assert.equal(hooksJson['kruai-secret-guard'].enabled, true);
    assert.equal(hooksJson['kruai-hard-batch-cap'].enabled, false);
    assert.equal(hooksJson['kruai-diff-allowlist-check'].enabled, false);
    assert.equal(hooksJson['kruai-post-edit-lint'].enabled, false);

    // User modifies hooks.json; re-init / update with --with-hooks must preserve it
    hooksJson['kruai-hard-batch-cap'].enabled = true;
    fs.writeFileSync(hooksPath, JSON.stringify(hooksJson, null, 2), 'utf8');

    const updateRes = runCli(['update', tmpDir, '--with-hooks']);
    assert.equal(updateRes.status, 0, updateRes.stderr);
    assert.match(updateRes.stdout, /\.agents\/hooks\.json eksisting dipertahankan/);

    const afterHooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    assert.equal(afterHooks['kruai-hard-batch-cap'].enabled, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('All skills have valid YAML frontmatter matching folder names', () => {
  const skillsRoot = path.join(REPO_ROOT, '.agents', 'skills');
  const skillDirs = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  assert.equal(skillDirs.length, 15);

  for (const dirName of skillDirs) {
    const skillPath = path.join(skillsRoot, dirName, 'SKILL.md');
    assert.equal(fs.existsSync(skillPath), true, `Missing SKILL.md in ${dirName}`);
    const content = fs.readFileSync(skillPath, 'utf8');
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    assert.ok(fmMatch, `Invalid YAML frontmatter in ${dirName}/SKILL.md`);

    const nameMatch = fmMatch[1].match(/^name:\s*(.+)$/m);
    const descMatch = fmMatch[1].match(/^description:/m);
    assert.ok(nameMatch, `Missing name in ${dirName}/SKILL.md`);
    assert.equal(nameMatch[1].trim(), dirName);
    assert.ok(descMatch, `Missing description in ${dirName}/SKILL.md`);
  }
});

test('roster.md has 0 broken relative links and matches active skill folders', () => {
  const agentsDir = path.join(REPO_ROOT, '.agents');
  const rosterPath = path.join(agentsDir, 'roster.md');
  const rosterText = fs.readFileSync(rosterPath, 'utf8');

  const links = [...rosterText.matchAll(/\]\((\.\/[^)]+)\)/g)].map((m) => m[1]);
  assert.equal(links.length > 0, true);
  for (const relLink of links) {
    const resolved = path.resolve(agentsDir, relLink);
    assert.equal(fs.existsSync(resolved), true, `Broken link in roster.md: ${relLink}`);
  }

  const activeInRoster = new Set(
    [...rosterText.matchAll(/^\|\s*`\/(role-[a-z0-9-]+)`\s*\|\s*✅\s*\|/gm)].map((m) => m[1])
  );
  const skillFolders = new Set(
    fs
      .readdirSync(path.join(agentsDir, 'skills'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  );

  assert.deepEqual([...activeInRoster].sort(), [...skillFolders].sort());
});

test('templates/hooks.json & kruai-hook.mjs close all 7 security/logic bugs (cwd, staged allowlist, shell guard, regex, fail-closed, multi-IDE)', () => {
  const hooksTemplatePath = path.join(REPO_ROOT, '.agents', 'templates', 'hooks.json');
  const parsed = JSON.parse(fs.readFileSync(hooksTemplatePath, 'utf8'));
  const agentsCwd = path.join(REPO_ROOT, '.agents'); // Real Antigravity hook process cwd

  assert.equal(parsed['kruai-destructive-command-guard'].enabled, true);
  assert.equal(parsed['kruai-readonly-trust-boundary'].enabled, true);
  assert.equal(parsed['kruai-secret-guard'].enabled, true);
  assert.equal(parsed['kruai-hard-batch-cap'].enabled, false);
  assert.equal(parsed['kruai-diff-allowlist-check'].enabled, false);
  assert.equal(parsed['kruai-post-edit-lint'].enabled, false);

  const runHook = (cmd, payload, opts = {}) =>
    JSON.parse(
      execFileSync(cmd, {
        shell: true,
        cwd: opts.cwd || agentsCwd,
        env: opts.env || process.env,
        input: typeof payload === 'string' ? payload : JSON.stringify(payload),
        encoding: 'utf8',
      })
    );

  // 1. Expanded destructive command guard + fail-closed on malformed JSON + Claude Code schema
  const guardCmd = parsed['kruai-destructive-command-guard'].PreToolUse[0].hooks[0].command;
  for (const riskyCmd of [
    'git push --force origin main',
    'git push origin main -f',
    'git push --force-with-lease origin main',
    'git reset --hard HEAD~1',
    'git clean -fd',
    'psql -c "DROP DATABASE prod;"',
    'psql -c "DELETE FROM users;"',
    'rm -fr .',
  ]) {
    const res = runHook(guardCmd, { toolCall: { args: { CommandLine: riskyCmd } } });
    assert.equal(res.decision, 'force_ask', `Expected force_ask for: ${riskyCmd}`);
  }
  assert.equal(
    runHook(guardCmd, { toolCall: { args: { CommandLine: 'npm test' } } }).decision,
    'allow'
  );
  // Fail-closed on invalid JSON
  assert.equal(runHook(guardCmd, '{not-valid-json').decision, 'force_ask');
  // Claude Code payload normalization
  const claudeGuard = runHook(guardCmd, {
    hook_event_name: 'PreToolUse',
    tool_name: 'Bash',
    tool_input: { command: 'git reset --hard' },
  });
  assert.equal(claudeGuard.hookSpecificOutput.permissionDecision, 'ask');

  // 2. Readonly boundary: file edit + shell bypass + anti-self-tampering + real .agents/ cwd resolution
  const roCmd = parsed['kruai-readonly-trust-boundary'].PreToolUse[0].hooks[0].command;
  assert.equal(
    runHook(
      roCmd,
      { toolCall: { args: { Path: 'src/app.ts' } } },
      { env: { ...process.env, KRUAI_READONLY_ROLE: '1' } }
    ).decision,
    'deny'
  );
  assert.equal(
    runHook(
      roCmd,
      { toolCall: { args: { Path: 'docs/reports/2026-12-08-audit.md' } } },
      { env: { ...process.env, KRUAI_READONLY_ROLE: '1' } }
    ).decision,
    'allow'
  );
  assert.equal(
    runHook(roCmd, { toolCall: { args: { Path: '.agents/hooks.json' } } }).decision,
    'deny'
  );
  assert.equal(
    runHook(roCmd, { toolCall: { args: { Path: '.agents/.readonly-session' } } }).decision,
    'deny'
  );
  // Shell self-tampering bypass blocked even when readonly env unset
  assert.equal(
    runHook(roCmd, { toolCall: { args: { CommandLine: 'rm -f .agents/.readonly-session' } } })
      .decision,
    'deny'
  );
  // Shell mutating command gated when readonly active
  assert.equal(
    runHook(
      roCmd,
      { toolCall: { args: { CommandLine: 'sed -i "s/a/b/g" src/app.ts' } } },
      { env: { ...process.env, KRUAI_READONLY_ROLE: '1' } }
    ).decision,
    'force_ask'
  );
  // Benign read-only shell allowed
  assert.equal(
    runHook(
      roCmd,
      { toolCall: { args: { CommandLine: 'git status' } } },
      { env: { ...process.env, KRUAI_READONLY_ROLE: '1' } }
    ).decision,
    'allow'
  );

  // 3. Real git repo test for cwd resolution, staged+untracked diff-allowlist, and batch-anchor reset
  const gitTmp = makeTempDir('kruai-hook-git-');
  try {
    assert.equal(runCli(['init', gitTmp, '--with-hooks']).status, 0);
    execFileSync('git', ['init'], { cwd: gitTmp });
    execFileSync('git', ['config', 'user.email', 'test@kruai.dev'], { cwd: gitTmp });
    execFileSync('git', ['config', 'user.name', 'KruAI Test'], { cwd: gitTmp });
    fs.writeFileSync(path.join(gitTmp, 'README.md'), '# tmp\n', 'utf8');
    execFileSync('git', ['add', 'README.md'], { cwd: gitTmp });
    execFileSync('git', ['commit', '-m', 'init'], { cwd: gitTmp });

    const tmpAgentsCwd = path.join(gitTmp, '.agents');

    // Bug #7: .readonly-session detected correctly when process cwd is .agents/ and payload.cwd is repo root
    assert.equal(runCli(['lock-readonly'], gitTmp).status, 0);
    assert.equal(
      runHook(roCmd, { cwd: gitTmp, toolCall: { args: { Path: 'src/index.ts' } } }, { cwd: tmpAgentsCwd })
        .decision,
      'deny'
    );
    assert.equal(runCli(['unlock'], gitTmp).status, 0);

    // Bug #1: diff-allowlist catches staged (git add) and untracked files on git commit
    const diffCmd = parsed['kruai-diff-allowlist-check'].PreToolUse[0].hooks[0].command;
    fs.writeFileSync(path.join(gitTmp, '.agents', '.diff-allowlist'), 'src/allowed.ts\n', 'utf8');
    fs.mkdirSync(path.join(gitTmp, 'src'), { recursive: true });
    fs.writeFileSync(path.join(gitTmp, 'src', 'allowed.ts'), 'export const a = 1;\n', 'utf8');
    fs.writeFileSync(path.join(gitTmp, 'src', 'sneaky.ts'), 'export const b = 2;\n', 'utf8');
    execFileSync('git', ['add', 'src/allowed.ts', 'src/sneaky.ts'], { cwd: gitTmp });

    const stagedBlocked = runHook(
      diffCmd,
      { cwd: gitTmp, toolCall: { args: { CommandLine: 'git commit -m "test"' } } },
      { cwd: tmpAgentsCwd }
    );
    assert.equal(stagedBlocked.decision, 'force_ask');
    assert.match(stagedBlocked.reason, /src\/sneaky\.ts/);

    // Bug #2: hard-batch-cap counts untracked/staged files and resets cleanly after verify-mark
    const batchCmd = parsed['kruai-hard-batch-cap'].PreToolUse[0].hooks[0].command;
    fs.writeFileSync(path.join(gitTmp, 'src', 'third.ts'), 'export const c = 3;\n', 'utf8');
    const batchBlocked = runHook(
      batchCmd,
      { cwd: gitTmp, toolCall: { args: { Path: 'src/fourth.ts' } } },
      { cwd: tmpAgentsCwd }
    );
    assert.equal(batchBlocked.decision, 'force_ask');

    // Run verify-mark to reset batch anchor (backdate files slightly to avoid same-ms clock tie)
    const past = new Date(Date.now() - 2000);
    for (const f of ['allowed.ts', 'sneaky.ts', 'third.ts']) {
      fs.utimesSync(path.join(gitTmp, 'src', f), past, past);
    }
    assert.equal(runCli(['verify-mark'], gitTmp).status, 0);
    const batchAfterVerify = runHook(
      batchCmd,
      { cwd: gitTmp, toolCall: { args: { Path: 'src/fourth.ts' } } },
      { cwd: tmpAgentsCwd }
    );
    assert.equal(batchAfterVerify.decision, 'allow');
  } finally {
    fs.rmSync(gitTmp, { recursive: true, force: true });
  }
});

test('Anti-regression checks across .agents/ and README.md', () => {
  const agentFiles = walkFiles(path.join(REPO_ROOT, '.agents')).filter((f) => f.endsWith('.md'));

  for (const filePath of agentFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(
      /NNN-asisten-to|# Handoff NNN/.test(content),
      false,
      `Legacy handoff pattern found in ${filePath}`
    );
    assert.equal(/150-300ms/.test(content), false, `Outdated 150-300ms timing found in ${filePath}`);
  }

  const readmeContent = fs.readFileSync(path.join(REPO_ROOT, 'README.md'), 'utf8');
  assert.equal(/150-300ms/.test(readmeContent), false);
  assert.equal(/role-init/.test(readmeContent), false);

  const backendSkill = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-backend', 'SKILL.md'),
    'utf8'
  );
  assert.equal(/vitest|package\.json/i.test(backendSkill), false);
});

test('Smart Update: .kruai-meta.json, --dry-run, local conflict guard, auto-update, --force & legacy', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const tmpDir = makeTempDir('kruai-smart-');
  try {
    // 1. init --dry-run creates nothing on disk
    const dryInit = runCli(['init', tmpDir, '--dry-run']);
    assert.equal(dryInit.status, 0, dryInit.stderr);
    assert.match(dryInit.stdout, /MODE DRY-RUN/);
    assert.match(dryInit.stdout, /BARU \(/);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents')), false);
    assert.equal(fs.existsSync(path.join(tmpDir, 'docs')), false);

    // 2. Real init creates valid .kruai-meta.json with SHA-256 hashes
    const initRes = runCli(['init', tmpDir]);
    assert.equal(initRes.status, 0, initRes.stderr);

    const metaPath = path.join(tmpDir, '.agents', '.kruai-meta.json');
    assert.equal(fs.existsSync(metaPath), true);
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    assert.equal(meta.version, pkg.version);
    assert.match(meta.files['skills/role-inspektur/SKILL.md'], /^[a-f0-9]{64}$/);

    // 3. Simulate older unmodified file (hash matches old content) + local custom modification
    const teamProtoPath = path.join(tmpDir, '.agents', 'rules', 'team-protocol.md');
    const oldProtoText = '# Old KruAI protocol v0.1.0\n';
    fs.writeFileSync(teamProtoPath, oldProtoText, 'utf8');
    meta.version = '0.1.0';
    meta.files['rules/team-protocol.md'] = crypto
      .createHash('sha256')
      .update(oldProtoText)
      .digest('hex');
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');

    const inspekturPath = path.join(tmpDir, '.agents', 'skills', 'role-inspektur', 'SKILL.md');
    const localCustomInspektur = '# Custom Inspektur override\n';
    fs.writeFileSync(inspekturPath, localCustomInspektur, 'utf8');

    const newHelperPath = path.join(tmpDir, '.agents', 'references', 'anti-ai-slop-ui.md');
    fs.rmSync(newHelperPath);

    // 4. update --dry-run reports BARU / UPDATE / KONFLIK LOKAL / SAMA without modifying disk
    const metaBeforeDry = fs.readFileSync(metaPath, 'utf8');
    const dryUpdate = runCli(['update', tmpDir, '--dry-run']);
    assert.equal(dryUpdate.status, 0, dryUpdate.stderr);
    const dryOut = stripAnsi(dryUpdate.stdout);
    assert.match(dryOut, /MODE DRY-RUN/);
    assert.match(dryOut, /Versi terpasang: v0\.1\.0/);
    assert.match(dryOut, /BARU \(1\):[\s\S]*references\/anti-ai-slop-ui\.md/);
    assert.match(dryOut, /UPDATE \(1\):[\s\S]*rules\/team-protocol\.md/);
    assert.match(dryOut, /KONFLIK LOKAL \(1\):[\s\S]*skills\/role-inspektur\/SKILL\.md/);
    assert.equal(fs.readFileSync(teamProtoPath, 'utf8'), oldProtoText);
    assert.equal(fs.readFileSync(inspekturPath, 'utf8'), localCustomInspektur);
    assert.equal(fs.existsSync(newHelperPath), false);
    assert.equal(fs.readFileSync(metaPath, 'utf8'), metaBeforeDry);

    // 5. Normal update auto-updates unmodified file, restores missing file, preserves local conflict
    const safeUpdate = runCli(['update', tmpDir]);
    assert.equal(safeUpdate.status, 0, safeUpdate.stderr);
    assert.match(safeUpdate.stdout, /KONFLIK LOKAL terdeteksi/);
    assert.match(safeUpdate.stdout, /\/role-asisten update/);
    assert.equal(fs.existsSync(newHelperPath), true);
    assert.equal(
      fs.readFileSync(teamProtoPath, 'utf8'),
      fs.readFileSync(path.join(REPO_ROOT, '.agents', 'rules', 'team-protocol.md'), 'utf8')
    );
    assert.equal(fs.readFileSync(inspekturPath, 'utf8'), localCustomInspektur);

    // 6. update --force overwrites conflicted local file and updates hash in .kruai-meta.json
    const forceUpdate = runCli(['update', tmpDir, '--force']);
    assert.equal(forceUpdate.status, 0, forceUpdate.stderr);
    const starterInspektur = fs.readFileSync(
      path.join(REPO_ROOT, '.agents', 'skills', 'role-inspektur', 'SKILL.md'),
      'utf8'
    );
    assert.equal(fs.readFileSync(inspekturPath, 'utf8'), starterInspektur);
    const updatedMeta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    assert.equal(
      updatedMeta.files['skills/role-inspektur/SKILL.md'],
      crypto.createHash('sha256').update(starterInspektur).digest('hex')
    );

    // 7. Legacy project without .kruai-meta.json protects differing skill file until --force
    fs.rmSync(metaPath);
    fs.writeFileSync(inspekturPath, localCustomInspektur, 'utf8');

    const legacyDry = runCli(['update', tmpDir, '--dry-run']);
    assert.equal(legacyDry.status, 0);
    assert.match(legacyDry.stdout, /tanpa metadata versi sebelumnya/);

    const legacyUpdate = runCli(['update', tmpDir]);
    assert.equal(legacyUpdate.status, 0);
    assert.equal(fs.readFileSync(inspekturPath, 'utf8'), localCustomInspektur);

    // Second legacy update still protects the unresolved file instead of overwriting it
    const legacyUpdate2 = runCli(['update', tmpDir]);
    assert.equal(legacyUpdate2.status, 0);
    assert.equal(fs.readFileSync(inspekturPath, 'utf8'), localCustomInspektur);

    const legacyForce = runCli(['update', tmpDir, '--force']);
    assert.equal(legacyForce.status, 0);
    assert.equal(fs.readFileSync(inspekturPath, 'utf8'), starterInspektur);
    assert.equal(fs.existsSync(metaPath), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('role-asisten skill documents /role-asisten update reconciliation workflow', () => {
  const asistenSkill = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-asisten', 'SKILL.md'),
    'utf8'
  );
  assert.match(asistenSkill, /\/role-asisten update/);
  assert.match(asistenSkill, /--dry-run/);
  assert.match(asistenSkill, /docs\/decisions\.md/);
});

test('Video Animation v1 Beta is archived and removed from active surface (anti-regression)', () => {
  assert.equal(
    fs.existsSync(path.join(REPO_ROOT, '.agents', 'references', 'video-animation-v1-beta.md')),
    false
  );
  assert.equal(
    fs.existsSync(path.join(REPO_ROOT, 'archive', 'video-animation', 'video-animation-v1-beta.md')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(REPO_ROOT, 'archive', 'video-animation', 'README.md')),
    true
  );

  const asistenSkill = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-asisten', 'SKILL.md'),
    'utf8'
  );
  assert.equal(/\/role-asisten video/.test(asistenSkill), false);
});

test('CLI list, add, remove, lock-readonly, unlock, and /swarm guide', () => {
  const tmpDir = makeTempDir('kruai-ondemand-');
  try {
    assert.equal(runCli(['init', tmpDir]).status, 0);

    const listRes = runCli(['list'], tmpDir);
    assert.equal(listRes.status, 0);
    assert.match(listRes.stdout, /Core Pack/);
    assert.match(listRes.stdout, /role-tester/);

    const addRes = runCli(['add', 'role-tester', 'strict-qa-reviewer'], tmpDir);
    assert.equal(addRes.status, 0, addRes.stderr);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'skills', 'role-tester', 'SKILL.md')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'skills', 'strict-qa-reviewer', 'SKILL.md')), true);

    const rmAsistenBlocked = runCli(['remove', 'role-asisten'], tmpDir);
    assert.equal(rmAsistenBlocked.status, 1);

    const rmTester = runCli(['remove', 'role-tester'], tmpDir);
    assert.equal(rmTester.status, 0);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'skills', 'role-tester')), false);

    assert.equal(runCli(['lock-readonly'], tmpDir).status, 0);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', '.readonly-session')), true);
    assert.equal(runCli(['unlock'], tmpDir).status, 0);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', '.readonly-session')), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const guide = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'references', 'orchestrator-and-hooks-guide.md'),
    'utf8'
  );
  for (const token of ['/swarm', '/teamwork', 'Gemini 4 Carbon', 'kruai-hard-batch-cap']) {
    assert.equal(guide.includes(token), true, `Missing '${token}' in orchestrator-and-hooks-guide.md`);
  }
});

test('Single Router, Web App Remote Mode (AGENTS.md), and Standalone Strict QA Skill', () => {
  const asistenSkill = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-asisten', 'SKILL.md'),
    'utf8'
  );
  for (const token of ['Single Router Otomatis', 'list-role', '<role>-topic', '/role-asisten mvp']) {
    assert.equal(asistenSkill.includes(token), true, `Missing '${token}' in role-asisten/SKILL.md`);
  }

  const rootAgentsMd = fs.readFileSync(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8');
  assert.match(rootAgentsMd, /Mode Web App \/ Remote Agents/);
  assert.match(rootAgentsMd, /Clean-Room Trust Boundary/);
  assert.match(rootAgentsMd, /Diff Allowlist Check/);

  const standalonePath = path.join(REPO_ROOT, 'standalone-skills', 'strict-qa-reviewer', 'SKILL.md');
  assert.equal(fs.existsSync(standalonePath), true, 'Missing standalone-skills/strict-qa-reviewer/SKILL.md');
  const standaloneSkill = fs.readFileSync(standalonePath, 'utf8');
  assert.match(standaloneSkill, /^---\r?\nname:\s*strict-qa-reviewer/m);
  for (const token of ['Variant Analysis', 'Red-First', 'Anti-Gaming', 'Diff Allowlist Check']) {
    assert.equal(standaloneSkill.includes(token), true, `Missing '${token}' in strict-qa-reviewer/SKILL.md`);
  }
});

test('v0.4.0: Project Overlays survive --force, auto-backup created, archive & doctor v2 work, skills updated', () => {
  const tmpDir = makeTempDir('kruai-v040-');
  try {
    assert.equal(runCli(['init', tmpDir]).status, 0);

    // 1. Project Overlays created and NEVER overwritten even on update --force
    const overlayReadme = path.join(tmpDir, '.agents', 'project-overlays', 'README.md');
    assert.equal(fs.existsSync(overlayReadme), true);
    const customOverlayPath = path.join(tmpDir, '.agents', 'project-overlays', 'role-frontend.md');
    const customOverlayText = '# Custom Frontend Overlay\n- Always use Tailwind v4 tokens.\n';
    fs.writeFileSync(customOverlayPath, customOverlayText, 'utf8');

    // Modify a starter file and run update --force → must auto-backup before overwriting
    const feSkillPath = path.join(tmpDir, '.agents', 'skills', 'role-frontend', 'SKILL.md');
    fs.writeFileSync(feSkillPath, '# Locally modified frontend skill\n', 'utf8');

    const forceRes = runCli(['update', tmpDir, '--force']);
    assert.equal(forceRes.status, 0, forceRes.stderr);
    assert.equal(fs.readFileSync(customOverlayPath, 'utf8'), customOverlayText);
    const backupDir = path.join(tmpDir, '.agents', '.backup');
    assert.equal(fs.existsSync(backupDir), true);
    assert.equal(fs.readdirSync(backupDir).length >= 1, true);

    // 2. Archive moves closed handoffs & reports, preserves Status: open
    fs.writeFileSync(
      path.join(tmpDir, 'docs', 'reports', '2026-12-10-backend-phase1.md'),
      '# Report\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'docs', 'handoff', '2026-12-10-asisten-to-backend-done.md'),
      'Status: done\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'docs', 'handoff', '2026-12-14-asisten-to-frontend-open.md'),
      'Status: open\n',
      'utf8'
    );

    const dryArchive = runCli(['archive', 'v1.0.0', tmpDir, '--dry-run']);
    assert.equal(dryArchive.status, 0, dryArchive.stderr);
    assert.equal(
      fs.existsSync(path.join(tmpDir, 'docs', 'reports', '2026-12-10-backend-phase1.md')),
      true
    );

    const realArchive = runCli(['archive', 'v1.0.0', tmpDir]);
    assert.equal(realArchive.status, 0, realArchive.stderr);
    assert.equal(
      fs.existsSync(path.join(tmpDir, 'docs', 'archive', 'v1.0.0', 'reports', '2026-12-10-backend-phase1.md')),
      true
    );
    assert.equal(
      fs.existsSync(path.join(tmpDir, 'docs', 'archive', 'v1.0.0', 'handoff', '2026-12-10-asisten-to-backend-done.md')),
      true
    );
    assert.equal(
      fs.existsSync(path.join(tmpDir, 'docs', 'handoff', '2026-12-14-asisten-to-frontend-open.md')),
      true
    );

    // 3. Doctor v2 reports anti-drift diagnostics
    const docRes = runCli(['doctor'], tmpDir);
    assert.equal(docRes.status, 0, docRes.stderr);
    assert.match(docRes.stdout, /Audit Anti-Drift & Keamanan/);
    assert.match(docRes.stdout, /Project Overlays: 1 file aktif/);
    assert.match(docRes.stdout, /Handoff open: 1 tiket/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 4. Skills anti-drift checks: no npx github:kangjessydev/kruai in role-asisten; role-devops has Mode B
  const asisten = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-asisten', 'SKILL.md'),
    'utf8'
  );
  assert.equal(/npx github:kangjessydev\/kruai/.test(asisten), false);
  assert.match(asisten, /Anti \*Role Collapse\*/);

  const devops = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-devops', 'SKILL.md'),
    'utf8'
  );
  assert.match(devops, /Mode B \(Serverless \/ PaaS/);
  assert.match(devops, /fresh DB/i);

  // 5. A7, A8, A9 checks: role-uiux, role-retro, PWA standards, 0 hardcoded model names in SKILL.md, standard topics
  const uiux = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-uiux', 'SKILL.md'),
    'utf8'
  );
  assert.match(uiux, /One Primary Rule/);
  assert.match(uiux, /popstate/);

  const retro = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'skills', 'role-retro', 'SKILL.md'),
    'utf8'
  );
  assert.match(retro, /4 Sumber Bukti Nyata/);
  assert.match(retro, /stale tests/i);

  const antiSlop = fs.readFileSync(
    path.join(REPO_ROOT, '.agents', 'references', 'anti-ai-slop-ui.md'),
    'utf8'
  );
  assert.match(antiSlop, /Standar Mobile Web & PWA/);

  const skillsRoot = path.join(REPO_ROOT, '.agents', 'skills');
  for (const dir of fs.readdirSync(skillsRoot, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const skillText = fs.readFileSync(path.join(skillsRoot, dir.name, 'SKILL.md'), 'utf8');
    assert.equal(
      /Gemini 4|Claude Opus|Claude Sonnet|Orchestrator \(Neon\)/.test(skillText),
      false,
      `Hardcoded model name found in ${dir.name}/SKILL.md`
    );
  }
  for (const coreRole of ['role-asisten', 'role-frontend', 'role-backend', 'role-database', 'role-inspektur', 'role-devops', 'role-uiux', 'role-retro']) {
    const skillText = fs.readFileSync(path.join(skillsRoot, coreRole, 'SKILL.md'), 'utf8');
    assert.match(skillText, /## Mode \/ Topik Khusus/, `Missing ## Mode / Topik Khusus in ${coreRole}`);
  }
});

test('v0.4.1 patch: B1-B5 (template handoff open regex, 2-way roster drift + dedup, doctor update --with-hooks, dry-run overlay, inline script guard)', () => {
  const tmpDir = makeTempDir('kruai-v041-');
  try {
    assert.equal(runCli(['init', tmpDir]).status, 0);

    // B1: 4 handoff format variations (3 open, 1 done with HTML comment containing 'open')
    const handoffDir = path.join(tmpDir, 'docs', 'handoff');
    fs.writeFileSync(
      path.join(handoffDir, '2026-12-14-a-open-template.md'),
      '# Handoff\n- **Status:** open  <!-- open -> accepted -> done | rejected -->\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(handoffDir, '2026-12-14-b-open-backtick.md'),
      '# Handoff\n- **Status:** `open`\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(handoffDir, '2026-12-14-c-open-plain.md'),
      'Status: open\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(handoffDir, '2026-12-14-d-done-comment.md'),
      '# Handoff\n- **Status:** done  <!-- open -> accepted -> done | rejected -->\n',
      'utf8'
    );

    // B2: Custom Project Tools role-custom-tool + duplicate /role-uiux in Custom Project Tools
    const rosterPath = path.join(tmpDir, '.agents', 'roster.md');
    const customToolsReplacement =
      '| `/role-custom-tool` | Custom local tool | .agents/skills/role-custom-tool/SKILL.md |\n' +
      '| `/role-uiux` | Legacy local UI/UX | .agents/skills/role-uiux/SKILL.md |';
    fs.writeFileSync(
      rosterPath,
      fs
        .readFileSync(rosterPath, 'utf8')
        .replace('| *(Belum ada tool lokal yang diadopsi)* | - | - |', customToolsReplacement),
      'utf8'
    );
    fs.mkdirSync(path.join(tmpDir, '.agents', 'skills', 'role-custom-tool'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, '.agents', 'skills', 'role-custom-tool', 'SKILL.md'),
      '---\nname: role-custom-tool\ndescription: Custom\n---\n',
      'utf8'
    );

    // B2 + B3: doctor checks 2-way roster drift, ignores Custom Project Tools, and recommends update --with-hooks
    const docOut = stripAnsi(runCli(['doctor'], tmpDir).stdout);
    assert.match(docOut, /Handoff open: 3 tiket/);
    assert.match(docOut, /update --with-hooks/);
    assert.equal(/init --with-hooks/.test(docOut), false);
    assert.equal(/belum terdaftar di roster\.md → .*role-custom-tool/.test(docOut), false);
    assert.match(docOut, /peran ✅ belum terpasang.*role-blueprint/);

    // B1: archive keeps all 3 open handoffs and moves only the done one
    const archOut = stripAnsi(runCli(['archive', 'v1.0.0', tmpDir]).stdout);
    assert.match(archOut, /Handoff ditutup\s*:\s*1/);
    assert.match(archOut, /Handoff open tetap\s*:\s*3/);
    assert.equal(
      fs.existsSync(path.join(tmpDir, 'docs', 'archive', 'v1.0.0', 'handoff', '2026-12-14-d-done-comment.md')),
      true
    );
    assert.equal(fs.existsSync(path.join(handoffDir, '2026-12-14-a-open-template.md')), true);

    // B4: update --dry-run reports project-overlays/README.md in BARU when missing
    fs.rmSync(path.join(tmpDir, '.agents', 'project-overlays'), { recursive: true, force: true });
    const dryOut = stripAnsi(runCli(['update', tmpDir, '--dry-run']).stdout);
    assert.match(dryOut, /BARU \(\d+\):[\s\S]*project-overlays\/README\.md/);
    assert.equal(fs.existsSync(path.join(tmpDir, '.agents', 'project-overlays', 'README.md')), false);

    // B2: real update dedups /role-uiux from Custom Project Tools while keeping /role-custom-tool
    const updOut = stripAnsi(runCli(['update', tmpDir]).stdout);
    assert.match(updOut, /Duplikat Custom Project Tools dihapus.*\/role-uiux/);
    const mergedRoster = fs.readFileSync(rosterPath, 'utf8');
    const customSection = mergedRoster.slice(mergedRoster.indexOf('## Custom Project Tools'));
    assert.equal(customSection.includes('/role-custom-tool'), true);
    assert.equal(customSection.includes('/role-uiux'), false);

    // B5: help text reflects 2 core safety guards enabled default, and kruai-hook gates mutating inline scripts
    const helpOut = stripAnsi(runCli(['--help']).stdout);
    assert.match(helpOut, /2 guard keamanan inti aktif default/);

    const hookScript = path.join(REPO_ROOT, '.agents', 'scripts', 'kruai-hook.mjs');
    const inlineWriteRes = JSON.parse(
      execFileSync(process.execPath, [hookScript, 'readonly-boundary'], {
        env: { ...process.env, KRUAI_READONLY_ROLE: '1' },
        input: JSON.stringify({
          toolCall: {
            args: { CommandLine: 'node -e "require(\'fs\').writeFileSync(\'src/x.ts\', \'a\')"' },
          },
        }),
        encoding: 'utf8',
      })
    );
    assert.equal(inlineWriteRes.decision, 'force_ask');

    // Secret Guard (PreToolUse): gates .env reads, secret writes, env dumps, and staged commit secrets; allows .env.example
    const secretHook = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, '.agents', 'templates', 'hooks.json'), 'utf8')
    )['kruai-secret-guard'].PreToolUse[0].hooks[0].command;

    const runSecret = (payload, cwd = path.join(REPO_ROOT, '.agents')) =>
      JSON.parse(
        execFileSync(secretHook, {
          shell: true,
          cwd,
          input: JSON.stringify(payload),
          encoding: 'utf8',
        })
      );

    assert.equal(runSecret({ toolCall: { args: { Path: '.env.production' } } }).decision, 'force_ask');
    assert.equal(runSecret({ toolCall: { args: { Path: '.env.example' } } }).decision, 'allow');
    assert.equal(
      runSecret({
        toolCall: {
          args: {
            Path: 'docs/reports/2026-12-15-audit.md',
            Content: 'Token: sk-' + 'abcdefghijklmnopqrstuvwxyz1234',
          },
        },
      }).decision,
      'force_ask'
    );
    assert.equal(
      runSecret({ toolCall: { args: { CommandLine: 'cat .env' } } }).decision,
      'force_ask'
    );
    assert.equal(
      runSecret({ toolCall: { args: { CommandLine: 'cat .env.example' } } }).decision,
      'allow'
    );
    assert.equal(
      runSecret({ toolCall: { args: { CommandLine: 'printenv' } } }).decision,
      'force_ask'
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
