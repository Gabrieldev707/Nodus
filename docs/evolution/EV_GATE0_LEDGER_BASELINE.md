# Nodus Implementation Ledger

Current Gate: Gate 10 — GitHub / Packaging / Polish
Status: PARTIAL — GitHub authentication verified; Gate 10 implementation remains pending

## Completed

- Registered the approved Master Spec in the repository with the product name Nodus.
- Created the pnpm workspace and strict shared TypeScript configuration.
- Added the independent `@nodus/core` runtime bootstrap with an explicit lifecycle.
- Added the Electron/React/Vite desktop shell.
- Added hardened BrowserWindow options, navigation denial, a minimal preload API, and CSP.
- Added focused lifecycle and Electron-boundary tests using Vitest.
- Gate 0 PASS: `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all exited 0 on 2026-09-04.
- Gate 0 production smoke PASS: Electron emitted `NODUS_DESKTOP_READY` with title `Nodus`, `visible: true`, `destroyed: false`, and exit code 0.
- Added explicit Gate 1 domain entities, Zod boundary schemas, and guarded Run/TerminalSession state machines.
- Added a typed sequential Event Bus with unsubscribe, noncritical subscriber isolation, and critical error propagation.
- Added SQLite/Drizzle schema, an idempotent versioned migration, and repositories for Projects, Runs, and Activity.
- Added Activity projection from typed events and an in-process GraphQL Yoga API with validated Project creation.
- Composed database ownership, migrations, repositories, events, Activity, GraphQL, and lifecycle in the renderer-independent Core.
- Gate 1 PASS: `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` all exited 0 on 2026-09-04.
- Gate 1 test evidence: 8 test files and 27 tests passed, including real in-memory SQLite migration/persistence and composed close/reopen persistence.
- Gate 1 production smoke PASS: Electron started the composed Core with an in-memory database, emitted `NODUS_DESKTOP_READY`, and exited 0.
- Added a Core-owned `ProcessManager` backed by the official `node-pty` native module with platform shell detection.
- Added real interactive session input, resize, suspend/resume, interrupt, termination, bounded 10k-line default scrollback, streamed disk logs, and a three-session default capacity.
- Added provider-neutral `ExecutionAdapter` contracts and a fully testable `ShellAdapter` with async observation.
- Added terminal metadata/resource repositories, restart orphan detection, GraphQL terminal operations, and `terminalOutput` subscription streaming.
- Gate 2 PASS: install, typecheck, lint, 11 test files / 36 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 2 real PTY acceptance PASS: a native interactive shell ran in the requested project directory, streamed its output, and persisted the same output to disk.
- Gate 2 renderer-remount acceptance PASS: detaching and reattaching independent output observers did not terminate or recreate the Core-owned PTY session.
- Added deterministic ContextService ordering, explicit inclusion, exact character/byte/item metrics, labeled token estimates, stable serialization, and deep-frozen snapshots.
- Added guarded Handoff lifecycle plus transactional Handoff/context, Run, and RunResult persistence/history.
- Added Shell Run orchestration with immutable context artifacts, explicit completion sentinels, disk output, deterministic status transitions, Git status/diff observation, and noncritical notification delivery.
- Added GraphQL Handoff creation/dispatch and Handoff/Run/RunResult history queries; native notifications are injected only by Electron main.
- Gate 3 PASS: typecheck, lint, 15 test files / 45 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 3 real roundtrip PASS: GraphQL Handoff → native PTY command → tracked file change → Git diff → RunResult/Activity/notification → clean shutdown/restart → durable history.
- Added a provider-neutral `RunExecutionAdapter` contract whose implementations own provider-specific launch and completion protocols.
- Added a real `CodexAdapter` for the installed official Codex CLI 0.144.6, preserving its existing authentication/configuration and transporting an explicit immutable Handoff context path.
- Added CODEX Handoff dispatch through the composed Core and GraphQL, with streamed logs, scoped interrupt/termination, logical terminal lifecycle, deterministic RunResult, Git observation, Activity, and notifications.
- Made adapter launch/stream exceptions deterministic: they now produce a FAILED Run, FAILED RunResult, failure event with cause, and a durable empty-or-populated terminal log.
- Gate 4 real Codex adapter acceptance PASS: official `codex exec --ephemeral --json` completed a harmless read-only request in an isolated temporary Git project and returned the required token with exit code 0.
- Gate 4 full Core roundtrip PASS: GraphQL Handoff → official Codex CLI → deterministic RunResult/session/log/notification completed with exit code 0 and durable observable state.
- Gate 4 PASS: typecheck, lint, 16 standard test files / 48 tests, production build, and Electron smoke all exited 0 on 2026-09-04; two credentialed live tests were separately enabled and both passed.
- Selected the Gate 5 explicit-selection bridge: the provider owns authentication/session/history, while only user-selected text crosses into a provenance-bearing immutable Handoff.
- Added exact-text conversation selection boundary validation, `ConversationBridgeService`, and in-process GraphQL capture/result-transfer operations.
- Added deterministic result transfer text containing Run ID, status, exit code, duration, changed files, diff availability, and timestamp without leaking local artifact paths or inventing a summary.
- Documented the Gate 5 candidate evaluation. Existing private-tab attachment was denied by the browser security boundary; no page content was accessed and no circumvention was attempted.
- Gate 5 local evidence PASS: typecheck, lint, 18 standard test files / 53 tests, production build, and Electron smoke all exited 0 on 2026-09-04.
- Gate 5 live acceptance PASS on 2026-09-04: 1/1 test passed in 92.70s with process exit 0 against the official authenticated Codex CLI in `read-only` and `--ephemeral` mode.
- Gate 5 exact external prompt was: `Respond with exactly NODUS_GATE5_BRIDGE_OK. Do not run tools or change files.`, followed by the adapter control suffix `Nodus immutable context snapshot: <ephemeral context.txt path>` and `Use that file as explicit supporting context.`
- Gate 5 exact local Handoff context was `[CONVERSATION_SELECTION]`, `source={"providerId":"chatgpt","transfer":"EXPLICIT_SELECTION"}`, and `The explicitly selected acceptance token is NODUS_GATE5_BRIDGE_OK.` No project file was attached or modified.
- Gate 5 received evidence: Codex output contained `NODUS_GATE5_BRIDGE_OK`; the persisted Run and RunResult were `COMPLETED`, exit code `0`, changed files `[]`, and the safe return text reported `Changed files (0): - none` without the ephemeral/private path.
- Gate 5 PASS real: explicit selection → immutable Handoff → official Codex → persisted deterministic RunResult → safe conversation return text completed successfully.
- Registered `docs/product/VISUAL_IDENTITY.md` as the frozen Nodus visual addendum: Pure Light/Pure Dark only, neutral monochrome Canvas-first IDE direction, SVG icon consistency, semantic status color, and restrained functional motion.
- Added bounded Canvas schemas and SQLite repositories for the six frozen node types, geometry, semantic directed connections, project isolation, duplicate/self-edge rejection, and deterministic snapshots.
- Added a renderer-independent `CanvasService`, GraphQL operations, and six narrow Electron IPC channels with Zod validation, exact trusted-sender checks, frozen preload exposure, and no renderer database/GraphQL authority.
- Added the controlled React Flow Canvas with pan/zoom, persisted drag/resize/connect, minimap, runtime status projection, semantic connection states, compact Lucide-based nodes, collapsible labeled sidebar, functional empty states, and Pure Light/Pure Dark switching.
- Gate 6 real restart evidence PASS: all six node types, geometry, and connections survived an actual SQLite close/reopen without moving backend truth into the renderer.
- Gate 6 rendered acceptance PASS: the production Electron application rendered six Core-backed nodes and five initial connections, exercised zoom and pan, persisted drag and resize through narrow IPC, persisted a sixth explicit connection, switched both frozen themes, and emitted zero renderer page errors.
- Gate 6 visual evidence: `docs/evidence/gate6-pure-dark.png` and `docs/evidence/gate6-pure-light.png`, captured from the native Electron window after automated behavioral assertions.
- Gate 6 quality PASS on 2026-09-04: `pnpm lint`, `pnpm typecheck`, `pnpm test` (25 files passed, 3 credentialed live files skipped; 67 tests passed, 3 skipped), `pnpm build`, and the production Electron smoke all exited 0.
- Gate 6 PASS real: the Canvas is a persisted projection/control surface over Core state and meets the frozen visual addendum without claiming final Gate 10 polish.

## In Progress

- Gate 8 isolated agent Browser runtime: sessions, origin policy, rendering, explicit read/snapshot, provenance, and Activity.

## Blocked

- None.

## Tests

- unit/integration: 106 passing in 42 files; 3 credentialed live tests remain skipped. Gate 9 adds real Windows process counters, CPU/PID/peak semantics, prepared-versus-sent context, SQLite/GraphQL restart and trusted Usage IPC, plus prior gates.
- integration: real SQLite migrations are idempotent; Project and terminal metadata persist; stale live sessions become `ORPHANED` on restart.
- acceptance: real native PTY command/output/cwd/disk-log roundtrip passed on Windows.
- live acceptance: one direct official Codex adapter test and one full GraphQL/Core/Codex roundtrip test passed against the installed authenticated CLI; both remain opt-in and are skipped by the standard offline suite.
- Gate 5 live acceptance: the third opt-in test passed separately against the official authenticated Codex CLI in read-only mode after explicit authorization.
- e2e: Electron production launch/render smoke passed; the Gate 6 Electron-capable acceptance exercised pan, zoom, drag, resize, connect, both themes, and real Core snapshots, with native-window screenshots retained as evidence.

## Build

- Gate 9 production build passed for all workspace packages; Electron main, CommonJS preload, renderer and CSP artifacts verified. Typecheck/lint/test/build and isolated production smoke all exited 0. Renderer JavaScript: 409.29 kB / 128.42 kB gzip after measured import optimization.

## Security Checks

- Electron renderer isolation is behaviorally protected by tests.
- Unexpected renderer windows are denied.
- Cross-origin renderer navigation is denied.
- CSP is declared in the renderer document.
- GraphQL is in-process only and binds no unauthenticated network listener.
- Renderer/preload expose no persistence, event, database, or GraphQL authority.
- Canvas IPC exposes only six allowlisted operations, validates inputs at the privileged boundary, and rejects any sender other than the main renderer webContents.
- Context IPC adds nine allowlisted commands with trusted-sender/input validation; context Handoff creation verifies project ownership, an explicit directed connection, and current saved selections. It never dispatches an adapter.
- Gate 7 file reads reject traversal, drive-relative/ADS/NUL paths, resolved junction escapes, invalid UTF-8 and binary text; reads are bounded to 2 MB per file / 10 MB total.
- Optional external dependency audit was not executed: the approval boundary rejected sending dependency metadata to an advisory service. No audit PASS is claimed, and no bypass was attempted.
- `node-pty` is explicitly allowlisted under pnpm 11 `allowBuilds`; unreviewed dependency build scripts remain denied by default.

## Architecture Deviations

- Drizzle's stable 0.45 line did not export the official `node:sqlite` driver required by this architecture. Gate 1 uses the official `drizzle-orm@1.0.0-rc.4` driver surface and protects it with real SQLite integration tests.
- The noninteractive Codex Run path uses Node child-process pipes instead of a PTY because Windows ConPTY altered/wrapped the CLI JSONL stream during the spike. Interactive Shell sessions remain real `node-pty` sessions; the provider-neutral adapter boundary is unchanged.

## Known Limitations

- The renderer now includes the persisted Canvas, context inspectors and local immutable Handoff creation. Interactive PTY/provider dispatch UI and whole-product integration remain unfinished; a local snapshot is not represented as a dispatched Run.
- Preload exposes immutable runtime metadata plus narrow Canvas/context commands, not arbitrary IPC, filesystem, database, or GraphQL access.
- GraphQL Yoga uses unmasked errors at the current in-process-only boundary so validated input errors remain inspectable; this must be tightened before any network exposure.
- Global Usage measures Windows managed root/Browser renderer PID RAM and normalized CPU deltas. First/unsupported samples are unavailable, not zero. Other platforms currently expose metadata only; complete process trees and application-shell totals are not claimed. Legacy per-terminal sample endpoints still expose basic metadata only.
- Sampled RAM peaks cover observed process samples during the current app session. Historical Browser runtime is unavailable because crash recovery cannot reconstruct the exact exit time. No automatic suspension/killing or external telemetry is implemented.
- Corrected a Gate 2 capability overclaim: node-pty pause/resume only controls the output socket. Process suspension now explicitly reports unavailable and refuses to set a false SUSPENDED state.
- Interactive shells inherit the desktop user's OS permissions; project path validation is not advertised as an OS sandbox.
- The Shell completion protocol uses an explicit per-Run sentinel, buffers across PTY chunk boundaries, and preserves raw output on disk.
- Codex startup inherits the user's own CLI config/plugins and can therefore be slower or emit nonfatal provider/plugin diagnostics; Nodus never reads or stores the CLI credential material.
- Codex waiting-for-human-input detection is not claimed for noninteractive `codex exec`; completion is grounded in the child-process exit event.
- On Windows, graceful SIGINT delivery to a piped Codex child is best-effort; forced termination remains scoped to that child process.
- The passing Windows suite can emit nonfatal `AttachConsole failed` diagnostics from node-pty's ConPTY process-list helper during teardown; the final Gate 7 suite exited 0 with all 87 standard assertions passing.
- The selected Conversation Bridge is intentionally explicit and adds one user transfer in each direction; no automatic provider-history access or result insertion is claimed.
- Provider-specific embedded/companion automation remains unvalidated and would require isolated human authentication, explicit sensitive-page authorization, and provider-policy review.
- Gate 6 establishes the neutral Canvas-first Pure Light/Pure Dark system, but final accessibility, density, motion, packaging, and whole-product visual polish remain explicit Gate 10 work; functional UI is not being treated as final polish.
- Browser and Usage are implemented. Disabled Activity/GitHub surfaces do not claim capabilities from later gates.
- Browser origin/permission enforcement is an Electron application boundary, not an OS network sandbox. Agent click/type/upload and provider authentication are not claimed. Each session has a unique nonpersistent partition; metadata and explicit bounded observations persist, not personal browser state.
- Gate 7 tree is bounded to 2,000 entries / 12 levels. Larger trees report the limit; selected unavailable sources stay visible for explicit removal. Binary files are not silently converted to textual Handoff context.
- Gate 10 still owns final accessibility/contrast, full responsive density, inspector ergonomics, unsaved-close warnings, motion and whole-product visual polish. The structured Diagram editor is intentionally not a general design tool.

## Next

- The authorized GitHub authentication check is complete. User-facing integration, packaging and visual/accessibility refinement remain pending; no Gate 10 or V1 completion claim. This turn is limited to authentication verification and ledger recording; no repository access or remote mutation is authorized by this check.

## Gate 7 acceptance — 2026-09-05

- PASS real: practical Files tree/selection/Git status; persisted Markdown/checklists; structured Diagram; explicit immutable Handoff inclusion for each surface; project-scoped Core ownership maintained.
- Versioned migration `0001_gate_7_context_surfaces` and composed SQLite restart tests preserve selections, Notes, Diagrams and original Handoff bytes after source changes.
- Final full suite: `pnpm test`, exit 0, 32 files / 87 tests passed, 3 live files/tests skipped. Full typecheck/lint/build passed; the final renderer load guard was separately revalidated with desktop typecheck, repository lint and desktop build, all exit 0.
- `node apps/desktop/scripts/capture-gate7.mjs` passed twice consecutively after visible-state synchronization: 3 local Handoffs, 0 external dispatches, restart persistence, draft/checklist protection, and no page errors. Each run used a newly generated synthetic workspace, local SQLite file and isolated Electron profile.
- Final production smoke exited 0 and emitted `NODUS_DESKTOP_READY`, title `Nodus`, visible true, destroyed false.
- Native screenshots reviewed: `docs/evidence/gate7-note-dark.png`, `gate7-files-dark.png`, `gate7-diagram-dark.png`, `gate7-diagram-light.png`; machine-readable result: `gate7-ui-roundtrip.json`.
- Independent read-only review found three P2 issues (unavailable selections, nested Git paths, late Note responses); each was corrected with regression tests and reviewer confirmation. Initial failing tests/visual attempts were not counted as PASS.
- Visual work applied the frozen neutral themes to all new inspectors, inputs and SVG controls; final Gate 10 polish remains explicitly pending.

## Gate 8 acceptance — 2026-09-05

- PASS real: project-associated isolated Chromium sessions, exact-origin grants, rendering/navigation/reload, explicit bounded read with provenance, durable observations, Activity events and restart STOPPED semantics.
- Migration `0002_gate_8_browser_runtime`; Core remains renderer-independent. Six trusted-sender IPC commands and narrow GraphQL operations expose no Electron objects or arbitrary page scripts. Web text never becomes an automatic shell instruction.
- Fresh `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: exit 0. Full suite 38 files / 98 tests passed, 3 live tests skipped. Production smoke emitted `NODUS_DESKTOP_READY`, visible true / destroyed false, exit 0.
- Native acceptance `node apps/desktop/scripts/capture-gate8.mjs`, exit 0: only two test-owned loopback servers; separate synthetic cookie jars; no guest Node/preload authority; denied cross-origin requests/navigation/redirect, download, popup and notifications/geolocation; two observations persisted after restart, zero page errors. No authenticated provider or private browser content accessed.
- The first native attempt timed out waiting for a deliberately canceled navigation; changed only test synchronization to `noWaitAfter` plus explicit denial oracles. A separate regression reproduced a late callback touching a disposed database; active-session guards and retired-partition cancel-all cleanup fixed it (red then green).
- Evidence reviewed in Pure Dark and Pure Light: `docs/evidence/gate8-browser-dark.png`, `gate8-browser-light.png`, `gate8-local-page.png`, `gate8-ui-roundtrip.json`. Synthetic fixture retained at `C:\Users\gabriel\AppData\Local\Temp\nodus-gate8-ui-87QsYd`.
- Auxiliary security review ended at an account usage limit; no final reviewer approval is claimed. Local inspection and behavioral automated/native security checks completed. No critical finding remains known.
- Gate 10 retains final contrast/accessibility, density and whole-product polish. Gate 9 baseline renderer bundle: 492.18 kB / 151.76 kB gzip; investigate measured bundle growth before optimization.

