# RC USABILITY ISSUES

Living registry; observed native evidence and focused checks.

## UC-001 — Inspector conserva painéis sob identidade de outro nó

- **SURFACE**: Inspector
- **SEVERITY**: P0
- **CLASSIFICATION**: BUG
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
- **CLASSIFICATION**: BUG
- **REPRODUCTION**: Select a different node while Inspector is closed, then reopen Inspector.
- **EXPECTED**: The newly selected node must own Inspector content.
- **ACTUAL**: Remembered lastInspectorId took precedence over the current selection.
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
- **CLASSIFICATION**: BUG
- **REPRODUCTION**: Fragment multibyte UTF-8 from Codex stdout/stderr; compare accented text and five native PTY outputs.
- **EXPECTED**: Accents, arrows and checkmarks must survive chunk boundaries.
- **ACTUAL**: Individual Buffer.toString calls decode incomplete UTF-8 sequences.
- **ROOT_CAUSE**: Per-chunk decoding loses incomplete UTF-8; use independent incremental decoders for stdout/stderr.
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Real Codex output preserved Portuguese agent text and source selection; five native PTYs preserved ação revisão conexão — → ✓ without replacement characters
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: fbd8ed4

## UC-004 — TIMEOUT aparece como falha genérica

- **SURFACE**: Run
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Open genuine historical ten-minute Run a898114e in Notifications; compare persisted deadline metadata.
- **EXPECTED**: Display TIMEOUT while preserving FAILED storage and exact raw timeout cause.
- **ACTUAL**: Presentation used only generic FAILED and did not distinguish a locally enforced deadline.
- **ROOT_CAUSE**: Deadline cause was not represented in Run metadata/presentation.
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
- **REPRODUCTION**: Capture an explicit Conversation excerpt and inspect the local Handoff receipt.
- **EXPECTED**: A visible action should lead to executor review without dispatching automatically.
- **ACTUAL**: Capture finished without an obvious executor-review continuation.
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
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Review a local Handoff capture whose confirmation action says Send.
- **EXPECTED**: Label local capture separately from authorize/execute.
- **ACTUAL**: The action creates a local READY Handoff, despite its Send label.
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
- **CLASSIFICATION**: DISCOVERABILITY
- **REPRODUCTION**: Run controlled Shell exit 7, then click the Run log action.
- **EXPECTED**: The same Run should expose its owned diagnostic log directly.
- **ACTUAL**: User is sent to Environment and must discover the correct session.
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
- **CLASSIFICATION**: FRICTION
- **REPRODUCTION**: After controlled exit 7, inspect failed Result actions and try returning it to Conversation.
- **EXPECTED**: FAILED and INTERRUPTED Results should support explicit local continuation.
- **ACTUAL**: Return action was gated on COMPLETED.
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
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Compare Codex preview/Run configured values, actual CLI turn_context, and a Shell preview.
- **EXPECTED**: Configured values must be explicit; unreported effective values stay unknown; Shell values are not applicable.
- **ACTUAL**: Provider default was ambiguous and implied an LLM model even for local Shell.
- **ROOT_CAUSE**: Ambiguous provider defaults and Shell reuse of LLM labels; explicit project profile and supported CLI effort override now applied.
- **FIX_SCOPE**: Known configured values shown; unknown legacy CLI values explicitly unreported; local Shell not applicable; no global model mutation.
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: SHELL_MODEL_PREVIEW.txt; HEADED_GIT_UNOBSERVED_RUN.txt; MINI_CONTINUATION_MODEL_VERIFIED.json confirms actual gpt-5.6-terra/medium.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 82c77bac9c45746e428890118864e1336d144114

## UC-010 — Resultados e criação precisam próximo passo explícito

- **SURFACE**: Run / Builder
- **SEVERITY**: P2
- **CLASSIFICATION**: DISCOVERABILITY
- **REPRODUCTION**: Apply Builder while an older Path is selected; inspect successful and failed Run next steps.
- **EXPECTED**: Select the newly created Path and offer review/validate/continue guidance.
- **ACTUAL**: Older Path selection survives Apply; no creation guidance and failed Result next step unclear.
- **ROOT_CAUSE**: Builder persisted only generic Canvas event and PathControls preserved old selection; missing next-step status.
- **FIX_SCOPE**: Project-bound createdPathId event, select new Path and dismissible guidance; existing Result diagnostics/Conversation actions.
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: BUILDER_NEXT_GUIDANCE.json: old Path c8f95ab6 -> new eb95a976; explicit review guidance, focus and cancellation; controlled Result -> same Conversation.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 82c77bac9c45746e428890118864e1336d144114

