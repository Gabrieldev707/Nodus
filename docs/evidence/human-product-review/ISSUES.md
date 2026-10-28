# Registro de achados

## HR01 · P1

Observado: Settings opened Appearance directly; root and section return were unclear.

Causa e ajuste mínimo: Settings now opens a searchable root, sections provide Back, and the root omits its self-link.

Validação: Native Back/Escape/narrow checks; command-registry regression.

Evidência: [antes](screenshots/02-before-settings.png) · [depois](screenshots/42-final-settings-root.png).

## HR02 · P1

Observado: General duplicated Permission Center and current Notifications quick access.

Causa e ajuste mínimo: Removed duplicate Permissions row; General notifications owns configuration and top Bell owns the inbox.

Validação: Native navigation and read/open checks; permission boundary tests.

Evidência: [antes](screenshots/01-before-canvas.png) · [depois](screenshots/57-release-notification-destinations.png).

## HR03 · P0

Observado: GitHub and Connections rendered the same page.

Causa e ajuste mínimo: GitHub owns current local Git context and explicitly unavailable remote account; Connections owns registry/credentials.

Validação: Native project switch/loading/unavailable; existing environment service tests.

Evidência: [antes](screenshots/04-before-github.png) · [depois](screenshots/51-github-bikestore.png).

## HR04 · P1

Observado: Main Canvas dots disappeared; zoom made dot size shrink.

Causa e ajuste mínimo: Transparent renderer no longer covers SVG paper; inverse-zoom dot sizing and per-theme contrast.

Validação: Grid unit cases for supported zooms; native three-theme matrix and pan.

Evidência: [antes](screenshots/01-before-canvas.png) · [depois](screenshots/matrix-pt-BR-true-black-canvas.png).

## HR05 · P2

Observado: Files actions stretched to roughly 1369 CSS pixels.

Causa e ajuste mínimo: Content-sized actions retain primary/secondary/refresh hierarchy.

Validação: Measured 111/97/151 CSS pixels; open file and explicit inclusion dogfood.

Evidência: [antes](screenshots/09-before-files.png) · [depois](screenshots/30-after-files-light.png).

## HR06 · P2

Observado: Four Focus header controls occupied a three-column layout.

Causa e ajuste mínimo: Four-column layout centers identity and keeps controls on one line; visible type localized, CSS class unchanged.

Validação: Native header bounds and semantic class check; nearby Focus/keyboard tests.

Evidência: [antes](screenshots/10-before-terminal.png) · [depois](screenshots/56-release-browser-focus.png).

## HR07 · P2

Observado: Terminal chrome lacked readable cwd/status hierarchy.

Causa e ajuste mínimo: Graphite frame, readable session/cwd chrome, compact controls and accent selection/cursor.

Validação: Actual local PTY echo with accents and Greek; normal exit; PTY/backend untouched.

Evidência: [antes](screenshots/10-before-terminal.png) · [depois](screenshots/33-terminal-unicode-live.png).

## HR08 · P1

Observado: Terminal Favorite appeared to imply favoriting a live process.

Causa e ajuste mínimo: Ghost action explains persisted local navigation shortcut consumed by Commands/Favorites.

Validação: Native tooltip; inspected existing favorite consumption/persistence tests.

Evidência: [antes](screenshots/10-before-terminal.png) · [depois](screenshots/32-after-terminal-light.png).

## HR09 · P3

Observado: Profile only supported name/avatar and did not surface save failure.

Causa e ajuste mínimo: Optional bounded local role/bio, safe fit, pending/error save feedback, compatible old profile.

Validação: Native save/reopen/restart/synthetic avatar; strict profile persistence tests.

Evidência: [antes](screenshots/05-before-profile.png) · [depois](screenshots/43-local-avatar-profile.png).

## HR10 · P1

Observado: Permission Center led with architecture details.

Causa e ajuste mínimo: Purpose, current project and one-time versus remembered duration precede expandable technical details.

Validação: Native trust UI; backend ownership/expiry/recovery tests; no policy grants changed.

Evidência: [antes](screenshots/06-before-permissions.png) · [depois](screenshots/20-after-permissions-light.png).

## HR11 · P1

Observado: Notifications foregrounded raw event type rather than project/destination.

Causa e ajuste mínimo: Project/time/destination first; raw event identifiers retained in Details.

