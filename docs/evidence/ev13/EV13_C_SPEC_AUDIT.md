# EV13-C spec audit

Scope: the approved EV13-C brief, `MASTER_SPEC.md`, the post-Master evolution spec, and the approved EV13 Phase 0 plan/matrix. This audit is limited to the Focus-surfaces block; it does not promote native/provider or EV12 evidence.

| Criterion | C result | Boundary checked |
| --- | --- | --- |
| FOCUS-01 Conversation | PASS for local Focus hierarchy and interaction | Explicit selected excerpt is primary; settings are contextual; canonical Sources/Handoff are reachable. The view says the excerpt is local, not live provider history. Capture still requires explicit selection/instruction/destination. |
| FOCUS-02 Files | PASS within existing capability | Nested tree, active file, separate Source membership, long-path clipping and selected-ancestor expansion were exercised. A registered selected full-file Source can be previewed by exact-ID compilation. General unselected file viewing and diffs were not invented. |
| FOCUS-03 Browser | PASS for isolated observation UI | Existing origin grant, session status, navigation/reload/stop/read controls are retained. The latest local Manual observation is primary and explicitly untrusted. No browser security boundary or automation API changed. |
| FOCUS-04 Note | PASS | One canonical Markdown editor/draft and checklist; save, checklist and execution semantics remain. An unsaved draft survived Focus exit/re-entry in the offline renderer test. |
| FOCUS-05 Terminal | PASS as C regression guard | No Terminal, PTY, shell, or ownership code was changed; focused renderer/domain tests and final diff audit found no C alteration to the normal-shell model. This is not native Electron certification. |
| FOCUS-06 Run/RunResult | PASS as C regression guard | No Run/RunResult or PRE-EV13 execution code was changed. Existing run-presentation tests are included in the 138 focused tests, and the broad suite has no new failed file versus EV13-B. Historical lifecycle evidence was not rewritten or recertified here. |

The four Focus surfaces use the same node IDs/state and EV13-B adaptive shell. No EV13-D global token/density change, EV13-E benchmark, provider bridge, new filesystem read API, browser agent mode, Canvas architecture change, deployment, or native EV12 investigation was introduced.

Known spec limit: `BrowserObservation.actor` currently has only `LOCAL_USER`; EV13-C represents that truth as Manual and does not fabricate an Agent state. Real external Conversation bridge/login/session persistence and live browser-page/native runtime behavior remain outside this renderer evidence.

Audit result: no Critical or Important EV13-C spec conflict found after the review fixes. Evidence: `EV13_C_IMPLEMENTATION_LEDGER.md`, `EV13_C_ENGINEERING_AUDIT.md`, `EV13_C_FOCUS_UX_AUDIT.md`, and `c/{before,after}/result.json`.
