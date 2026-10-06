# RC USABILITY ISSUES

Baseline: `9aa6447dc31be62916eb629eb8fd7e43030e1ca4`. Living RC consolidation registry. EV14 protocol frozen; EV16 not started.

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
- **ROOT_CAUSE**: Buffer.toString called independently on arbitrary stdout/stderr chunks, losing split multibyte sequences
- **FIX_SCOPE**: Per-stream StringDecoder, flush on end, dispose listeners; preserve raw malformed input
- **TESTS**: 40 focused tests PASS (Inspector selection/pruning, editor state, Codex lifecycle, byte-fragmented UTF-8)
- **UI_VALIDATION**: Pending live executor output in mini dogfood
- **REGRESSION_RESULT**: No new failures in focused tests; renderer lint 113 files zero diagnostics; isolated 7-package/Electron/renderer typecheck + native build PASS
- **STATUS**: PARTIAL
- **COMMIT**: PENDING

## UC-004 — TIMEOUT aparece como falha genérica

- **SURFACE**: Run
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUTH
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Deadline cause lost behind generic FAILED presentation
- **FIX_SCOPE**: Truthful presentation and preserved failure metadata; no persisted status schema change
- **TESTS**: 33 focused tests PASS
- **UI_VALIDATION**: Deadline marker and legacy exact-cause classification PASS deterministically; headed historical timeout still pending
- **REGRESSION_RESULT**: Upstream timeout text remains generic FAILED; no heuristic misclassification
- **STATUS**: PARTIAL
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING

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
- **UI_VALIDATION**: Native configured/unknown values visible in preview and Run; actual Codex model confirmation pending; shell should display not applicable
- **REGRESSION_RESULT**: Upstream timeout text remains generic FAILED; no heuristic misclassification
- **STATUS**: PARTIAL
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING

## UC-012 — Files precisa hierarquia Explore / Open / Refresh

- **SURFACE**: Files
- **SEVERITY**: P3
- **CLASSIFICATION**: HIERARCHY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: PENDING

## UC-013 — Nós novos sobrepõem geometria existente

- **SURFACE**: Canvas
- **SEVERITY**: P3
- **CLASSIFICATION**: GEOMETRY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: PENDING

## UC-014 — Rótulos longos saem do Diagram

- **SURFACE**: Diagram
- **SEVERITY**: P3
- **CLASSIFICATION**: READABILITY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: PENDING

## UC-015 — Cinco terminais exigem stress real

- **SURFACE**: Terminal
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
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING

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
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING

## UC-019 — Library exige estabilidade antes de expansão

- **SURFACE**: Library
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
- **COMMIT**: PENDING

## UC-020 — Builder disputa ideia com detalhes técnicos

- **SURFACE**: Builder
- **SEVERITY**: P3
- **CLASSIFICATION**: HIERARCHY
- **REPRODUCTION**: Baseline dogfood friction; reproduce in current headed UI before fix
- **EXPECTED**: Identity, state and next action stay explicit and accurate
- **ACTUAL**: See reproduction evidence
- **ROOT_CAUSE**: Under investigation
- **FIX_SCOPE**: Existing product services and layout only
- **TESTS**: PENDING
- **UI_VALIDATION**: PENDING
- **REGRESSION_RESULT**: PENDING
- **STATUS**: OPEN
- **COMMIT**: PENDING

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
- **COMMIT**: PENDING
