# EV-GATE 8 — Execution Profiles & Executable Notes plan

Date: 2026-09-10  
Authority: Master Spec + approved post-MASTER Evolution Spec + EV0 matrix + explicit human EV8 authorization

## Gate boundary

EV8 adds explicit human-selected execution configuration and deterministic execution of human-written Markdown checklist items. It preserves EV7 Context Manifest/Handoff provenance and does not implement Nodus Flow, new task/workflow/checklist/planner nodes, full Permission Center, Environment/Background Processes, Notification Center, Layouts, Quick Look, GitHub integration or packaging. EV9 must not start in this loop.

## Architecture

1. `ExecutionAdapter` owns provider-specific detection, capabilities, process arguments and lifecycle translation. Core uses a registry and normalized capabilities; provider conditionals do not spread through application services.
2. `ExecutionProfileService` owns project-scoped versioned profiles, default selection, capability validation and permission intersection. Quick, Deep Work and Review are editable seeded presets; user-created profiles use Custom.
3. Every Run stores an immutable `RunExecutionConfig` snapshot containing executor, adapter version, selected model/reasoning/sandbox/permission values, effective permission values, relevant capabilities and profile id/version.
4. `ExecutableNoteService` owns deterministic Markdown parsing, persistent stable checklist identity, legal state transitions, Handoff/Run links, manual or on-success progression and restart reconciliation. Markdown remains canonical and no AI derives tasks.
5. UI configuration remains contextual in the Inspector. Unsupported controls are hidden or disabled with a reason. Preview precedes execution and never bypasses EV7 context compilation.

## Frozen normalized contracts

- Adapter state: `AVAILABLE | UNAVAILABLE | DEGRADED | UNSUPPORTED_CAPABILITY`.
- Profile kind: `QUICK | DEEP_WORK | REVIEW | CUSTOM`.
- Advance policy: `MANUAL | ON_SUCCESS`.
- Checklist state: `TODO | RUNNING | DONE | BLOCKED | SKIPPED`.
- Checklist transitions: `TODO→RUNNING|SKIPPED`, `RUNNING→DONE|BLOCKED|SKIPPED`, `BLOCKED→TODO|SKIPPED`, `SKIPPED→TODO`; every other transition is rejected.
- Success comes only from adapter completion with exit code 0 plus deterministic validation. Failure or missing process blocks the current item and stops progression.
- Restart never resumes execution. A persisted RUNNING item without a live owned Run becomes BLOCKED with reason `PROCESS_DISAPPEARED_AFTER_RESTART`.
- Effective sandbox/permission is the intersection of profile request, adapter capability and Nodus policy. Unsupported requests are rejected; policy restrictions are recorded in the Run snapshot.
- Capability discovery is cached per adapter and explicitly invalidatable. Profile storage stays outside PTY streaming paths.

## Provider evidence and capability boundary

- Shell: interactive input and deterministic Run execution; no model/reasoning selection and no provider sandbox/permission flags.
- Codex CLI 0.153.4: observed `--model`, `--sandbox read-only|workspace-write|danger-full-access`, `--ask-for-approval on-request|never` and resume support. Nodus excludes dangerous full access from its EV8 policy.
- Claude Code 2.1.233: observed `--model`, `--effort low|medium|high|xhigh|max` and noninteractive print mode. Only observed safe options are exposed.
- Gemini CLI 0.47.0: observed `--model`, `--sandbox`, `--approval-mode default|auto_edit|yolo|plan` and resume support. EV8 excludes yolo.
- Model identifiers are explicit human text where the installed CLI accepts arbitrary values; EV8 does not invent a provider model catalog.
- External live executions remain opt-in. Shell remains the deterministic validation adapter.

## Persistence and evidence

Migration `0007_ev8_execution_profiles_notes` adds execution profiles, immutable Run execution config, executable-note config and checklist items with item/Handoff/Run/result lineage. Removed items remain historical rows; active projection follows current Markdown. Large context remains owned by EV7 artifacts.

Required tests cover CRUD/default/versioning, installed/absent/degraded adapters, supported/unsupported selections, immutable Run config, permission intersection, deterministic parsing, normal Markdown, duplicates/reorder/removal/edit/undo, every legal and illegal transition, manual/on-success/last-item progression, BLOCKED/skip/failure/Handoff/validation failure, restart/process disappearance, EV7 context integration and cache invalidation.

## Pre-registered performance contract

Identifier: `EV8-EXECUTION-PERF-V1`  
Harness: `EV8-EXECUTION-HARNESS-V1`  
Validity: `WINDOW_VALIDITY_CONTRACT_V2`  
Experimental flags: none  
Automatic retry/replacement: none

Frozen workload:

- 4 adapters in registry, including available and unavailable fixtures;
- 40 project profiles;
- one executable Note with 400 Markdown lines and 160 checklist items, including duplicate labels;
- 48 selected EV7 Sources with at least 1 MiB aggregate content and one artifact-backed snapshot;
- one deterministic Shell Run and one history reopen.

Fixed segment order and thresholds:

| Segment | Threshold |
|---|---:|
| capability discovery + 100 cached reads | ≤ 1,000 ms |
| profile list/default/edit projection | ≤ 1,000 ms |
| Note parse/reconcile and item render | ≤ 1,500 ms |
| EV7 compile + Handoff Preview | ≤ 2,000 ms |
| local Shell item Run + immutable result/config | ≤ 3,000 ms |
| historical execution reopen | ≤ 1,500 ms |
| maximum event-loop stall, every segment | ≤ 250 ms |
| Canvas-wide renders added, every segment | ≤ 1 |

Any Window Validity Contract failure makes the series INVALID. Any valid threshold, artifact, lineage or integrity miss is `PERFORMANCE_FAIL`. Audits run only after a complete deterministic gate PASS. Production-affecting audit fixes require the relevant gate to run again.

## Closure rule

EV8 can PASS only after adapter capabilities, profiles, immutable Run snapshot, executable Notes/state machine/progression/BLOCKED/restart semantics, normalized events, EV7 integration, permission intersection, full quality/build/smoke, valid performance, Spec/Engineering/UX audits and re-audits, EV1–EV7 regression, evidence and parity/integrity all pass. Preserve EV1–EV3 and EV5–EV7 PASS; EV4 FAIL/PENDING with both debts; EV3 19.62 fps `UNPROVEN`; EV4 invalid measurements; EV14 320/640; original Gate 10 PARTIAL. Stop before EV9.