## UC-011 — Central de permissões inacessível em Focus

- **SURFACE**: Focus
- **SEVERITY**: P2
- **CLASSIFICATION**: DISCOVERABILITY
- **REPRODUCTION**: Enter Conversation or Diagram Focus, then try to open project permissions.
- **EXPECTED**: Permission Center remains reachable without leaving Focus.
- **ACTUAL**: Global sidebar is hidden and Focus has no permission entry.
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
- **CLASSIFICATION**: VISUAL
- **REPRODUCTION**: Open Files empty state and compare Explore, Open and Refresh actions.
- **EXPECTED**: Explore primary, Open secondary, Refresh tertiary; current folder load stays scoped.
- **ACTUAL**: Actions have equal weight and asynchronous folder response can be stale.
- **ROOT_CAUSE**: Equal command hierarchy and unguarded async folder refresh
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Native Files Focus primary Explore / secondary Open / ghost Refresh; loading state observed, scoped folder fetch guard
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: 0ff4f8c

## UC-013 — Nós novos sobrepõem geometria existente

- **SURFACE**: Canvas
- **SEVERITY**: P3
- **CLASSIFICATION**: VISUAL
- **REPRODUCTION**: Add two nodes at the same viewport center; compare existing and proposed positions.
- **EXPECTED**: Place new nodes in free positions without relocating existing nodes.
- **ACTUAL**: Both additions occupy the same center position.
- **ROOT_CAUSE**: New nodes always used viewport center without checking occupancy
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Two baseline additions identical position; five sequential additions after fix occupied non-overlapping free slots; existing geometry untouched
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: 0ff4f8c

## UC-014 — Rótulos longos saem do Diagram

- **SURFACE**: Diagram
- **SEVERITY**: P3
- **CLASSIFICATION**: VISUAL
- **REPRODUCTION**: Open Diagram with three long accented labels and compare text bounds against shapes.
- **EXPECTED**: Wrap labels inside existing shapes and retain full accessible text.
- **ACTUAL**: Single-line SVG labels exceed the fixed box width.
- **ROOT_CAUSE**: Single SVG text baseline exceeded fixed diagram shape width
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Three overflowing labels now wrap within 148×76 inset of same 168×88 boxes; full label retained in accessible name/title
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: 0ff4f8c

## UC-015 — Cinco terminais exigem stress real

- **SURFACE**: Terminal
- **SEVERITY**: P3
- **CLASSIFICATION**: FEEDBACK
- **REPRODUCTION**: Start five PTYs, emit independently numbered Unicode output, stop/reuse, close and restart normally.
- **EXPECTED**: Five independent sessions; sixth denied; no cross-output or orphan processes; recovery stopped.
- **ACTUAL**: Default limit is three; required stress scenario cannot start all five.
- **ROOT_CAUSE**: Default runtime capacity was three, below required five
- **FIX_SCOPE**: Bounded default five; sixth rejected; same ownership/permissions/process lifecycle
- **TESTS**: 72 focused tests PASS; 119 linted files; isolated typecheck/build/native package PASS
- **UI_VALIDATION**: Five owned PTYs stopped on normal close, all five native nodes recovered stopped; no auto-start. OS PIDs absent. FIVE_TERMINALS_AFTER_RESTART.json
- **REGRESSION_RESULT**: PASS: cross-project and denied-permission stop rejected before CLI side effects; timeout/natural failure still FAILED; interrupted exit 0 never COMPLETED
- **STATUS**: CLOSED
- **COMMIT**: a06a4b8

## UC-016 — PT-BR mantém controles e estados em inglês