## Gate 9 acceptance — 2026-09-05

- PASS real: global Usage shows managed sessions, PID/state/runtime, Windows RAM, normalized CPU deltas and sampled peaks. Core owns the read-only aggregation; one trusted IPC capability accepts no arbitrary PID. Polling is coalesced/throttled and only driven while the view is open.
- Context counts use persisted metadata, not reloaded file/page content. Prepared and sentAt-backed transferred Handoffs are separate. UTF-16 characters, UTF-8 bytes, items/files and estimatedTokens are explicit; estimates are not provider billing. Omitted/reused estimates remain unavailable without a baseline.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`: exit 0; 42 files / 106 tests passed, 3 live files/tests skipped. Real Windows test measured only its own worker PID. No migration required for this read-only projection.
- Native `capture-gate9.mjs` passed twice (before and after final changes). Final fixture `C:\Users\gabriel\AppData\Local\Temp\nodus-gate9-ui-UAQOfo`: Browser renderer PID 37860, RAM/peak 101240832 bytes, measured CPU 0%, first CPU unavailable, prepared Handoffs 1, transferred 0, page errors 0. Values are sample evidence, not current process state.
- Final production smoke: `NODUS_DESKTOP_READY`, visible true, destroyed false, exit 0. Gate 8 native security regression also passed again with all origin/permission/download/popup/restart oracles.
- Native evidence in both frozen themes: `docs/evidence/gate9-usage-dark.png`, `gate9-usage-light.png`, `gate9-ui-roundtrip.json`; inspected rendered layouts. Frontend design skill guided the neutral engineering table, explicit unavailable values and persistent Canvas-first navigation; final whole-product polish remains pending.
- Measured optimization: before dependency-free Browser policy import, renderer was 497.89 kB / 153.35 kB gzip. After: 409.29 kB / 128.42 kB gzip (88.60 kB raw / 24.93 kB gzip reduction). No runtime security policy changed; native Browser regression passed.
- Red/green regressions corrected false process-suspension labeling and historical Browser runtime including restart downtime. An initial UI test correctly caught disabled Usage; a later fixture mismatch was corrected to supply Note expectedVersion, without weakening input validation.

## Gate 10 entry / explicit STOP — 2026-09-05

- Entered automatically after Gate 9 PASS. Local read-only preflight: working checkout `C:\Dev\Nodus`, branch `main`, no remote names, no HEAD commit. `git rev-parse --verify HEAD` reports `Needed a single revision`; this is an unborn repository, not data loss.
- Official `gh` is installed at `C:\Program Files\GitHub CLI\gh.exe`, version 2.97.0. Only `gh --version` and `gh auth status --help` were run. No authentication files, tokens, account history, private repositories or network-authenticated GitHub content were read.
- CLI help confirms that `gh auth status` actively tests account authentication. The existing external live authorization covers only the earlier `NODUS_GATE5_BRIDGE_OK` Codex test, not a new GitHub account check.
- STOP under MASTER_SPEC 61.1: new explicit external-service authorization is required before GitHub live validation. Proposed minimum check: `gh auth status --active --hostname github.com`, without `--show-token`. This must not create a repository, alter remote configuration, commit, push, create a PR, list private repository contents or publish a build.
- Authentication status is UNKNOWN, not declared missing or failed. No new credentials are requested in chat. Gate 10 is not PASS; packaging, final V1 UI integration and whole-product visual/accessibility polish remain unfinished.

## Authorized GitHub authentication check — 2026-09-05

- User explicitly authorized only a read-only official CLI authentication check and recording its result. No private code/repository access, publication or remote mutation was authorized.
- Executed `gh auth status --active --hostname github.com --json hosts` with a CLI-side `--jq` projection retaining only host, active and state. Did not use `--show-token`; no token or account identity was displayed or stored in this ledger.
- Result: `[{"accounts":[{"active":true,"state":"success"}],"host":"github.com"}]`. Authentication of the active github.com account is VALID. Command exit code 0; validity is established by the explicit `state: success`, not exit code alone (JSON mode can exit 0 for authentication problems).
- No repositories or private code were accessed. No repository creation, commit, push, PR, publication, account/configuration change or other remote mutation was performed.
- This resolves only the authentication-status check described in the historical STOP entry above. It does not establish GitHub product integration or Gate 10 PASS. Work this turn ends after recording the authorized result, as requested.
