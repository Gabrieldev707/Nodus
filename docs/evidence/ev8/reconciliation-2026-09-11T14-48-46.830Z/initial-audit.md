# EV8 retrospective initial audit

Status: FINDINGS  
Production edits before audit: none  
Baseline commit: `f935c052ca9eb3e417301c039127c8c0ec172573`

## Evidence inspected

- Frozen MASTER, approved post-MASTER Evolution Spec and EV0 requirements matrix R39–R46.
- Original EV8 report/integrity, 338-file evidence manifest, Spec/Engineering/UX audits, findings and re-audits.
- Current domain, persistence, orchestration, adapter, Core, IPC and renderer code.
- EV9 report/integrity/evidence and current Environment, Background Processes, Activity and Usage implementation.
- Installed CLI versions: Codex 0.154.0, Claude Code 2.1.233, Gemini CLI 0.47.0.
- Current local `--help` contracts for all three provider CLIs.
- Initial directed suite: 12 files / 38 tests PASS.

## Findings

- `EV8-RECON-001` INFORMATIONAL / NO DEFECT: the initial ordering suspicion was disproved by direct code review and a passing order oracle; Nodus already emits the global option before `exec`.
- `EV8-RECON-002` MAJOR: current default Profile can be demoted/deleted without a replacement.
- `EV8-RECON-003` MAJOR: orphan Run reconciliation persists `INTERRUPTED` but no `RunResult`.
- `EV8-RECON-004` MAJOR: EV9 lacks a bounded EV8 Run/config/checklist projection and navigable Note provenance.
- `EV8-RECON-005` MINOR: Codex detector timeout is normalized as unavailable instead of degraded.

No evidence supports reclassifying earlier EV8/EV9 attempts, changing historical thresholds or attributing EV3/EV4 performance anomalies.
