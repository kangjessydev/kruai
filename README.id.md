🌐 [English](./README.md) | **Bahasa Indonesia**

# KruAI

**Sistem tim peran rekayasa perangkat lunak (*clean-room*) dan lifecycle hooks untuk agen AI coding.**

Agen AI coding bekerja cepat, tetapi tanpa pagar struktural mereka sering melenceng dari cakupan tugas, melewatkan *edge case*, melonggarkan assertion tes agar CI terlihat hijau, meninggalkan data dummy di UI, atau mengedit file di luar scope.

**KruAI** menggantikan prompt ad-hoc dengan **Core-6 sistem peran**, **skill spesialis *on-demand***, **Clean-Room QA**, dan **lifecycle hooks tingkat OS/IDE** — tanpa dependensi eksternal, *stack-agnostic*, dan kompatibel dengan **Google Antigravity** (IDE, `/swarm`, `/teamwork`, dan Remote Web App), **Cursor**, serta **GitHub Copilot**.

---

## Mulai Cepat (30 Detik)

```bash
# 1. Pasang Core Pack (6 peran inti) ke proyek Anda
npx github:kangjessydev/kruai init

# Atau pasang seluruh 15 peran + starter lifecycle hooks + semua bridge IDE
npx github:kangjessydev/kruai init --full --with-hooks --ide all

# 2. Tambah peran spesialis hanya saat proyek membutuhkannya
npx github:kangjessydev/kruai add role-tester role-security

# 3. Lihat daftar peran terpasang vs tersedia, atau cek kesehatan instalasi
npx github:kangjessydev/kruai list
npx github:kangjessydev/kruai doctor
```

Lalu buka chat AI di IDE dan mulai dari satu pintu masuk:

```text
/role-asisten
```

`/role-asisten` berfungsi sebagai **Single Router** — jelaskan fitur yang ingin dibangun, diperbaiki, atau diaudit, maka asisten otomatis memilihkan peran spesialis yang tepat, menyarankan tier model yang sesuai, dan memberi tahu kapan peran opsional perlu dipasang.

---

## Mengapa KruAI?

| Masalah Agen Berbasis Prompt Biasa | Solusi Struktural KruAI |
|---|---|
| **Bias mengesahkan kode sendiri** | **Clean-Room Trust Boundary:** Peran pembangun (`role-backend`, `role-frontend`, `role-database`) dilarang mengesahkan hasilnya sendiri; `role-tester` dan `role-inspektur` memverifikasi secara independen. |
| **Mengakali tes (*test gaming*)** | **Red-First TDD & Anti-Gaming:** `role-tester` wajib membuktikan tes gagal (**RED**) lebih dulu memakai nilai literal *Independent Oracle* dan dilarang mengubah kode produksi. |
| **Aturan Markdown dilupakan LLM** | **Hard Lifecycle Hooks (`.agents/hooks.json`):** Hook `PreToolUse` memblokir perintah shell destruktif, mengunci sesi audit read-only (`lock-readonly`), mencegah agen mengubah file gembok/hook sendiri (*Anti-Self-Tampering*), dan menegakkan *Hard Batch Cap* 3 file kode. |
| **Kebanyakan peran (*role bloat*)** | **Core-6 Default + Single Router:** Hanya 6 peran inti terpasang secara default; `/role-asisten` merutekan di belakang layar dan menyarankan `kruai add <role>` hanya saat sinyal objektif muncul. |
| **Amnesia konteks pada tugas besar** | **Progressive Reading & Phase-Gating:** Pembangun cukup membaca satu file `docs/conventions.md`; tugas dipecah per *vertical slice* / 1 layer (`≤3` file / `~200` baris diff per batch). |
| **Perubahan keluar dari scope** | **Diff Allowlist Check:** Verifikasi wajib `git diff --name-only` sebelum serah terima atau rilis (didukung guard `.agents/.diff-allowlist` saat commit/push). |

---

## Arsitektur Peran

### Core Pack (6 Peran Inti — Terpasang Default)

