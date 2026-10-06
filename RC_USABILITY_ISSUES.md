# RC USABILITY ISSUES

Living registry; observed native evidence and focused checks.

## UC-001 — Inspector conserva painéis sob identidade de outro nó

- **SURFACE**: Inspector
- **SEVERITY**: P0
- **CLASSIFICATION**: CORRECTNESS
- **REPRODUCTION**: Files → Define requirements without closing Inspector: note header, one note editor, 12 file-tree lists and two Handoff panels
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: Previous Files controls remain visible under Note title
- **ROOT_CAUSE**: Duplicate sibling keys for ContextInspector/BrowserInspector and NodeConnections in React reconciliation
- **FIX_SCOPE**: Distinct sibling keys, owner-bound Inspector body and Focus identity, cancel late viewport focus, current selection before remembered node
- **TESTS**: 40 focused tests PASS (Inspector selection/pruning, editor state, Codex lifecycle, byte-fragmented UTF-8)
- **UI_VALIDATION**: PASS: eight node switches on packaged Electron, Files→Note stale content removed; Files Focus return and Quick Look
- **REGRESSION_RESULT**: No new failures in focused tests; renderer lint 113 files zero diagnostics; isolated 7-package/Electron/renderer typecheck + native build PASS
- **STATUS**: CLOSED
- **COMMIT**: fbd8ed4

## UC-002 — Inspetor reabre nó lembrado antes da seleção atual

- **SURFACE**: Canvas / Inspector
- **SEVERITY**: P0
- **CLASSIFICATION**: CORRECTNESS
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Toggle preferred lastInspectorId over explicit current selectedIds
- **FIX_SCOPE**: Distinct sibling keys, owner-bound Inspector body and Focus identity, cancel late viewport focus, current selection before remembered node
- **TESTS**: 40 focused tests PASS (Inspector selection/pruning, editor state, Codex lifecycle, byte-fragmented UTF-8)
- **UI_VALIDATION**: PASS: eight node switches on packaged Electron, Files→Note stale content removed; Files Focus return and Quick Look
- **REGRESSION_RESULT**: No new failures in focused tests; renderer lint 113 files zero diagnostics; isolated 7-package/Electron/renderer typecheck + native build PASS
- **STATUS**: CLOSED
- **COMMIT**: fbd8ed4

## UC-003 — Caracteres UTF-8 são divididos no transporte Codex

- **SURFACE**: Run / logs
- **SEVERITY**: P0
- **CLASSIFICATION**: ENCODING
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: See linked cluster evidence
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Real Codex output preserved Portuguese agent text and source selection; five native PTYs preserved ação revisão conexão — → ✓ without replacement characters
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: pending

## UC-004 — TIMEOUT aparece como falha genérica

- **SURFACE**: Run
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUTH
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: See linked cluster evidence
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Historical genuine ten-minute timeout presented as TIMEOUT with 16 retained changed files; raw cause preserved in Result
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: 96d522d

## UC-005 — Handoff pronto não indica despacho

- **SURFACE**: Conversation / Handoff
- **SEVERITY**: P1
- **CLASSIFICATION**: DISCOVERABILITY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Local receipt had no explicit route to executor review; competing primary capture action
- **FIX_SCOPE**: Reuse immutable handoffExecutionEntry and existing executor review; make review primary, capture secondary; no auto-dispatch
- **TESTS**: Execution entry, Conversation loop and bridge, locale parity tests PASS
- **UI_VALIDATION**: PASS: Conversation → local proposal → executor review → compiled one-item preview; exact instruction, unselected Sources excluded, technical content collapsed; cancel leaves no Run. Local capture receipt opens the same explicit review.
- **REGRESSION_RESULT**: No Run started during capture/preview/cancellation; existing source compilation preserved
- **STATUS**: CLOSED
- **COMMIT**: 81853d1

## UC-006 — Enviar descreve captura local

