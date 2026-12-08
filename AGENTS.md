<!-- KRUAI:MANAGED -->
# KruAI — Panduan Agen Proyek

Proyek ini menggunakan sistem tim peran **KruAI** di direktori `.agents/`.

## Aturan Utama
1. **Protokol Tim:** Baca dan patuhi `.agents/rules/team-protocol.md`.
   - Di luar pemanggilan peran `role-*`, jawab langsung dan ringkas tanpa ritual birokrasi peran (tetap patuhi Keamanan Agent).
   - Saat peran `role-*` dipanggil, pilih mode kerja sesuai konteks (**Mode Greenfield**, **Mode Brownfield / Stabilisasi**, atau **Mode Fast-Track Hotfix**).
2. **Pintu Masuk Tunggal (*Single Router*):** Mulai dari `/role-asisten` — asisten akan otomatis memilihkan peran spesialis yang tepat dari `.agents/roster.md` dan `.agents/skills/<nama-peran>/SKILL.md`.
3. **Sumber Kebenaran Proyek:** Periksa `docs/project-brief.md`, `docs/conventions.md`, `docs/project-map.md`, `docs/glossary.md`, `docs/decisions.md`, dan `docs/contract/` sebelum mengubah kode.

## Mode Web App / Remote Agents (`antigravity.google.com`)
Saat proyek ini dijalankan dari repositori GitHub di lingkungan cloud / Web App (tanpa terminal lokal, tanpa `npx kruai`, atau tanpa MCP/hooks lokal):
1. **Mandiri dari Repo:** Seluruh aturan inti berada di `AGENTS.md`, `.agents/rules/team-protocol.md`, `.agents/roster.md`, dan `.agents/skills/*/SKILL.md` — ikuti langsung tanpa bergantung pada CLI lokal.
2. **Fallback Tool Cloud:** Jika MCP lokal (mis. Context7) atau `.agents/hooks.json` tidak aktif di runner cloud, gunakan pembacaan file repo + pencarian web/dokumentasi resmi yang tersedia di runtime cloud.
3. **Kunci Trust Boundary & Allowlist Secara Eksplisit:**
   - Hormati *Clean-Room Trust Boundary* (pembuat kode tidak mengesahkan hasil sendiri) dan batas *Audit-Only* pada peran *read-only* (`role-inspektur`, `role-security`, `role-research`, `role-asisten`, `role-blueprint`).
   - Sebelum mengakhiri sesi, jalankan `git diff --name-only` (atau periksa daftar file yang berubah) dan sertakan bukti *Diff Allowlist Check* di laporan akhir.