| Peran | Fungsi | Boleh Ubah Kode? |
|---|---|---|
| `/role-asisten` | **Single Router & Pintu Masuk** (Greenfield / Brownfield / Hotfix / MVP *Scope Guardian*); merutekan tugas & mendeteksi sinyal peran opsional. | Tidak |
| `/role-onboard` | Memetakan codebase eksisting dan menyusun `docs/project-brief.md`, `docs/conventions.md`, `docs/project-map.md`, & `docs/glossary.md`. | Hanya `docs/` |
| `/role-database` | Skema DDL, migrasi idempoten, indexing foreign key, RLS, dan protokol *zero data loss*. | Ya (DB/Skema) |
| `/role-backend` | API & logika bisnis *stack-agnostic*: validasi zero-trust, row locking, idempotency, keamanan webhook, & *live registry ping*. | Ya (Backend) |
| `/role-frontend` | UI Anti-AI-Slop, *Schema Mirroring* (form admin 100% cermin kolom DB), mikro-interaksi `120–250ms`, aksesibilitas keyboard, `tabular-nums`. | Ya (Frontend) |
| `/role-inspektur` | **Auditor Clean-Room:** Lacak UI → API → DB, *Multi-Pass Skeptical Audit*, 5-Dimensi Bug & *Variant Analysis*, Anti-Gaming, & *Diff Allowlist Check*. | **Tidak (Read-Only)** |

### Peran Spesialis Opsional (`npx kruai add <role>`)

| Peran | Kapan `/role-asisten` Menyarankan Pemasangannya | Boleh Ubah Kode? |
|---|---|---|
| `/role-blueprint` | Proyek Greenfield dengan `≥ 3` tabel atau kontrak API kompleks untuk dikunci di `docs/contract/` lebih dulu. | Tidak (Kontrak saja) |
| `/role-tester` | Pengujian **Red-First TDD** & 8 dimensi inversi/boundary (`N-1 / N / N+1`). | **Hanya file tes** |
| `/role-security` | Modul Auth, RBAC/IDOR, pembayaran, webhook, PII, atau profil risiko `ketat` (OWASP Top 10 / CWE). | **Tidak (Read-Only)** |
| `/role-simplifier` | File terlalu gemuk (`> 600` baris) atau duplikasi (`≥ 2` tempat); refactor *behavior-preserving* + metrik sebelum/sesudah. | Ya (Refactor) |
| `/role-research` | Membandingkan library, API pihak ketiga, atau hosting lewat docs resmi, Context7, & *live registry ping*. | **Tidak (Read-Only)** |
| `/role-copywriter` | Teks produk, microcopy UX, pesan error, dan dokumentasi bebas klise AI. | Docs / Copy |
| `/role-devops` | Audit `.env` produksi, VPS/SSH & Serverless/PaaS free-tier, release gate *fresh DB*, backup, & *smoke check*. | Config / CI / Tests |
| `/role-uiux` | Arsitek UX, hierarki informasi (*One Primary Rule*), audit heuristik `P0`–`P3`, & standar Mobile Web/PWA. | **Tidak (Read-Only)** |
| `/role-retro` | Retrospektif berbasis bukti nyata: temuan `role-inspektur`, *stale tests*, *hotspot* `CHANGELOG`, & drift `.agents/`. | **Tidak (Read-Only)** |

---

## Pagar Teknis (`.agents/hooks.json`) & Perintah CLI

Aturan berbasis teks saja bergantung pada kepatuhan LLM. KruAI menyediakan `.agents/templates/hooks.json` yang ditenagai `.agents/scripts/kruai-hook.mjs` (dipasang via `--with-hooks`, dengan 2 guard keamanan inti aktif default serta dukungan payload Antigravity, Claude Code, dan Cursor):

- **`kruai-destructive-command-guard` (`PreToolUse`, aktif):** Mencegat `git push -f/--force/--force-with-lease`, `git reset --hard`, `git clean -fd`, `DROP TABLE/DATABASE/SCHEMA`, `TRUNCATE`, `DELETE` tanpa `WHERE`, dan `rm -rf`/`-fr` (*fail-closed* `force_ask` jika JSON rusak).
- **`kruai-readonly-trust-boundary` (`PreToolUse`, aktif):** Memblokir penulisan file maupun perintah shell bermutasi (`rm`, `sed -i`, `tee`, `>`) ke luar `docs/reports/`, `docs/handoff/`, `CHANGELOG.md`, dan `docs/decisions.md` saat sesi audit dikunci, serta mencegah *anti-self-tampering* terhadap `.readonly-session`, `.diff-allowlist`, `.batch-anchor`, `hooks.json`, dan `kruai-hook.mjs`.
- **`kruai-hard-batch-cap` (`PreToolUse`, opt-in):** Menghitung file kode (unstaged + staged + untracked) sejak `.agents/.batch-anchor` (`npx kruai verify-mark`) dan memicu `force_ask` pada file ke-4.
- **`kruai-diff-allowlist-check` (`PreToolUse`, opt-in):** Memeriksa gabungan file unstaged + staged (`--cached`) + untracked terhadap `.agents/.diff-allowlist` saat `git commit` / `git push`.

### Referensi CLI

