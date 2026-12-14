🌐 **English** | [Bahasa Indonesia](./README.id.md)

# KruAI

**Structured, clean-room software engineering roles and lifecycle hooks for AI coding agents.**

AI coding agents are fast, but without structural guardrails they drift across files, skip edge cases, weaken failing tests to pass CI, leave dummy data in UI components, and edit files outside the agreed task scope.

**KruAI** replaces ad-hoc prompting with a **Core-6 role system**, **on-demand specialist skills**, **Clean-Room QA**, and **OS-level lifecycle hooks** — zero runtime dependencies, stack-agnostic, and compatible with **Google Antigravity** (IDE, `/swarm`, `/teamwork`, and Remote Web App), **Cursor**, and **GitHub Copilot**.

---

## 30-Second Quick Start

```bash
# 1. Install the Core Pack (6 essential roles) into your project
npx github:kangjessydev/kruai init

# Or install all 15 roles + starter lifecycle hooks + multi-IDE bridges
npx github:kangjessydev/kruai init --full --with-hooks --ide all

# 2. Add optional specialist roles only when your project needs them
npx github:kangjessydev/kruai add role-tester role-security

# 3. Inspect installed vs available roles, or verify installation health
npx github:kangjessydev/kruai list
npx github:kangjessydev/kruai doctor
```

Then open your AI chat and start with a single entry point:

```text
/role-asisten
```

`/role-asisten` acts as a **Single Router** — describe what you want to build, fix, or audit, and it routes the work to the right specialist role, recommends the right capability tier model, and alerts you when an optional role should be added.

---

## Why KruAI?

| Failure Mode in Prompt-Only Agents | How KruAI Solves It Structurally |
|---|---|
| **Self-grading bias** (the coder approves its own bugs) | **Clean-Room Trust Boundary:** Builders (`role-backend`, `role-frontend`, `role-database`) cannot sign off their own work; `role-tester` and `role-inspektur` verify independently. |
| **Test gaming** (weakening assertions to turn CI green) | **Red-First TDD & Anti-Gaming:** `role-tester` proves tests fail (**RED**) first using literal *Independent Oracle* values and cannot touch production code. |
| **Soft prompt rules ignored by LLMs** | **Hard Lifecycle Hooks (`.agents/hooks.json`):** `PreToolUse` hooks block destructive shell commands, lock read-only audit sessions (`lock-readonly`), prevent self-tampering of hook/lock files, and enforce a 3-file *Hard Batch Cap*. |
| **Role bloat & decision fatigue** | **Core-6 Default + Single Router:** Only 6 core roles install by default; `/role-asisten` routes behind the scenes and suggests `kruai add <role>` only when objective signals trigger. |
| **Context amnesia on large tasks** | **Progressive Reading & Phase-Gating:** Builders read one synthesized `docs/conventions.md`; work is gated per vertical slice / 1 layer (`≤3` files / `~200` diff lines per batch). |
| **Out-of-scope edits** | **Diff Allowlist Check:** Mandatory `git diff --name-only` verification before handoff or release (plus optional `.agents/.diff-allowlist` commit guard). |

---

## Roles Architecture

### Core Pack (6 Roles — Installed by Default)

| Role | Purpose | Can Edit Code? |
|---|---|---|
| `/role-asisten` | **Single Router & Entry Point** (Greenfield / Brownfield / Hotfix / MVP scope guardian); routes tasks and detects optional role signals. | No |
| `/role-onboard` | Maps existing codebases and generates `docs/project-brief.md`, `docs/conventions.md`, `docs/project-map.md`, and `docs/glossary.md`. | Docs only |
| `/role-database` | DDL schemas, idempotent migrations, foreign-key indexing, RLS, and *zero data loss* protocols. | Yes (DB/Schema) |
| `/role-backend` | Stack-agnostic API & business logic: zero-trust validation, row locking, idempotency, webhook safety, and live registry checks. | Yes (Backend) |
| `/role-frontend` | Anti-AI-Slop UI, *Schema Mirroring* (admin forms match 100% of DB columns), `120–250ms` micro-interactions, keyboard a11y, `tabular-nums`. | Yes (Frontend) |
| `/role-inspektur` | **Clean-Room Auditor:** UI → API → DB trace, Multi-Pass Skeptical Audit, 5-Dimension Bug & *Variant Analysis*, Anti-Gaming, and *Diff Allowlist Check*. | **No (Read-Only)** |