- **SURFACE**: Product UI
- **SEVERITY**: P3
- **CLASSIFICATION**: LOCALIZATION
- **REPRODUCTION**: Use PT-BR Builder, Library, notifications, Browser, Diagram options, Run and Quick Look.
- **EXPECTED**: Known product controls use selected locale; user content and technical identifiers remain intact.
- **ACTUAL**: Built-in labels bypass catalogs; STOPPED and Quick Look messages remain English.
- **ROOT_CAUSE**: Known product labels bypassed catalog, missing status keys and Quick Look product strings.
- **FIX_SCOPE**: Catalog/localized product labels only; existing data, commands, paths, provider IDs and historical captures unchanged.
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: THEME_LOCALE_MATRIX.json six native combinations; HEADED_FINAL_LOCALIZATION.json Quick Look EN/PT-BR, stopped Browser translated.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 82c77bac9c45746e428890118864e1336d144114

## UC-017 — Glifos e caracteres exigem revisão em temas/idiomas

- **SURFACE**: Fonts / text
- **SEVERITY**: P3
- **CLASSIFICATION**: FEEDBACK
- **REPRODUCTION**: Inspect accented UI, arrows/checkmarks, Codex stream and PTYs in Pure Light, Graphite, True Black and EN/PT-BR.
- **EXPECTED**: No replacement glyphs in qualified product strings/output; fonts retain suitable fallback.
- **ACTUAL**: User-reported squares/question marks require distinguishing byte decoding from missing font glyphs.
- **ROOT_CAUSE**: Confirmed chunk-decoding failure and localized console diagnostic encoding; font fallbacks checked separately.
- **FIX_SCOPE**: UC-003 incremental UTF-8, UC-025 absent CLI diagnostic, existing UI/code font fallback; no unsupported glyph completeness claim.
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: Six theme/locale screenshots inspected; five Unicode PTYs; actual accented CLI output; final UI contains no U+FFFD.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 82c77bac9c45746e428890118864e1336d144114

## UC-018 — Browser precisa continuidade/lifecycle e largura real

- **SURFACE**: Browser
- **SEVERITY**: P3
- **CLASSIFICATION**: FEEDBACK
- **REPRODUCTION**: Restart stopped Browser at http://127.0.0.1:4317/ and inspect its URL field; open, reload, observe, capture Source, stop; test native minimum.
- **EXPECTED**: Recover actual URL without auto-open; preserve explicit origin consent and Source provenance; usable supported native width.
- **ACTUAL**: Browser input resets to localhost:3000 although persisted session URL differs.
- **ROOT_CAUSE**: Input initialized to localhost:3000 and never hydrated from recovered actual session; dirty typing needed protection.
- **FIX_SCOPE**: Hydrate per session once, preserve actively edited URL; existing browser lifecycle/origin boundaries untouched.
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: BROWSER_URL_BASELINE/FIXED.json; BROWSER_SOURCE_PROJECT_VERIFIED.txt; NATIVE_NARROW_BROWSER.json native 962x760; final restart retained URL/observation, stopped without auto-open.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 82c77bac9c45746e428890118864e1336d144114

## UC-019 — Library exige estabilidade antes de expansão

- **SURFACE**: Library
- **SEVERITY**: P3
- **CLASSIFICATION**: FEEDBACK
- **REPRODUCTION**: Search existing Library for security; filter Research; preview then instantiate one existing four-node blueprint.
- **EXPECTED**: Stable search/filter/preview/Apply with immutable source version, no external execution.
- **ACTUAL**: Foundation qualification requested; existing catalog flow proved stable, no freeze reproduced.
- **ROOT_CAUSE**: No new Library foundation failure reproduced; stability qualification rather than content expansion.
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: 15 existing catalog entries; security search returns 1, Research filter 3; immutable preview and explicit four-node Path apply without remote/execution
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: 0ff4f8c (qualified existing flow)

## UC-020 — Builder disputa ideia com detalhes técnicos