```bash
npx github:kangjessydev/kruai init [target] [--full] [--with-hooks] [--ide antigravity|cursor|copilot|all] [--dry-run]
npx github:kangjessydev/kruai update [target] [--full] [--dry-run] [--force]
npx github:kangjessydev/kruai add <role...>       # mis. role-tester role-uiux strict-qa-reviewer
npx github:kangjessydev/kruai remove <role...>    # Copot peran opsional
npx github:kangjessydev/kruai list                # Lihat peran terpasang vs tersedia
npx github:kangjessydev/kruai lock-readonly       # Kunci .agents/.readonly-session sebelum audit
npx github:kangjessydev/kruai unlock              # Buka kunci setelah audit selesai
npx github:kangjessydev/kruai verify-mark         # Reset penanda Hard Batch Cap (.agents/.batch-anchor)
npx github:kangjessydev/kruai archive <tag>       # Arsipkan laporan & handoff selesai ke docs/archive/<tag>/
npx github:kangjessydev/kruai doctor              # Verifikasi 14/14 komponen inti + audit anti-drift
```

> **Project Overlays & Smart Update:** Simpan aturan spesifik proyek di `.agents/project-overlays/<role>.md` — `kruai update` (bahkan `--force`) tidak pernah menyentuh `project-overlays/` maupun `docs/`, melacak hash SHA-256 di `.agents/.kruai-meta.json`, dan otomatis mem-backup file lokal yang dimodifikasi ke `.agents/.backup/` sebelum `--force` menimpanya.

---

## Sinergi Multi-Agen (`/swarm`, `/teamwork`) & Mode Web App Remote

- **`/swarm` & `/teamwork` (Google Antigravity):** Gunakan `/swarm` untuk eksekusi paralel dan KruAI sebagai SOP rekayasanya — misalnya Coordinator menugaskan `be-worker` (`role-backend`) dan `fe-worker` (`role-frontend`) di worktree `share` terpisah, sementara `qa-verifier` (`role-inspektur` + `role-tester`) mengaudit diff di konteks *clean-room* terpisah. Lihat [.agents/references/orchestrator-and-hooks-guide.md](./.agents/references/orchestrator-and-hooks-guide.md).
- **Mode Web App Remote (`antigravity.google.com`):** [AGENTS.md](./AGENTS.md) membuat KruAI mandiri saat dibuka langsung dari repositori GitHub tanpa CLI atau MCP lokal, mengarahkan agen cloud memakai file repo + web search serta menyertakan bukti `git diff --name-only`.

---

## Standalone Skill: `strict-qa-reviewer`

Butuh review kode adversarial dan Red-First QA di proyek lain **tanpa** memasang seluruh sistem peran KruAI?

Gunakan skill mandiri bebas dependensi di [standalone-skills/strict-qa-reviewer/SKILL.md](./standalone-skills/strict-qa-reviewer/SKILL.md) (atau pasang langsung via `npx github:kangjessydev/kruai add strict-qa-reviewer`). Di dalamnya tercakup:
- **Multi-Pass Skeptical Audit** (Concurrency/TOCTOU, IDOR/RBAC, Client Tampering, sinkronisasi UI→API→DB, Anti-Slop UI)
- **5-Dimensi Bug Hunt & Mandatory Variant Analysis**
- **Red-First TDD & 8-Dimensi Pengujian Adversarial**
- **Clean-Room Trust Boundary, Anti-Gaming & Diff Allowlist Check**

---

## Atribusi Terbuka & Lisensi

KruAI secara terbuka mencantumkan sumber standar rekayasa yang dirujuk:
- **UI & Aksesibilitas:** *Vercel Web Interface Guidelines* (v1.0.0), W3C WCAG 2.1, `pbakaus/impeccable` (Apache-2.0), `jakubkrehel/skills` (MIT), 10 Heuristik NN/g, Material Design 3, Apple HIG, *Refactoring UI*.
- **Testing & Bug Hunting:** Kent Beck *Red-First TDD* (`obra/superpowers@test-driven-development`), *Systematic Debugging* (`obra/superpowers`), *Sharp Edges*, *Variant Analysis*, *Property-Based* & *Mutation Testing* (`trailofbits/skills`).
- **Keamanan & Backend:** OWASP Top 10, CWE, *Supabase Postgres Best Practices*, DuoDiscover (*Clean-Room Trust Boundary*, *Audit Anti-Gaming*, *Diff Allowlist Check*).
- **Copywriting:** `marketingskills`, `ux-writing-skill`, `ux-microcopy-audit`, `design-system-tone`, `tech-docs`.

Berlisensi **MIT License**. Lihat [CHANGELOG.md](./CHANGELOG.md) untuk riwayat perubahan dan alasan penghapusan fitur.