Validação: Individual read, reopen, restart and historical Run navigation.

Evidência: [antes](screenshots/07-before-notifications.png) · [depois](screenshots/57-release-notification-destinations.png).

## HR12 · P0

Observado: Initial destination copy omitted the existing saved-Run lookup.

Causa e ajuste mínimo: Copy now describes saved execution or project Activity fallback, preserving actual navigation.

Validação: Observed first notification opening Shell Result; destination hierarchy regression.

Evidência: [antes](screenshots/48-notification-read.png) · [depois](screenshots/57-release-notification-destinations.png).

## HR13 · P1

Observado: History purpose and raw source labels were unclear; capture policies/default draft remained English.

Causa e ajuste mínimo: Explain explicit archival; localize source/method/policy/default drafts without changing historical content or policies.

Validação: Native UTF-8 import with policy OFF, immutable read, restart and local continuation; archive privacy regression.

Evidência: [antes](screenshots/08-before-history.png) · [depois](screenshots/55-release-history-continuation.png).

## HR14 · P1

Observado: Requested model/effort was buried before execution.

Causa e ajuste mínimo: Requested executor/model/effort visible before preview; Shell not applicable and CLI-unreported remain truthful.

Validação: Native Handoff review with no dispatch; effective Run presentation tests.

Evidência: [antes](screenshots/11-before-conversation.png) · [depois](screenshots/35-requested-model-handoff.png).

## HR15 · P1

Observado: Graphite versus Black choice was nested beneath Dark.

Causa e ajuste mínimo: Existing three themes directly selectable; legacy preference mapping preserved.

Validação: Six locale/theme observations, distinct RGB values and persistence.

Evidência: [antes](screenshots/02-before-settings.png) · [depois](screenshots/matrix-en-graphite-settings.png).

## HR16 · P2

Observado: Input padding and placeholder treatment varied across supported surfaces.

Causa e ajuste mínimo: Shared spacing, muted placeholders and bounded text controls.

Validação: Native geometry/overflow and keyboard review; no functional placeholder trap reproduced.

Evidência: [antes](screenshots/05-before-profile.png) · [depois](screenshots/39-appearance-narrow-pt-BR.png).

## HR17 · P2

Observado: Floating Canvas controls had fragmented surface treatment.

Causa e ajuste mínimo: Bounded 10px blur on compact floating groups; dense content remains opaque and reduced-transparency disables blur.

Validação: Visual matrix, selected states and reduced-motion checks; no performance certification claimed.

Evidência: [antes](screenshots/01-before-canvas.png) · [depois](screenshots/matrix-en-graphite-canvas.png).

## HR18 · P2

Observado: Approved dark OS icon lost small-size contrast.

Causa e ajuste mínimo: Selected existing approved light PNG/ICO for native frame and package; geometry unchanged.

Validação: Approved variants at 16/24/32/48; package startup; actual taskbar unqualified.

Evidência: [antes](screenshots/12-icon-comparison.png) · [depois](screenshots/12-icon-comparison.png).

## HR19 · P1

Observado: New Conversation draft used an English default instruction in PT-BR.

Causa e ajuste mínimo: Localized only new default instructions; stored user drafts untouched.

Validação: Renderer typecheck and locale regression; existing persisted draft preserved.

Evidência: [antes](screenshots/11-before-conversation.png) · [depois](screenshots/34-conversation-light.png).

## HR20 · P0_TEST

Observado: Shutdown assertion expected FAILED after owned stop semantics changed at baseline.

Causa e ajuste mínimo: Stale test now expects INTERRUPTED; Run service remains unchanged.

Validação: Shutdown/drain/ownership/result assertions pass in isolated recheck.

Evidência: teste de regressão; nenhuma execução real iniciada.

## Achados abertos / limites

- Diagram: texto longo em losango pequeno pode invadir as bordas; dimensionamento automático permanece como especificação futura. Redimensionamento manual existe.
- Barra de tarefas real: sem captura qualificada; comparação das variantes aprovada e pacote nativo verificados.
- Provedores/API remotos: sem credencial configurada neste perfil; fluxo ao vivo não qualificado.
- Teste CLI congelado EV14: timeout de 5s recorrente, protocolo e arquivo mantidos. Nenhuma certificação executada.