### On-Demand Specialist Roles (`npx kruai add <role>`)

| Role | When `/role-asisten` Recommends Adding It | Can Edit Code? |
|---|---|---|
| `/role-blueprint` | Greenfield project with `≥ 3` tables or complex API contracts to lock in `docs/contract/` first. | No (Contracts only) |
| `/role-tester` | Strict **Red-First TDD** & 8-dimension adversarial/boundary testing (`N-1 / N / N+1`). | **Test files only** |
| `/role-security` | Auth, RBAC/IDOR, payments, webhooks, PII, or `ketat` risk profile (OWASP Top 10 / CWE). | **No (Read-Only)** |
| `/role-simplifier` | Fat files (`> 600` lines) or duplicated logic (`≥ 2` places); *behavior-preserving* refactor with before/after metrics. | Yes (Refactor) |
| `/role-research` | Comparing libraries, third-party APIs, or hosting via official docs, Context7, and live registry pings. | **No (Read-Only)** |
| `/role-copywriter` | Product copy, UX microcopy, error messages, and anti-AI-text-slop documentation. | Docs / Copy |
| `/role-devops` | Production `.env`, VPS/SSH & Serverless/PaaS free-tier audits, fresh-DB release gates, backups, & smoke checks. | Config / CI / Tests |
| `/role-uiux` | UX architecture, information hierarchy (*One Primary Rule*), `P0`–`P3` heuristic audits, & Mobile Web/PWA standards. | **No (Read-Only)** |
| `/role-retro` | Evidence-based process retrospective scanning `role-inspektur` findings, *stale tests*, `CHANGELOG` hotspots, & `.agents/` drift. | **No (Read-Only)** |

---

## Hard Guardrails & CLI Commands

Prompt rules alone rely on LLM compliance. KruAI includes `.agents/templates/hooks.json` powered by `.agents/scripts/kruai-hook.mjs` (installed via `--with-hooks`, with the 2 core safety guards enabled by default and multi-IDE payload support for Antigravity, Claude Code, and Cursor):

- **`kruai-destructive-command-guard` (`PreToolUse`, enabled):** Intercepts `git push -f/--force/--force-with-lease`, `git reset --hard`, `git clean -fd`, `DROP TABLE/DATABASE/SCHEMA`, `TRUNCATE`, `DELETE` without `WHERE`, and `rm -rf`/`-fr` (fail-closed `force_ask` on malformed JSON).
- **`kruai-readonly-trust-boundary` (`PreToolUse`, enabled):** Blocks file writes and mutating shell commands (`rm`, `sed -i`, `tee`, `>`) outside `docs/reports/`, `docs/handoff/`, `CHANGELOG.md`, and `docs/decisions.md` during locked audit sessions, and prevents self-tampering of `.agents/.readonly-session`, `.agents/.diff-allowlist`, `.agents/.batch-anchor`, `hooks.json`, or `kruai-hook.mjs`.
- **`kruai-hard-batch-cap` (`PreToolUse`, opt-in):** Tracks unstaged + staged + untracked code files since `.agents/.batch-anchor` (`npx kruai verify-mark`) and triggers `force_ask` at `≥ 3` files.
- **`kruai-diff-allowlist-check` (`PreToolUse`, opt-in):** Checks unstaged + staged (`--cached`) + untracked files against `.agents/.diff-allowlist` on `git commit` / `git push`.

### CLI Reference