- **SURFACE**: Builder
- **SEVERITY**: P3
- **CLASSIFICATION**: VISUAL
- **REPRODUCTION**: Use guided Start Builder idea, blueprint and structured proposal controls, then inspect draft preview and Apply.
- **EXPECTED**: Idea and local preview remain primary; advanced structured proposal stays secondary.
- **ACTUAL**: Existing density polish was present; built-in English labels and missing post-Apply direction required separate fixes.
- **ROOT_CAUSE**: Existing guided Builder density is sufficient; labels/creation guidance are closed separately in UC-016/010.
- **FIX_SCOPE**: Minimal existing UI/runtime changes; no redesign, no new Library content
- **TESTS**: 61 focused tests PASS (cluster D2); native typecheck/build/package PASS
- **UI_VALIDATION**: Native Builder guided preview compact; structured proposal collapsed; explicit preview/apply. Product English labels addressed separately in UC-016
- **REGRESSION_RESULT**: Existing topology, geometry, explicit authorization and provider separation preserved
- **STATUS**: CLOSED
- **COMMIT**: 0ff4f8c (qualified existing density)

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
- **COMMIT**: a06a4b8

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
- **COMMIT**: a06a4b8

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
- **COMMIT**: a06a4b8

## UC-025 — Diagnóstico de CLI ausente contém caracteres quebrados

- **SURFACE**: Environment / adapter detection
- **SEVERITY**: P3
- **CLASSIFICATION**: LOCALIZATION
- **REPRODUCTION**: Native Environment after F restart: where.exe claude.cmd emits Portuguese console output decoded as UTF-8
- **ACTUAL**: Replacement glyphs in external diagnostic despite correct accented UI/PTY
- **EXPECTED**: Truthful unavailable diagnostic with readable text
- **ROOT_CAUSE**: where.exe localized console encoding differs from UTF-8 on this Windows host
- **FIX_SCOPE**: Use reliable exit code 1 for missing-shim Error; preserve original error cause; do not rewrite unknown diagnostics
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: HEADED_READABLE_CLI_DIAGNOSTICS.txt: claude and gemini unavailable with readable missing-shim message; no invented provider availability.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 1551d8fbc5aa403cc8120882108d9214dc51ef22

## UC-026 — Result afirma zero alterações quando Git não observou arquivos

- **SURFACE**: Run / Result / notification
- **SEVERITY**: P0
- **CLASSIFICATION**: TRUST
- **REPRODUCTION**: Mini Run 0f0d70a5 produced four files; repository Git unavailable, Run says 0 files changed
- **ACTUAL**: Absence of observation represented as no file changes
- **EXPECTED**: Clearly report unobserved changes and preserve available files/log
- **ROOT_CAUSE**: Git unavailable returned empty changedFiles without observation availability metadata
- **FIX_SCOPE**: Persist boolean observation marker; distinguish unknown/false from observed zero in Run, Result and future notifications
- **TESTS**: 157 relevant regression tests PASS; 13 final locale/spatial checks PASS (overlapping suites); native scoped qualification.
- **UI_VALIDATION**: HEADED_GIT_UNOBSERVED_RUN.txt and HEADED_GIT_UNOBSERVED_CONVERSATION.txt: actual Shell Result clearly says not observed; no false zero. Existing four mini files preserved.
- **REGRESSION_RESULT**: PASS in qualified scope; explicit authorization, ownership, local data and EV14 freeze preserved.
- **STATUS**: CLOSED
- **COMMIT**: 1551d8fbc5aa403cc8120882108d9214dc51ef22

## UC-027 — Proveniência do Browser junta título, URL e horário

- **SURFACE**: Browser Inspector
- **SEVERITY**: P3
- **CLASSIFICATION**: VISUAL
- **REPRODUCTION**: Read local page, Add as Source, restart, select Browser Inspector; screenshot 024-final-browser-recovered.png
- **EXPECTED**: Title, action, URL and observation time remain separate and readable
- **ACTUAL**: Inspector text has no header/meta layout; title runs into warning and URL joins timestamp
- **ROOT_CAUSE**: Provenance layout styles only applied under browser-focus, missing normal Inspector rules
- **FIX_SCOPE**: Four shared Browser observation CSS rules; no behavior or page layout change
- **TESTS**: Renderer typecheck/build; existing Browser regressions
- **UI_VALIDATION**: PASS: BROWSER_PROVENANCE_SPACING_FINAL.json; screenshots 025 full / 026 supported native narrow. Title, button, URL and time separated; Source persists after normal restart.
- **REGRESSION_RESULT**: PASS: actual native root has no horizontal overflow; behavior unchanged; renderer typecheck/build/package pass.
- **STATUS**: CLOSED
- **COMMIT**: 82c77bac9c45746e428890118864e1336d144114
