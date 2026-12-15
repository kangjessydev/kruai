# Catatan Perubahan (Changelog) KruAI 📜

Semua perubahan penting pada proyek **KruAI** dicatat secara kronologis dalam berkas ini.  
Format penulisan mengacu pada [Keep a Changelog](https://keepachangelog.com/id/1.1.0/) dan menganut [Semantic Versioning](https://semver.org/).

> [!IMPORTANT]
> **Aturan Jejak Penghapusan (Anti-Regresi AI):**  
> Jika suatu fitur, file, atau konsep dihapus/ditiadakan, bagian **Dihapus & Alasan** WAJIB menyertakan konteks dan alasannya. AI/Agen di masa depan **DILARANG KERAS** menambahkan kembali apa yang sudah sengaja dihapus tanpa izin eksplisit dari User.

---

## [Unreleased]

### Ditambahkan (Added)
- **`kruai-secret-guard` (`PreToolUse`, aktif default via `--with-hooks`):** Terinspirasi dari mekanisme proteksi privasi `Multi-Agent Captain`, hook ini mencegat akses ke berkas sensitif (`.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa`, `credentials.json`), perintah shell pembuang env (`cat .env`, `printenv`), serta penulisan/commit token rahasia (`sk-*`, `ghp_*`, `AKIA*`, `PRIVATE KEY`, URI DB berkredensial) sebelum masuk ke konteks LLM atau riwayat Git. *(Catatan teknis: memakai `PreToolUse` karena `PostToolUse` pada Antigravity tidak menerima output asli tool di `stdin`.)*

## [0.4.1] - 2026-12-14

### Diperbaiki (Fixed)
- **`B1` (`isHandoffOpen`):** Memperbaiki deteksi `Status: open` pada `npx kruai doctor` dan `npx kruai archive` (`bin/kruai.js`) agar mengenali format template resmi `.agents/templates/handoff.md` (`- **Status:** open  <!-- ... -->`, variasi backtick, maupun `Status: open`) sambil mengabaikan komentar HTML pada tiket `done`.
- **`B2` (2-Way Roster Drift & Dedup):** `npx kruai doctor` kini memeriksa drift 2 arah (`installedRoles` vs `✅` di `roster.md`), mengenali entri sah di `## Custom Project Tools` tanpa *false positive*, dan `kruai update` otomatis menghapus duplikat shortcut di `Custom Project Tools` yang sudah naik ke tabel utama `roster.md`.
- **`B3` (Pesan Aman `doctor`):** Peringatan `hooks.json` belum terpasang di `npx kruai doctor` kini menyarankan `npx kruai update --with-hooks` (bukan `init --with-hooks` yang menimpa file lokal).
- **`B4` (`--dry-run` Akurat):** `ensureProjectOverlays` di `bin/kruai.js` kini mencatat `project-overlays/README.md` ke `stats.added` saat `update --dry-run`.
- **`B5` (Help & Hardening Read-Only):** Menyelaraskan teks `--help` untuk `--with-hooks` (`2 guard keamanan inti aktif default`) serta menambahkan deteksi skrip inline bermutasi (`node -e` / `python3 -c` / `perl -e` / `ruby -e`) pada `.agents/scripts/kruai-hook.mjs` saat mode Read-Only aktif.

## [0.4.0] - 2026-12-14

### Ditambahkan (Added)
- **Arsitektur *Project Overlay* & Safe Update (`A1`):**
  - Menambahkan direktori `.agents/project-overlays/` (`README.md` starter) yang **tidak pernah ditimpa** oleh `npx kruai update` maupun `--force`, serta otomatis dirujuk oleh `team-protocol.md` dan `SKILL.md`.
  - Auto-backup otomatis ke `.agents/.backup/<timestamp>/` setiap kali `--force` atau `init` menimpa berkas starter yang dimodifikasi lokal.
  - Panduan `.gitignore` eksplisit pada output `npx kruai init` (commit `.agents/`, ignore hanya file runtime sementara).
- **Engine Hook Terpusat `.agents/scripts/kruai-hook.mjs` (`A2`):**
  - Mengganti seluruh one-liner `node -e` di `.agents/templates/hooks.json` dengan skrip mandiri teruji yang mendukung payload **Antigravity, Claude Code, dan Cursor** serta memperbaiki **7 celah keamanan/logika**:
    1. Resolusi `repoRoot` dari `payload.cwd` (menutup bug silent failure saat Antigravity menjalankan hook dengan `cwd = .agents/`).
    2. `kruai-diff-allowlist-check` kini memeriksa gabungan **unstaged + staged (`--cached`) + untracked**.
    3. `kruai-hard-batch-cap` menghitung berkas untracked/staged dan mendukung reset bersih via perintah baru `npx kruai verify-mark` (`.agents/.batch-anchor`).
    4. `kruai-readonly-trust-boundary` kini juga melindungi `run_command`/`Bash` dari shell bypass (`rm`, `sed -i`, `tee`, `>`) dan *anti-self-tampering* gembok.
    5. `kruai-destructive-command-guard` diperluas mencakup `git push -f/--force-with-lease`, `git reset --hard`, `git clean -fd`, `DROP DATABASE/SCHEMA/VIEW`, `DELETE FROM` tanpa `WHERE`, dan `rm -fr`/`-rf` pada `/`, `.`, `~`, `*`.
    6. **Fail-closed (`force_ask`)** pada blok `catch` untuk hook keamanan kritis (tidak lagi *fail-open* ke `allow`).
    7. 2 guard keamanan inti (`kruai-destructive-command-guard` & `kruai-readonly-trust-boundary`) kini `"enabled": true` secara default saat dipasang lewat `--with-hooks`.
- **Audit Anti-Drift `kruai doctor` v2 (`A4`) & Rotasi Dokumen `kruai archive <tag>` (`A6`):**
  - `npx kruai doctor` kini memindai status hooks aktif, jumlah *Project Overlays*, sinkronisasi roster vs folder skill, *zombie open handoff*, dan pembengkakan jumlah laporan `docs/reports/`.
  - `npx kruai archive <tag>` (`--dry-run` didukung) memindahkan laporan & handoff selesai ke `docs/archive/<tag>/` sambil mempertahankan tiket `Status: open`.
- **Anti *Role Collapse* (`A3`) & `role-devops` Dual-Mode (`A5`):**
  - `.agents/skills/role-asisten/SKILL.md` dan `.agents/rules/team-protocol.md` kini mewajibkan delegasi subagent/swarm pasca persetujuan rencana (atau *Protocol Waiver* eksplisit pada single-chat), menyelaraskan seluruh perintah ke `npx kruai`, dan memangkas repetisi untuk menekan *instruction dilution*.
  - `.agents/skills/role-devops/SKILL.md` kini memiliki **Mode A (VPS/SSH)** dan **Mode B (Serverless/PaaS Free-Tier)** + kewajiban *Local Release Gate* pada **fresh empty DB**.
- **Paket Opsional `role-uiux` & Standar Mobile Web/PWA (`A7`):**
  - Menambahkan `.agents/skills/role-uiux/SKILL.md` (`npx kruai add role-uiux`) untuk arsitektur UX, audit heuristik `P0`–`P3`, *One Primary Rule*, *BottomSheet* 3-zona + Back `popstate`, serta metadata/manifest PWA server-side untuk Android & iOS Safari (juga ditambahkan ke Seksi 8 `.agents/references/anti-ai-slop-ui.md`).
- **Aktivasi `/role-retro` Berbasis 4 Sinyal Nyata (`A8`):**
  - Mengaktifkan `.agents/skills/role-retro/SKILL.md` (`📝` → `✅`, `npx kruai add role-retro`) yang memindai 4 bukti objektif: temuan berulang `role-inspektur`, *stale tests* `role-tester`/`role-devops`, file *hotspot* `CHANGELOG.md`, dan drift `.kruai-meta.json` / `.agents/`.
- **Standardisasi Topik & Penghapusan Hardcode Nama Model (`A9`):**
  - Seluruh peran inti (`frontend`, `backend`, `database`, `inspektur`, `devops`, `asisten`, `uiux`, `retro`) kini memiliki `## Mode / Topik Khusus` standar yang dapat diperluas lewat `.agents/project-overlays/<role>.md`.
  - Seluruh nama model spesifik dihapus dari 15 `SKILL.md` (diganti **Tier Kapabilitas**: *Deep Reasoning / Balanced / Fast*) dan dipusatkan di `.agents/references/orchestrator-and-hooks-guide.md`.

### Dihapus & Alasan (Removed)
- **Inline One-Liner `node -e` pada `.agents/templates/hooks.json`:** Dihapus dan digantikan skrip terpusat `.agents/scripts/kruai-hook.mjs` karena one-liner JSON sulit diuji, rentan *escape error*, dan menyebabkan 7 bug keamanan/logika pada evaluasi lapangan proyek produksi (#1).
- **Perintah `npx github:kangjessydev/kruai` di `role-asisten/SKILL.md`:** Diseragamkan ke `npx kruai` agar konsisten dengan seluruh dokumentasi CLI.
- **Hardcode nama model spesifik di berkas `SKILL.md`:** Dihapus agar tidak cepat usang lintas vendor/versi IDE; pemetaan contoh model dipusatkan di `.agents/references/orchestrator-and-hooks-guide.md`.

---

## [0.3.0] - 2026-12-08

### Ditambahkan (Added)
- **Lisensi MIT Resmi (`LICENSE`):** Menambahkan berkas `LICENSE` di root repositori agar kompatibel dengan standar rilis GitHub dan ekosistem open-source.
- **Dokumentasi Bilingual Profesional:**
  - `README.md` (Bahasa Inggris — utama) & `README.id.md` (Bahasa Indonesia): Dokumentasi baru bebas klise AI yang menyoroti Core-6 Pack, `kruai add/remove/list/lock-readonly`, Hard Hooks, sinergi `/swarm` & `/teamwork`, Mode Web App (`AGENTS.md`), serta standalone skill `strict-qa-reviewer`.
- **Backport Skill Spesialis & Prinsip UI/UX Universal (dari evaluasi proyek produksi):**
  - `.agents/skills/role-tester/SKILL.md`: Penguji **Red-First TDD** (*Iron Law*), 8 dimensi inversi (*Boundary Value Analysis* `N-1`/`N`/`N+1`, *State Transition*, *Property-Based Invariants*, *Falsifiability/Mutation*), dan *Independent Oracle* anti-tautologis (hanya menulis file tes & laporan).
  - `.agents/skills/role-simplifier/SKILL.md`: Spesialis refactoring *behavior-preserving* untuk memecah *God-Files* (`>600` baris), ekstraksi DRY, pembersihan kode mati (wajib catat `Dihapus & Alasan`), dan metrik Sebelum vs Sesudah.
  - `.agents/skills/role-security/SKILL.md`: Auditor keamanan *read-only* berlapis (OWASP Top 10, CWE, RBAC/IDOR, secrets/seed fail-closed, defense-in-depth finansial, SSRF/XSS).
  - `.agents/skills/role-research/SKILL.md`: Peneliti teknis *read-only* berbasis bukti (dokumentasi resmi, Context7 MCP, *live registry ping*) dengan tabel perbandingan dan tanggal verifikasi.
- **Mode Web App / Remote Agents & Standalone Skill:**
  - `AGENTS.md` (dan generator `bin/kruai.js`): Panduan mandiri untuk runner GitHub Web App (`antigravity.google.com`) tanpa ketergantungan CLI/MCP/hooks lokal.
  - `standalone-skills/strict-qa-reviewer/`: Paket skill mandiri *stack-agnostic* untuk Agensi.io (**Strict QA & Adversarial Code Reviewer**) yang memadukan Multi-Pass Audit, 5-Dimensi Bug & *Variant Analysis*, Red-First TDD, Anti-Gaming, dan *Diff Allowlist Check*.
- **Teknis Hooks Guard (`templates/hooks.json`):**
  - Menambahkan `kruai-readonly-trust-boundary` (`PreToolUse` `edit_file|write_file`, dengan proteksi *Anti-Self-Tampering* terhadap `.readonly-session`, `.diff-allowlist`, dan `hooks.json`), `kruai-hard-batch-cap` (`PreToolUse` `edit_file|write_file` untuk batas `>= 3` file kode), dan `kruai-diff-allowlist-check` (`PreToolUse` `run_command`) berstatus `"enabled": false` secara default.
- **Core-6 Default & Manajemen Peran CLI (`bin/kruai.js`):**
  - `npx kruai init` kini memasang **Core Pack (6 peran inti: `asisten`, `onboard`, `database`, `backend`, `frontend`, `inspektur`)** secara default (`--full` untuk seluruh 13 peran), ditambah perintah baru `add`, `remove`, `list`, `lock-readonly`, dan `unlock`.
- **Sinyal Deteksi Role & Tier Model Antigravity:**
  - `.agents/skills/role-asisten/SKILL.md` dan seluruh 13 `SKILL.md` kini menyertakan rekomendasi **3 Tier Kapabilitas Model** terverifikasi (`Gemini 4 Carbon`, `Gemini 4 Neon`, `Gemini 4 Argon`, `Gemini 4 Hydrogen`, `Claude Opus 5.5`, `Claude Sonnet 5.5`) serta sinyal deteksi otomatis role opsional.
  - `.agents/references/orchestrator-and-hooks-guide.md`: Menambahkan panduan kombinasi **KruAI × `/swarm` & `/teamwork`**.

### Dihapus & Alasan (Removed)
- **Jalur Proyek Animasi Video (`v1 Beta`):**
  - Memindahkan `.agents/references/video-animation-v1-beta.md` ke `archive/video-animation/` beserta `archive/video-animation/README.md`, serta menghapus jalur `/role-asisten video` dari `.agents/skills/role-asisten/SKILL.md`, `.agents/roster.md`, dan `README.md`.
  - **Alasan:** Proyek animasi dihentikan sementara agar KruAI fokus 100% pada rekayasa perangkat lunak inti (*software engineering*), mencegah *role/feature bloat* di permukaan utama, dan mematangkan produk untuk ekosistem global & Agensi.io.

### Diubah (Changed)
- **`.agents/rules/team-protocol.md`:** Menambahkan **Skeptical Cross-Impact Gate**, pola DuoDiscover (**Clean-Room Trust Boundary**, **Audit Anti-Gaming**, **Diff Allowlist Check**), *Hard Batch Cap* (`≤3` file / `~200` baris diff per batch), serta memperbarui batas wewenang untuk `role-tester`, `role-simplifier`, `role-security`, dan `role-research`.
- **`.agents/skills/role-asisten/SKILL.md`:** Menjadikan `/role-asisten` sebagai **Single Router Otomatis** (anti *decision fatigue*), menambahkan pintasan `list-role`, `<role>-topic`, dan mode `/role-asisten mvp` (*Scope Guardian*).
- **`.agents/skills/role-inspektur/SKILL.md`:** Memperkaya *Mode Investigasi & Reproduksi Bug* dengan 5 Dimensi Kritis, **Mandatory Variant Analysis**, serta *Audit Anti-Gaming* & *Diff Allowlist Check*.
- **`.agents/references/anti-ai-slop-ui.md`:** Menambahkan Seksi 7 (*Prinsip Arsitektur Informasi & Hierarki Visual Universal*: *Critique P0–P3*, *Distill*, *One Primary & Grayscale Test*, *Flat Surface Rhythm*, *Anti-Middot Soup*, *Hit Area*, *Live-First*).
- **`.agents/roster.md`, `bin/kruai.js`, `tests/kruai.test.js`, & `README.md`:** Mengaktifkan 13 peran di roster & `kruai doctor` (`21` komponen), mendokumentasikan 2 hook baru di `orchestrator-and-hooks-guide.md`, serta menambah cakupan tes otomatis.
- **`.agents/skills/role-asisten/SKILL.md`:** Menambahkan routing cepat `/role-asisten video` (dan `/role-asisten animasi`), *Domain Lock Beta*, serta seksi panduan alur `Jalur Proyek Animasi Video (/role-asisten video — v1 Beta)` yang otomatis melewati wawancara website.
- **`.agents/roster.md`:** Menambahkan tautan ke [references/video-animation-v1-beta.md](./references/video-animation-v1-beta.md).
- **`README.md`:** Menambahkan cara memanggil `/role-asisten video` langsung ke jalur animasi video (bukan web), seksi khusus **Proyek Animasi Video (v1 Beta — Eksperimental)**, tautan perpustakaan referensi baru, serta roadmap menuju `Core + Exclusive Profile Pack (v0.3.0)`.

---

## [0.2.1] - 2026-11-27

### Ditambahkan (Added)
- **Smart Update (`--dry-run`, `--force`, `.agents/.kruai-meta.json`, & `/role-asisten update`):**
  - `bin/kruai.js`: Pelacakan hash SHA-256 berkas bawaan di `.agents/.kruai-meta.json` untuk membedakan berkas standar vs berkas yang dimodifikasi lokal oleh proyek; mendukung `update --dry-run` (pratinjau tanpa menulis ke disk), proteksi otomatis `KONFLIK LOKAL` (termasuk proyek legacy tanpa metadata), dan `--force` untuk menimpa paksa.
  - `.agents/skills/role-asisten/SKILL.md`: Menambahkan alur **`/role-asisten update`** untuk menjalankan *dry-run*, mengaudit bentrokan aturan baru terhadap `docs/decisions.md` (ADR), `docs/conventions.md`, dan handoff `open`, lalu meminta konfirmasi resolusi user sebelum rekonsiliasi.
  - `tests/kruai.test.js`: Menambahkan suite uji otomatis untuk `.kruai-meta.json`, `--dry-run`, proteksi konflik lokal, `--force`, auto-update berkas tak termodifikasi, proyek legacy tanpa metadata, dan verifikasi alur `/role-asisten update`.

### Diubah (Changed)
- **`README.md`:** Menambahkan sub-seksi panduan **Smart Update** (`update --dry-run`, `update`, `--force`, `.kruai-meta.json`, dan `/role-asisten update`).

---

## [0.2.0] - 2026-11-27

### Ditambahkan (Added)
- **Peran Pembangun Inti & Auditor (Core Builders & Inspector Skills):**
  - `.agents/skills/role-database/SKILL.md`: Arsitek skema DDL, migrasi idempoten, relasi foreign key, indexing performa, RLS, protokol *zero data loss*, dan sinkronisasi kontrak skema.
  - `.agents/skills/role-backend/SKILL.md`: Pembangun logika bisnis 4-lapis (Controller, Service, Repository, Schema), Vertical Slice, mitigasi *race condition & idempotency*, pencegahan N+1 query, dan *live registry ping*.
  - `.agents/skills/role-frontend/SKILL.md`: Pembangun antarmuka anti-slop, aturan *Schema Mirroring* (form admin 100% cermin DB), mikro-interaksi 120–250ms, aksesibilitas keyboard, dan angka `tabular-nums`.
  - `.agents/skills/role-inspektur/SKILL.md`: Auditor mutu murni (*read-only*): melacak aliran data UI ➔ API ➔ DB, deteksi data dummy/mocking tersembunyi, dan audit kepatuhan anti-slop.
  - `.agents/skills/role-copywriter/SKILL.md`: Penulis teks produk, microcopy antarmuka, headline penjualan, dan pembasmi klise AI (*AI text slop*) dengan 6 opsi kerangka acuan.
  - `.agents/skills/role-blueprint/SKILL.md`: Arsitek kontrak proyek yang menyusun dan mengunci skema database (`docs/contract/database-schema.md`) dan spesifikasi API (`docs/contract/api-specs.md`) secara *read-only* sebelum kode ditulis.
  - `.agents/skills/role-devops/SKILL.md`: Peran rilis & operasional produksi *stack-agnostic* dengan alur 4 fase (*Local Release Gate & Read-Only Server Audit* ➔ *Release Tag* ➔ *Backup & Deploy Terkendali + Post-Deploy Live Smoke Check* ➔ *Rollback Plan & Security Lock*), termasuk *Server File Ownership Guard*, *Pre-Migration Row-Count Guard*, dan *IP/Secret Redaction Rule*.
- **Standar Keamanan Transaksi, Concurrency & Integritas State:**
  - `.agents/references/transaction-and-state-security.md`: Referensi produksi baru (*Zero-Trust Payload & Console Tampering*, *ACID Row Locking & Idempotency*, *Payment Webhook State Machine*, *Canonical URL & Anti-Negative Caching*, serta *External API Contract Check & Production Data Sanity `COUNT(*)`*).
- **Standar & Kerangka Copywriting Antarmuka:**
  - `.agents/references/copywriting-frameworks.md`: Standar penulisan manusiawi merujuk terbuka pada 5 kerangka komunitas (`marketingskills`, `ux-writing-skill`, `ux-microcopy-audit`, `design-system-tone`, `tech-docs`) serta Opsi 6 Sintesis Mandiri berprotokol deklarasi kejujuran (*confidence & blindspot declaration*).
- **3 Mode Kerja Resmi & Siklus Penutupan Handoff:**
  - `.agents/rules/team-protocol.md` & `.agents/skills/role-asisten/SKILL.md`: Memisahkan alur kerja menjadi **Mode Greenfield** (Proyek Baru), **Mode Brownfield / Stabilisasi** (Proyek Lanjutan), dan **Mode Fast-Track Hotfix** (≤2 file dengan 3 pagar besi).
  - Penambahan protokol penutupan siklus handoff (`Status: open` → `Status: done` + field `Diselesaikan di:`) pada seluruh peran dan `.agents/templates/handoff.md`.
- **Pola Generik Lintas Domain (`feature-matrix.md`):**
  - `.agents/references/feature-matrix.md`: Menambahkan **Seksi 0 (Pola Generik Lintas Domain)** mencakup pola *Generic CRUD Admin*, *Dashboard & Reporting*, dan *File Upload & Media Handling* (Fundamental vs Lanjutan).
- **Panduan Orchestrator, Starter Lifecycle Hooks & Test Suite:**
  - `.agents/references/orchestrator-and-hooks-guide.md`: Panduan memilih model `Orchestrator (Neon/Argon)` vs `Hydrogen` untuk peran KruAI serta tata cara penggunaan `.agents/hooks.json`.
  - `.agents/templates/hooks.json`: Starter hooks non-aktif default (`"enabled": false`) untuk *destructive command guard* (`PreToolUse`) dan placeholder *post-edit lint* (`PostToolUse`).
  - `tests/kruai.test.js`: Automated test suite *zero-dependency* berbasis `node:test` yang menguji CLI (`init`, `update`, `doctor`, `--ide`, `--with-hooks`, guard `src === dest`), validitas frontmatter YAML seluruh skill, integritas tautan/status `roster.md`, validitas template `hooks.json`, dan cek anti-regresi.

- **Paket NPM CLI Scaffolder (`kruai`):**
  - `package.json`: Konfigurasi paket npm publik untuk executable CLI `kruai` dan test script `node --test tests/*.test.js`.
  - `bin/kruai.js`: Skrip CLI *zero-dependency* Node.js untuk mengeksekusi `npx kruai init`, `npx kruai update` (pembaruan non-destruktif tanpa menimpa `docs/`, `hooks.json`, `Custom Project Tools`, maupun bridge IDE kustom), dan `npx kruai doctor`, dilengkapi dukungan multi-IDE lewat flag `--ide <antigravity|cursor|copilot|all>` (generator `AGENTS.md`, `.cursor/rules/kruai-protocol.mdc`, `.github/copilot-instructions.md` ber-marker `<!-- KRUAI:MANAGED -->`), flag `--with-hooks`, pengecualian folder internal `.agents/docs/`, serta guard `src === dest`.

### Diubah (Changed)
- **`bin/kruai.js`:** Menyelaraskan pembuatan starter `docs/glossary.md` ke format tabel 4 kolom sesuai `.agents/templates/glossary.md`, mengecualikan `.agents/docs/` dari penyalinan `init`/`update`, menambahkan pengecekan `role-blueprint`, `role-devops`, `transaction-and-state-security.md`, dan `orchestrator-and-hooks-guide.md` pada `doctor` (`17` komponen), menambahkan `update`, `--ide`, `--with-hooks`, serta mengembalikan exit code `1` jika `doctor` gagal atau perintah/opsi tidak dikenali.
- **`README.md`:** Menambahkan panduan instalasi langsung tanpa clone (`npx github:kangjessydev/kruai init`), opsi `--ide cursor|copilot|all`, `--with-hooks`, dan `update`, seksi cara berkontribusi via GitHub Issues, pembaruan diagram Fase 1 (3 mode kerja + `role-blueprint` aktif), pengaktifan `role-copywriter`, `role-blueprint`, dan `role-devops`, perampingan `/role-motion`, penambahan referensi `transaction-and-state-security.md` & `orchestrator-and-hooks-guide.md`, penyeragaman durasi motion (`120-250ms`), serta penyelarasan *Context Window Guard* berbasis *vertical slice*.
- **`.agents/skills/role-asisten/SKILL.md`:** Menambahkan alur konfirmasi gaya bahasa dan copywriting (6 opsi), pemilihan 3 Mode Kerja Resmi (melebur alur proyek baru ke Mode Greenfield untuk menutup dead-end `/role-init`), memperbaiki duplikasi sub-poin `F.`, dan menyeragamkan nama file handoff menjadi `YYYY-MM-DD-asisten-to-<peran>-<topik>.md`.
- **`.agents/skills/role-backend/SKILL.md`:** Dirombak menjadi 100% *stack-agnostic* (menghapus istilah hardcoded JS/Node seperti `Zod`/`Vitest`/`src/`), mendukung pemisahan lapisan adaptif (*component-driven* & profil risiko), menambahkan aturan *Zero-Trust Payload*, webhook & *cache hygiene*, kalibrasi skala *vertical slice*, serta mewajibkan *External API Contract Check*.
- **`.agents/skills/role-inspektur/SKILL.md`:** Diperkuat dengan pola **Multi-Pass Skeptical Audit** (3 pass: Transaksi/Concurrency/Webhook, Fundamental Journey/IDOR/Subdomain, Console Tampering/Skema DB), audit status verifikasi kontrak API eksternal, serta **Mode Investigasi & Reproduksi Bug** (peleburan `role-bug-hunter`).
- **`.agents/skills/role-onboard/SKILL.md`:** Mewajibkan pembuatan `docs/conventions.md` saat onboarding proyek lanjutan serta penutupan handoff masuk (`open` → `done`).
- **`.agents/roster.md`:** Memperbarui status `role-frontend`, `role-backend`, `role-database`, `role-inspektur`, `role-copywriter`, `role-blueprint`, dan `role-devops` menjadi ✅ (aktif), merampingkan daftar menjadi 14 peran (menghapus `role-motion`, `role-bug-hunter`, `role-help`), menambahkan tautan `transaction-and-state-security.md`, `orchestrator-and-hooks-guide.md`, & `copywriting-frameworks.md`, menghapus tautan internal `.agents/docs/` agar tidak terjadi *broken link* di proyek target, serta memperjelas batas wewenang dan ringkasan tugas peran.
- **`.agents/rules/team-protocol.md`:** Menambahkan *Cakupan Aktivasi (Scope Guard)* agar obrolan umum di luar `/role-*` tidak dibebani birokrasi peran, mengkalibrasi *Context Window Guard* berbasis *vertical slice* / 1 layer (≤8 file / ≤400 baris; ≤3–5 file kritis untuk risiko `ketat`), merampingkan duplikasi *Kualitas kode & Standar Produksi*, menambahkan pasal *CHANGELOG Discipline*, menyelaraskan wewenang `role-copywriter`, menyeragamkan format & penutupan handoff, memperbarui contoh auditor *Audit-Only Mode*, serta menambahkan *3 Mode Kerja Resmi*.
- **`.agents/skills/role-{database,frontend}/SKILL.md` & `.agents/references/anti-ai-slop-ui.md`:** Menyelaraskan kalibrasi skala *vertical slice*, merampingkan duplikasi checklist UI di `role-frontend`, dan menegaskan simbol tipografi (`…`, `“` `”`) di `anti-ai-slop-ui.md` hanya untuk copy/teks UI pengguna (bukan kode/JSON).
- **`.agents/docs/{role-architecture,discussion-records}.md` & `.agents/planned-roles.md`:** Menyinkronkan status peran aktif (`role-blueprint`, `role-frontend`, `role-backend`, `role-database`, `role-copywriter`, `role-inspektur`, `role-devops`), menyeragamkan durasi motion ke `120-250ms`, serta mencatat peleburan `role-init`, `role-motion`, `role-bug-hunter`, `role-help`, dan kalibrasi *Context Window Guard*.
- **`.agents/skills/role-{copywriter,inspektur}/SKILL.md` & `.agents/templates/handoff.md`:** Memisahkan masukan wajib vs referensi *on-demand* agar selaras dengan prinsip *Progressive Reading*, menyelaraskan wewenang `role-copywriter`, serta mewajibkan penutupan status handoff masuk (`open` → `done`).

### Dihapus & Alasan (Removed & Rationale)
- **`role-init` (rencana peran di `.agents/roster.md` & `README.md`):**
  - *Alasan Penghapusan:* Menimbulkan *dead-end* bagi pengguna proyek baru karena berkas `SKILL.md`-nya belum ada, dan fungsinya tumpang tindih dengan wawancara kebutuhan milik `role-asisten`. Dilebur langsung menjadi **Mode Greenfield** di dalam `role-asisten` yang langsung menyiapkan dokumen awal proyek lalu mengarahkan ke `role-blueprint`.
  - *Instruksi Anti-Regresi:* **JANGAN membuat kembali peran terpisah `role-init`** tanpa izin eksplisit dari User.
- **`role-motion` (rencana peran di `.agents/roster.md`, `README.md` & `.agents/docs/role-architecture.md`):**
  - *Alasan Penghapusan:* Terlalu mikro untuk dijadikan peran terpisah; standar timing `120-250ms` dan kepatuhan GPU/reduced-motion sudah melekat langsung di checklist `role-frontend` dan `.agents/references/motion-guidelines.md`.
  - *Instruksi Anti-Regresi:* **JANGAN pisahkan kembali menjadi peran mandiri** kecuali proyek menuntut tim animasi khusus dan disetujui eksplisit oleh User.
- **`role-bug-hunter` (rencana peran di `.agents/roster.md` & `.agents/docs/role-architecture.md`):**
  - *Alasan Penghapusan:* Tugas investigasi dan reproduksi bug secara *read-only* selaras langsung dengan wewenang auditor `role-inspektur`, sehingga dilebur sebagai *Mode Investigasi & Reproduksi Bug* di dalam `role-inspektur`.
  - *Instruksi Anti-Regresi:* **JANGAN buat ulang sebagai peran terpisah** tanpa izin eksplisit dari User.
- **`role-help` (rencana peran di `.agents/roster.md` & `.agents/docs/role-architecture.md`):**
  - *Alasan Penghapusan:* Tidak memerlukan skill terpisah karena daftar peran sudah dapat diakses melalui `/role-asisten`, `.agents/roster.md`, dan CLI `kruai doctor`.
  - *Instruksi Anti-Regresi:* **JANGAN buat ulang sebagai peran terpisah** tanpa izin eksplisit dari User.

### Rencana Selanjutnya
- Uji coba nyata alur end-to-end KruAI di proyek riil.

---

## [0.1.0] - 2026-10-27

### Ditambahkan (Added)
- **Penamaan Resmi Proyek:** Diresmikan nama **`KruAI`** (*The Production-Grade Engineering Crew for Vibe Coders*).
- **README Utama (`README.md`):** Dokumentasi visi, perbandingan masalah AI vs solusi KruAI, diagram alur, dan roadmap.
- **Standar & Doktrin Desain Anti-Slop:**
  - `.agents/references/anti-ai-slop-ui.md`: Standar mikroskopis UI (keyboard navigation, zero layout shift, visual density, feedback interaksi) diadopsi terbuka dari *Vercel Web Interface Guidelines v1.0*.
  - `.agents/references/design-styles.md`: Katalog gaya visual independen (Minimalist Clean, Luxury, Dark Studio, Neo-Brutalism, Earthy).
  - `.agents/references/asset-types.md`: Panduan aset visual (Fotografi, 3D Spline, 2D Vector, Generative AI).
  - `.agents/references/typography-styles.md`: Aturan tipografi, font pairing, dan kewajiban `tabular-nums` untuk angka/harga.
  - `.agents/references/motion-guidelines.md`: Durasi mikro-animasi (120–250ms), kurva `cubic-bezier`, dan `prefers-reduced-motion`.
- **Standar Rekayasa & Arsitektur Backend:**
  - `.agents/references/backend-architecture-best-practices.md`: Pemisahan 4 lapis (Controller, Service, Repository, Schema), Vertical Slice, mitigasi race condition/idempotency, dan database query optimization (Supabase & Postgres best practices).
- **Matriks Fitur & Definition of Done:**
  - `.agents/references/feature-matrix.md`: Pemilahan ketat antara **Fitur Fundamental** (Pondasi Wajib) vs **Fitur Lanjutan** (Ekstensi) untuk Autentikasi, Katalog, Checkout/Keranjang, dan Studio Media.
- **Arketipe Website (`.agents/references/website-archetypes.md`):** 7 jenis arketipe website umum beserta blindspot teknis vibe coder.
- **Sintesis Konvensi (`.agents/templates/conventions.md`):** Cetak biru konvensi stack spesifik untuk dikonsumsi peran pembangun tanpa perlu membaca ratusan file referensi.
- **Dokumen Rekaman Memori & Arsitektur:**
  - `.agents/docs/role-architecture.md`: Dokumen arsitektur teknis sistem tim peran.
  - `.agents/docs/discussion-records.md`: Arsip keputusan diskusi dan Architecture Decision Records (ADR).

### Diubah (Changed)
- **`.agents/rules/team-protocol.md`:**
  - Menambahkan **Aturan Cermin Skema (Schema Mirroring Rule)**: Form admin dilarang disunat menjadi sekadar input nama/harga; wajib mencerminkan 100% kolom database.
  - Menambahkan **Aturan Keterbukaan Sumber (Open Attribution Rule)**: Dilarang mengklaim standar pihak ketiga sebagai buatan internal; wajib menyebutkan nama sumber dan versi secara transparan.
  - Menambahkan **Verifikasi Versi Real-Time (Live Registry Ping)**: Dilarang menebak versi stack dari memori training; wajib cek registry resmi (`npm view`, `curl pypi`, dll.).
  - Menambahkan **Mode Audit Saja (Audit-Only Mode)**: Peran auditor dilarang keras mengubah kode saat dipanggil dengan kata kunci "audit".
  - Menambahkan **Context Window Guard & Phase-Gating**: Tugas >3 file atau >200 baris kode wajib dipecah menjadi fase-fase terpisah.
- **`.agents/skills/role-asisten/SKILL.md`:** Diperbarui menjadi gerbang utama non-invasif: melakukan wawancara multi-dimensi (desain, aset, tipografi), memilah fitur fundamental vs lanjutan, dan melakukan audit rekonsiliasi folder `.agents/` eksisting tanpa merusak skill kustom pengguna.
- **`.agents/roster.md` & `.agents/planned-roles.md`:** Standardisasi awalan `role-` untuk seluruh peran agar terkelompok rapi di menu slash IDE.
- **Repository Remote:** Remote Git diperbarui dari `kangjessydev/diskusi-ai` menjadi `kangjessydev/kruai`.

### Dihapus & Alasan (Removed & Rationale)
- **`tanya.md` (DIHAPUS):**
  - *Alasan Penghapusan:* Awalnya dibuat sebagai scratch file sementara untuk draft pertanyaan user. User dan arsitek menyepakati bahwa proses penggalian kebutuhan wajib dilakukan langsung secara interaktif oleh `role-asisten` di jendela chat dan disintesis ke `docs/project-brief.md`, bukan lewat file `tanya.md` yang membuat root repository berantakan.
  - *Instruksi Anti-Regresi:* **JANGAN membuat kembali file `tanya.md` di root repo.** Pertanyaan alur proyek ditangani oleh `role-asisten`.

---

[Unreleased]: https://github.com/kangjessydev/kruai/compare/v0.2.1...HEAD
[0.2.1]: https://github.com/kangjessydev/kruai/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/kangjessydev/kruai/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/kangjessydev/kruai/releases/tag/v0.1.0