- **SURFACE**: Handoff preview
- **SEVERITY**: P1
- **CLASSIFICATION**: TRUTH
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Local capture confirmation was labeled Send although it creates READY local data
- **FIX_SCOPE**: Reuse immutable handoffExecutionEntry and existing executor review; make review primary, capture secondary; no auto-dispatch
- **TESTS**: Execution entry, Conversation loop and bridge, locale parity tests PASS
- **UI_VALIDATION**: PASS: Conversation → local proposal → executor review → compiled one-item preview; exact instruction, unselected Sources excluded, technical content collapsed; cancel leaves no Run. Local capture receipt opens the same explicit review.
- **REGRESSION_RESULT**: No Run started during capture/preview/cancellation; existing source compilation preserved
- **STATUS**: CLOSED
- **COMMIT**: 81853d1

## UC-007 — Diagnóstico exige procurar sessão em Ambiente

- **SURFACE**: Run
- **SEVERITY**: P2
- **CLASSIFICATION**: RECOVERY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Run log action navigated to Environment rather than reading its owned session log
- **FIX_SCOPE**: Existing UI and scoped services only; no authorization or process semantics changed
- **TESTS**: 33 focused Run/deadline/bridge/IPC/locale tests PASS; 116-file product lint, typecheck and native package PASS
- **UI_VALIDATION**: Native C PASS: controlled shell exit 7 → failed Run → direct bounded log → add Result locally → same Conversation. Focus Permission Center opened; async executor detection showed loading then actual available choices.
- **REGRESSION_RESULT**: Existing workspace/Path and stopped PTY recovered after normal restart; no policy/global settings change; no external model call
- **STATUS**: CLOSED
- **COMMIT**: 96d522d

## UC-008 — Resultado de falha não continua na Conversation

- **SURFACE**: Result
- **SEVERITY**: P2
- **CLASSIFICATION**: CONTINUITY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Result navigation was gated on COMPLETED instead of observable terminal result
- **FIX_SCOPE**: Existing UI and scoped services only; no authorization or process semantics changed
- **TESTS**: 33 focused Run/deadline/bridge/IPC/locale tests PASS; 116-file product lint, typecheck and native package PASS
- **UI_VALIDATION**: Native C PASS: controlled shell exit 7 → failed Run → direct bounded log → add Result locally → same Conversation. Focus Permission Center opened; async executor detection showed loading then actual available choices.
- **REGRESSION_RESULT**: Existing workspace/Path and stopped PTY recovered after normal restart; no policy/global settings change; no external model call
- **STATUS**: CLOSED
- **COMMIT**: 96d522d

## UC-009 — Modelo e esforço ficam em padrão sem distinção de origem

- **SURFACE**: Run / preview
- **SEVERITY**: P2
- **CLASSIFICATION**: TRUTH
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Adapter does not report effective CLI reasoning; default obscured that limitation
- **FIX_SCOPE**: Truthful presentation and preserved failure metadata; no persisted status schema change
- **TESTS**: 33 focused tests PASS
- **UI_VALIDATION**: Actual native preview/Run and official CLI metadata Terra/medium PASS; legacy values honestly unreported; shell not-applicable polish pending
- **REGRESSION_RESULT**: Upstream timeout text remains generic FAILED; no heuristic misclassification
- **STATUS**: PARTIAL
- **COMMIT**: pending

## UC-010 — Resultados e criação precisam próximo passo explícito

- **SURFACE**: Run / Builder
- **SEVERITY**: P2
- **CLASSIFICATION**: GUIDANCE
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: No explicit next step on failed Run
- **FIX_SCOPE**: Truthful presentation and preserved failure metadata; no persisted status schema change
- **TESTS**: 33 focused tests PASS
- **UI_VALIDATION**: Native failed Run next-step guidance PASS; Builder/success guidance still under review
- **REGRESSION_RESULT**: Upstream timeout text remains generic FAILED; no heuristic misclassification
- **STATUS**: PARTIAL
- **COMMIT**: pending

## UC-011 — Central de permissões inacessível em Focus

- **SURFACE**: Focus
- **SEVERITY**: P2
- **CLASSIFICATION**: ACCESSIBILITY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Focus owned navigation hid the only Permission Center entry
- **FIX_SCOPE**: Existing UI and scoped services only; no authorization or process semantics changed
- **TESTS**: 33 focused Run/deadline/bridge/IPC/locale tests PASS; 116-file product lint, typecheck and native package PASS
- **UI_VALIDATION**: Native C PASS: controlled shell exit 7 → failed Run → direct bounded log → add Result locally → same Conversation. Focus Permission Center opened; async executor detection showed loading then actual available choices.
- **REGRESSION_RESULT**: Existing workspace/Path and stopped PTY recovered after normal restart; no policy/global settings change; no external model call
- **STATUS**: CLOSED
- **COMMIT**: 96d522d

