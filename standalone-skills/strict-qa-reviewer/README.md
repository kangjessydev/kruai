# Strict QA & Adversarial Code Reviewer

> **Standalone Skill** — Zero dependencies, 100% stack-agnostic, ready for Antigravity IDE, Antigravity Web App (`antigravity.google.com`), Cursor, or GitHub Copilot.

## What It Does
Most AI code reviews only check surface-level syntax or happy-path tests. **Strict QA & Adversarial Code Reviewer** turns your agent into a skeptical, clean-room reviewer that:
- Hunts **TOCTOU race conditions**, **IDOR/RBAC gaps**, **client payload tampering**, and **migration drift**.
- Runs **Variant Analysis** — when it finds 1 bug, it sweeps the entire repo for twin bugs.
- Enforces **Red-First TDD** with **8 Inversion Dimensions** (`N-1 / N / N+1` boundaries, state transitions, property invariants, and falsifiability checks).
- Prevents **Test Gaming** (catches tautological tests, weakened assertions, and dummy data leaks).
- Runs a **Diff Allowlist Check** (`git diff --name-only`) so no out-of-scope edits slip into your PR.

## Quick Start Prompts
- **Pre-Release Audit:** `"Use strict-qa-reviewer in pre-release mode on my current git diff."`
- **Bug Hunt:** `"Use strict-qa-reviewer in bug-hunt mode on our checkout and webhook handlers."`
- **Red-First Tests:** `"Use strict-qa-reviewer in red-test mode to write failing boundary and concurrency tests for the coupon service."`
- **UI & Data Sync Audit:** `"Use strict-qa-reviewer in audit mode to trace UI -> API -> DB and check for dummy data or AI-slop UI."`

## Open Attribution
Synthesized with open attribution from Kent Beck's *Red-First TDD* (`obra/superpowers`), *Systematic Debugging*, *Sharp Edges & Variant Analysis* (`trailofbits/skills`), *Vercel Web Interface Guidelines*, and DuoDiscover's *Clean-Room Trust Boundary*, *Audit Anti-Gaming*, and *Diff Allowlist Check*.
