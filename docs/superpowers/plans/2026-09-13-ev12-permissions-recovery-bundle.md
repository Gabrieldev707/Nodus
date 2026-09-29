# EV12 Implementation Plan

> Execute this plan with test-first slices. Preserve every failed/invalid evidence run and stop before EV13.

1. Add failing domain tests and implement the permission/recovery/bundle schemas.
2. Add failing persistence tests and implement additive EV12 tables/repositories plus explicit WAL/FULL.
3. Add failing orchestration tests and implement PermissionService, RecoveryService, and ProjectBundleService.
4. Add failing Core integration tests and wire services before supported side effects.
5. Add failing IPC tests and expose a minimal trusted main/preload surface.
6. Add renderer model/component tests and implement Permission Center, recovery notice, and transfer UI.
7. Run focused typecheck/lint/unit; fix before native work.
8. Build native EV12 acceptance and performance runners using only temporary fixtures.
9. Capture required EV12 visual states in three themes and narrow layout.
10. Run Spec, Engineering, UX, and Security audits without editing production code; record findings, return to implementation for fixes, then re-audit.
11. Run continuous EV1–EV12 regression, integrity/parity, update ledger/report, and stop.