## UC-012 — Files precisa hierarquia Explore / Open / Refresh

- **SURFACE**: Files
- **SEVERITY**: P3
- **CLASSIFICATION**: HIERARCHY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Equal command hierarchy and unguarded async folder refresh
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Native Files Focus primary Explore / secondary Open / ghost Refresh; loading state observed, scoped folder fetch guard
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: pending

## UC-013 — Nós novos sobrepõem geometria existente

- **SURFACE**: Canvas
- **SEVERITY**: P3
- **CLASSIFICATION**: GEOMETRY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: New nodes always used viewport center without checking occupancy
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Two baseline additions identical position; five sequential additions after fix occupied non-overlapping free slots; existing geometry untouched
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: pending

## UC-014 — Rótulos longos saem do Diagram

- **SURFACE**: Diagram
- **SEVERITY**: P3
- **CLASSIFICATION**: READABILITY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Single SVG text baseline exceeded fixed diagram shape width
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Three overflowing labels now wrap within 148×76 inset of same 168×88 boxes; full label retained in accessible name/title
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: pending

## UC-015 — Cinco terminais exigem stress real

- **SURFACE**: Terminal
- **SEVERITY**: P3
- **CLASSIFICATION**: QUALIFICATION
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Default runtime capacity was three, below required five
- **FIX_SCOPE**: Bounded default five; sixth rejected; same ownership/permissions/process lifecycle
- **TESTS**: 72 focused tests PASS; 119 linted files; isolated typecheck/build/native package PASS
- **UI_VALIDATION**: Five owned PTYs stopped on normal close, all five native nodes recovered stopped; no auto-start. OS PIDs absent. FIVE_TERMINALS_AFTER_RESTART.json
- **REGRESSION_RESULT**: PASS: cross-project and denied-permission stop rejected before CLI side effects; timeout/natural failure still FAILED; interrupted exit 0 never COMPLETED
- **STATUS**: CLOSED
- **COMMIT**: Cluster F

## UC-016 — PT-BR mantém controles e estados em inglês

- **SURFACE**: Product UI
- **SEVERITY**: P3
- **CLASSIFICATION**: LOCALIZATION
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: pending

## UC-017 — Glifos e caracteres exigem revisão em temas/idiomas

- **SURFACE**: Fonts / text
- **SEVERITY**: P3
- **CLASSIFICATION**: QUALIFICATION
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: Five native PTYs and Diagram accents/arrows verified visually; no corrupted EN/PT catalog strings; theme/locale matrix pending
- **REGRESSION_RESULT**: PENDING
- **STATUS**: PARTIAL
- **COMMIT**: pending

## UC-018 — Browser precisa continuidade/lifecycle e largura real

- **SURFACE**: Browser
- **SEVERITY**: P3
- **CLASSIFICATION**: QUALIFICATION
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: pending

## UC-019 — Library exige estabilidade antes de expansão

- **SURFACE**: Library
- **SEVERITY**: P3
- **CLASSIFICATION**: QUALIFICATION
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: See linked cluster evidence
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: 15 existing catalog entries; security search returns 1, Research filter 3; immutable preview and explicit four-node Path apply without remote/execution
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: pending

## UC-020 — Builder disputa ideia com detalhes técnicos

- **SURFACE**: Builder
- **SEVERITY**: P3
- **CLASSIFICATION**: HIERARCHY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: See linked cluster evidence
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Native Builder guided preview compact; structured proposal collapsed; explicit preview/apply. Product English labels addressed separately in UC-016
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: pending

## UC-021 — Executor aparece indisponível durante carregamento inicial

