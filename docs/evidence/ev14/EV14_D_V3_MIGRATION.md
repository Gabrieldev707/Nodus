# EV14-D V3 new-host migration checkpoint — BLOCKED

Date: 2026-10-03, America/Fortaleza. **EV14-D remains OPEN / BLOCKED_BY_METHOD. V3 is not created, frozen, committed or pushed.** One authorized NON_ACCEPTANCE D02 attempt failed fixture readiness before input; no retry, node-menu input, EV4 sanity, host eligibility sampling or formal benchmark followed. EV14-E/F and Phase U remain NOT_STARTED.

## Host and toolchain

Stable evidence HOST_ID: `ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712`. The persisted random identity contains no machine secret and must not be replaced to circumvent STOP. Metadata in [host.json](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/host.json) is descriptive only: Windows 11 Home Single Language 10.0.26200/build26200; Intel Core i5-10300H, 4 physical/8 logical cores; 8,215,604 KiB OS-visible RAM (about 7.835 GiB); NVIDIA GeForce GTX1650 driver27.21.14.5734 and Intel UHD Graphics driver27.20.100.8280; active Intel display1920x1080; AC power. DPR was not validated because fixture assertion stopped before the DPR assertion. Node24.19.0, pnpm11.11.0, Git2.56.0.windows.1, Electron44.2.0, installed Chrome154.0.8037.93. Rust/Cargo are not required by the repository build.

## Qualification outcome

[D02 safe summary](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/d02-summary.json), run `v3-d02-2026-10-03t21-16-44-041z`: ENVIRONMENT=RENDERER_CHROME, EVIDENCE_PURPOSE=TOOLING_QUALIFICATION, CLASSIFICATION=NON_ACCEPTANCE, status=BLOCKED. The actual adapter's launch asserted rendered edges=0 against expected200 for the 100/200 Palette fixture. The preceding100-node assertion passed, but the launch did not return its complete presentation state. No dispatch/delivery/visible signal, trustworthy DPR or latency was obtained. Node menu NOT_EXECUTED. Owned context/browser/server cleanup COMPLETE.

Read-only root-cause inspection: launchD02RendererCell waits for surface and first node, then takes one immediate exact node/edge snapshot. It has no full200-edge observable readiness wait. This is a new-host fixture-readiness blocker. A timing explanation is inferred from the missing full-readiness wait, but has not been confirmed by a diagnostic or rerun. The EV4 adapter already has a bounded full-readiness validator; that does not qualify the D02 path. No post-failure adapter repair or runtime rerun was performed, and no product performance failure is inferred.

[Seal receipt](v3/ev14-v3-host-1118ff14c3944631a3b6c327fa6b7712/d02-seal-summary.json) verifies all3 durable entry hashes. Raw failure and local seal remain under ignored .tmp/v3-private-evidence; safe summaries alone are candidates for later review. No browser profile, cookie, process roster or unrelated window title is included. EV4_NOT_EXECUTED because D02 did not qualify. V3_MANIFEST_STATUS=NOT_CREATED; V3 hash/path count/self-check=NOT_APPLICABLE.

## Validation

- Locked install PASS with pnpm11.11.0; no dependency resolution/lockfile-content changes. Canonical lock SHA-256 `9cd9f7ced6f34e2de5d24aac686c58f6affcd512c62d46c41ceabe1ff73b1c58`.
- Line-ending audit PASS: historical nine identified; 357 checkout paths × three autocrlf modes match canonical bytes.
- Two canonical builds PASS; required execution set101/101 exact SHA-256 matches. Existing large-chunk warning only.
- Node tooling42/42 PASS, including four cells, signals/visibility/DPR, five attempts/MAX, invalid series, deadlines/cancellation/late results, exclusive identities, seals, mismatch STOP and EV4 schedule/continuity.
- Host policy23/23 PASS; PowerShell syntax PASS. Collector runtime and host eligibility NOT_EXECUTED.
- Focused Vitest44/44 logical tests PASS after a portability-only historical receipt test correction. Initial combined run had43PASS/1FAIL; rerunning the corrected21-test file passed21/21. It reconstructs the receipt's explicit old LF/CRLF convention and checks the original SHA-256 values; no evidence was rewritten.
- Workspace typecheck PASS; scoped ESLint PASS; Node script syntax PASS; git diff --check PASS.

## Audits and open findings

| Audit | Result / limit |
| --- | --- |
| NEW_HOST_MIGRATION_AUDIT | BLOCKED: runtime requalification incomplete |
| LINE_ENDING_AUDIT | PASS in audited execution/build scope |
| DEPENDENCY_LOCK_AUDIT | PASS, exact pinned install |
| BUILD_REPRODUCIBILITY_AUDIT | PASS same host,101 exact runtime outputs |
| D02_TOOLING_AUDIT | BLOCKED: initial200-edge readiness failed |
| EV4_TOOLING_AUDIT | NOT_EXECUTED on new host; offline schedule/Frame Undo PASS |
| HOST_COLLECTOR_AUDIT | OFFLINE_PASS23 assertions; no host samples |
| TOOLING_IMMUTABILITY_AUDIT | PARTIAL: existing mismatch rejection tests pass; no V3 to self-check |
| EVIDENCE_INTEGRITY_AUDIT | PASS for this blocked attempt: exclusive receipt, durable records, seal hashes and cleanup |
| PORTABILITY_AUDIT | PARTIAL: checkout/build proven locally; fresh-clone/qualified manifest not proven |
| ENGINEERING_AUDIT | BLOCKED; qualification conditions not met |

0 Critical; 2 Important open methodology/portability findings: (1) D02 full-fixture readiness does not qualify on this host; (2) EV4 real path and exact V3 bootstrap/clean-clone identity remain unqualified downstream. Therefore the required0Important gate is not satisfied. No acceptance threshold, timing boundary, workload, EV4 sequence or product Frame history behavior was changed.

Versioning: no staging, commit or push under the conditional V3-qualified authority. Branch/upstream remain codex/ev14-full-regression-product-audit and origin/codex/ev14-full-regression-product-audit; HEAD remains5c317fb4d3e297b0ed15683facf49fc91ed1dce8. Prospective tooling, .gitattributes, the historical-byte test correction and these records remain an uncommitted review candidate. Candidate secret scan and final Git verification are recorded in the delivery report.

STOP. Human review/new authority is required before any additional real sanity. No formal V3 host gate, PERF-01, EV4, EV14-E/F or Phase U.

## 2026-10-03 readiness continuation — latest qualified V3 checkpoint

The preceding blocked new-host checkpoint is preserved as history. [Readiness qualification and bootstrap](EV14_D_V3_READINESS_QUALIFICATION.md) is the current authority: one newly authorized D02100/200 two-path NON_ACCEPTANCE sanity and one EV4 24/48 sanity qualified, with durable seals and completed cleanup. The D02 tooling-only condition gate reuses the unchanged EV4 oracle. Original101/101 build equality is preserved, and a different-path isolated bootstrap reproduced all160 V3 manifest paths. V3 is FROZEN at SHA-256 `6eb504c9a23467c85d889f1fc5c3d6c4a0b8193d1fdaecb3f8d886bd5e8bbd6b`, portability model HOST_BOUND_BUT_REPRODUCIBLE. Offline/immutability audits pass with0Critical/0Important in tooling scope. EV14-D remains OPEN pending separate formal authorization; formal host/PERF-01/EV4 and later phases remain NOT_EXECUTED.