```bash
npx github:kangjessydev/kruai init [target] [--full] [--with-hooks] [--ide antigravity|cursor|copilot|all] [--dry-run]
npx github:kangjessydev/kruai update [target] [--full] [--dry-run] [--force]
npx github:kangjessydev/kruai add <role...>       # e.g. role-tester role-uiux strict-qa-reviewer
npx github:kangjessydev/kruai remove <role...>    # Remove optional roles cleanly
npx github:kangjessydev/kruai list                # Show installed vs available roles
npx github:kangjessydev/kruai lock-readonly       # Lock .agents/.readonly-session before audit
npx github:kangjessydev/kruai unlock              # Unlock after audit
npx github:kangjessydev/kruai verify-mark         # Reset Hard Batch Cap anchor (.agents/.batch-anchor)
npx github:kangjessydev/kruai archive <tag>       # Archive closed reports & handoffs to docs/archive/<tag>/
npx github:kangjessydev/kruai doctor              # Verify 14/14 core components + anti-drift audit
```

> **Project Overlays & Smart Update:** Put project-specific rules in `.agents/project-overlays/<role>.md` — `kruai update` (even `--force`) never touches `project-overlays/` or `docs/`, tracks SHA-256 hashes in `.agents/.kruai-meta.json`, and auto-backups locally modified starter files to `.agents/.backup/` before `--force` overwrites.

---

## Multi-Agent Synergy (`/swarm`, `/teamwork`) & Remote Web App Mode

- **`/swarm` & `/teamwork` (Google Antigravity):** Use `/swarm` for parallel execution and KruAI as the engineering SOP — e.g., a Coordinator assigns `be-worker` (`role-backend`) and `fe-worker` (`role-frontend`) in isolated `share` worktrees, while `qa-verifier` (`role-inspektur` + `role-tester`) audits the diff in a separate clean-room context. See [.agents/references/orchestrator-and-hooks-guide.md](./.agents/references/orchestrator-and-hooks-guide.md).
- **Remote Web App Mode (`antigravity.google.com`):** [AGENTS.md](./AGENTS.md) makes KruAI self-contained when loaded directly from GitHub without local CLI or MCP servers, instructing cloud agents to fall back to repo files + web search and include explicit `git diff --name-only` proof.

---

## Standalone Skill: `strict-qa-reviewer`

Need adversarial code review and Red-First QA in a project **without** installing the full KruAI role system?

Use our standalone, zero-dependency skill at [standalone-skills/strict-qa-reviewer/SKILL.md](./standalone-skills/strict-qa-reviewer/SKILL.md) (or install it directly with `npx github:kangjessydev/kruai add strict-qa-reviewer`). It bundles:
- **Multi-Pass Skeptical Audit** (Concurrency/TOCTOU, IDOR/RBAC, Client Tampering, UI→API→DB sync, Anti-Slop UI)
- **5-Dimension Bug Hunt & Mandatory Variant Analysis**
- **Red-First TDD & 8-Dimension Adversarial Testing**
- **Clean-Room Trust Boundary, Anti-Gaming & Diff Allowlist Check**

---

## Open Attribution & License

KruAI openly attributes the engineering standards it synthesizes:
- **UI & Accessibility:** *Vercel Web Interface Guidelines* (v1.0.0), W3C WCAG 2.1, `pbakaus/impeccable` (Apache-2.0), `jakubkrehel/skills` (MIT), NN/g 10 Heuristics, Material Design 3, Apple HIG, *Refactoring UI*.
- **Testing & Bug Hunting:** Kent Beck's *Red-First TDD* (`obra/superpowers@test-driven-development`), *Systematic Debugging* (`obra/superpowers`), *Sharp Edges*, *Variant Analysis*, *Property-Based* & *Mutation Testing* (`trailofbits/skills`).
- **Security & Backend:** OWASP Top 10, CWE, *Supabase Postgres Best Practices*, DuoDiscover (*Clean-Room Trust Boundary*, *Audit Anti-Gaming*, *Diff Allowlist Check*).
- **Copywriting:** `marketingskills`, `ux-writing-skill`, `ux-microcopy-audit`, `design-system-tone`, `tech-docs`.

Licensed under the **MIT License**. See [CHANGELOG.md](./CHANGELOG.md) for full release history and removal rationales.