- **SURFACE**: Execute with…
- **SEVERITY**: P1
- **CLASSIFICATION**: FEEDBACK
- **REPRODUCTION**: Open executor review: first snapshot shows Codex unavailable; after catalog resolves it is available
- **EXPECTED**: Show loading while availability is unknown
- **ACTUAL**: Unknown async state is presented as unavailable
- **ROOT_CAUSE**: Empty initial async catalog was rendered as final UNAVAILABLE
- **FIX_SCOPE**: Existing UI and scoped services only; no authorization or process semantics changed
- **TESTS**: 33 focused Run/deadline/bridge/IPC/locale tests PASS; 116-file product lint, typecheck and native package PASS
- **UI_VALIDATION**: Native C PASS: controlled shell exit 7 → failed Run → direct bounded log → add Result locally → same Conversation. Focus Permission Center opened; async executor detection showed loading then actual available choices.
- **REGRESSION_RESULT**: Existing workspace/Path and stopped PTY recovered after normal restart; no policy/global settings change; no external model call
- **STATUS**: CLOSED
- **COMMIT**: 96d522d

## UC-022 — Reveal de Result atravessa troca de projeto

- **SURFACE**: Run / navigation
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Return mini shell Result then open historical BikeStore timeout notification
- **EXPECTED**: Requested cost, stop and project ownership remain explicit
- **ACTUAL**: Run restored but stale mini reveal triggers target unavailable warning
- **ROOT_CAUSE**: App revealNode has no project ownership tag
- **FIX_SCOPE**: Tag existing reveal requests with source project; ignore across project switches
- **TESTS**: 72 focused tests PASS; 119 linted files; isolated typecheck/build/native package PASS
- **UI_VALIDATION**: Native mini Result return then historic BikeStore Run opened with no stale-node warning. HEADED_CROSS_PROJECT_REVEAL.json
- **REGRESSION_RESULT**: PASS: cross-project and denied-permission stop rejected before CLI side effects; timeout/natural failure still FAILED; interrupted exit 0 never COMPLETED
- **STATUS**: CLOSED
- **COMMIT**: Cluster F

## UC-023 — Configuração de modelo não chega explicitamente ao Run

- **SURFACE**: Run / navigation
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Mini local config Terra/medium, Deep Work preview CLI unreported, verify actual official turn_context
- **EXPECTED**: Requested cost, stop and project ownership remain explicit
- **ACTUAL**: Actual gpt-6.1-sol/high; Run stopped by normal close after failed UI stop
- **ROOT_CAUSE**: Local untrusted project config did not override CLI managed default; Run modal only selects profiles, existing profile editor inaccessible there
- **FIX_SCOPE**: Reuse project profile editor; pass supported explicit model/effort settings, no global account change
- **TESTS**: 72 focused tests PASS; 119 linted files; isolated typecheck/build/native package PASS
- **UI_VALIDATION**: Project-only profile edit Terra/medium, new exact preview, one-time authorization. Actual official CLI turn_context confirms gpt-5.6-terra / medium. MINI_CONTINUATION_MODEL_VERIFIED.json
- **REGRESSION_RESULT**: PASS: cross-project and denied-permission stop rejected before CLI side effects; timeout/natural failure still FAILED; interrupted exit 0 never COMPLETED
- **STATUS**: CLOSED
- **COMMIT**: Cluster F

## UC-024 — Parar Codex procura PTY inexistente

- **SURFACE**: Run / navigation
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Click Parar on actual Codex Run 0f0d70a5
- **EXPECTED**: Requested cost, stop and project ownership remain explicit
- **ACTUAL**: TerminalSessionNotFoundError; required normal application cleanup
- **ROOT_CAUSE**: Environment stop routes all logical sessions to ProcessManager instead of their owned CLI Run
- **FIX_SCOPE**: Route existing authorized stop to owner adapter/Run service; preserve permissions and interrupted result
- **TESTS**: 72 focused tests PASS; 119 linted files; isolated typecheck/build/native package PASS
- **UI_VALIDATION**: Actual Codex Run b327aa8f stopped through public Parar and persisted INTERRUPTED; log and existing four files retained. HEADED_OWNED_STOP.json
- **REGRESSION_RESULT**: PASS: cross-project and denied-permission stop rejected before CLI side effects; timeout/natural failure still FAILED; interrupted exit 0 never COMPLETED
- **STATUS**: CLOSED
- **COMMIT**: Cluster F
