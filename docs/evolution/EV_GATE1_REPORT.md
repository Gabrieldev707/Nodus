# EV-GATE 1 — Design System & Shell

Status: **PASS real**, 2026-09-05 America/Sao_Paulo (final evidence 2026-09-06 UTC). Stop before EV-GATE 2, as requested.

## IMPLEMENTED

- Centralized neutral palette shared between renderer and native chrome: Pure Light, Graphite Dark, True Black. `appearance = LIGHT | DARK | SYSTEM`, `darkTone = GRAPHITE | TRUE_BLACK`; new installation defaults SYSTEM/GRAPHITE.
- Token foundation for typography, spacing, radius, elevation, borders, focus, icons, controls and motion. Compact / Comfortable / Spacious use tokens (28/34/40 px controls), with Comfortable default and no CSS zoom.
- Local variable Geist and JetBrains Mono, Latin/Latin-ext, explicit System fallback, `font-display: swap`. Fontsource packages pinned at 5.3.0; no runtime font CDN.
- Functional Settings > Appearance: immediate updates, versioned validated local persistence, legacy theme migration, visible storage errors, OS appearance listener, reduced motion, native modal keyboard/focus behavior.
- Window chrome foundation: draggable area, Windows native caption overlay, macOS hiddenInset and Linux native frame. Only three allowlisted appearance values cross the new trusted-main-frame IPC. No custom minimize/close authority exposed to renderer.

## EXTENDED/CHANGED

- Existing shell, sidebar, controls, Canvas styling and semantic handoff motion consume the new foundation; existing component structure is retained. Sidebar projects scroll without hiding Settings at the minimum window size.
- Legacy dark choice migrates to DARK/TRUE_BLACK; Graphite is the new dark default, not a silent overwrite of the old explicit choice.
- Appearance dialog keeps Canvas DOM and unsaved Note draft alive. No Core/domain/schema/process/context ownership changes.
- Independent scoped code review identified primary hover contrast and sidebar overflow issues; both corrected and covered by native regression. The subsequent scoped re-review found no remaining blockers at that checkpoint.
- Final smoke exposed an early-disposal race: appearance IPC was removed before the renderer closed. Its cleanup now belongs to the existing window `closed` event, because it does not depend on Core. Three consecutive isolated startup/quit probes verify the fix.

## TESTS

Final product validation in `C:\Dev\Nodus`: all exit codes captured, not inferred from partial output.

| Check | Result |
| --- | --- |
| `pnpm typecheck` | PASS, exit 0 |
| `pnpm lint` | PASS, exit 0 |
| `pnpm test` | PASS, 44 files / 122 tests, 30.08 s |
| Live opt-in tests | 3 files/tests skipped; not authorized or rerun in EV1 |
| `node apps/desktop/scripts/smoke-ev1.mjs` | PASS, 3 isolated startup/quit attempts, empty stderr |
| `node apps/desktop/scripts/capture-ev1.mjs` | PASS, real Electron fixture and seven screenshots |

The final harness-only change waits for finite UI animations before capture. Lint and the entire native acceptance were rerun afterward, both exit 0; product code/build remained identical to the full-suite run.

New unit coverage: defaults and resolution combinations, legacy migration, persistence roundtrip/unknown-field stripping, malformed/version-invalid settings, denied storage, trusted sender/allowlist/disposal and platform chrome. Existing local PTY, SQLite, Git fixtures, GraphQL, Core lifecycle, snapshots, IPC/security and Usage tests reused.

Native acceptance checks all themes, SYSTEM light/dark emulation, density, loaded fonts, forced font-request failure fallback, reduced motion, keyboard focus/Escape restoration, reload persistence, Canvas element identity and unsaved draft. It also opens 18 synthetic projects through fixture-scoped native dialog selection, verifies Settings at 960x640/Spacious, and exercises native maximize/unmaximize/minimize/restore.

RED evidence preceded fixes: missing appearance modules/chrome expectations, disabled Settings, primary hover contrast, font control accessible name, focus pixel rounding, and startup/quit IPC race. Diagnostic capture directories are retained; they are not relabeled as PASS.

## BUILD

`pnpm build`: PASS, exit 0. All workspace packages and desktop built. Main, CommonJS preload, renderer and CSP artifact verification passed.

| Artifact | Final | EV0 baseline | Delta |
| --- | ---: | ---: | ---: |
| Renderer JS | 415.66 kB | 409.29 kB | +6.37 kB |
| Renderer JS gzip | 130.29 kB | 128.42 kB | +1.87 kB |
| CSS | 43.38 kB | 33.42 kB | +9.96 kB |
| CSS gzip | 7.71 kB | 6.18 kB | +1.53 kB |
| Local font assets | 101.50 kB | none | +101.50 kB |

## VISUAL VALIDATION

Real Windows Electron screenshots, inspected after animations settle:

- [Pure Light Appearance](../evidence/ev1/2026-09-06T02-44-45.658Z/light-appearance.png)
- [Graphite Appearance](../evidence/ev1/2026-09-06T02-44-45.658Z/graphite-appearance.png)
- [True Black Appearance](../evidence/ev1/2026-09-06T02-44-45.658Z/true-black-appearance.png)
- [Graphite Canvas](../evidence/ev1/2026-09-06T02-44-45.658Z/graphite-canvas.png)
- [Acceptance measurements](../evidence/ev1/2026-09-06T02-44-45.658Z/roundtrip.json)
- [Startup/quit evidence](../evidence/ev1/smoke-2026-09-06T02-42-19.515Z/roundtrip.json)

Observed neutral surfaces, readable compact hierarchy, consistent controls, Canvas-first composition, restrained transient-panel elevation and no decorative provider palettes. The frontend-design skill informed typography, neutral surfaces and restrained hierarchy within the approved design, without expanding the gate.

Measured minimum ordinary text/background contrast: Light 5.36:1; Graphite 6.46:1; True Black 7.54:1. Primary hover also meets 4.5:1 in all themes. Focus is visibly solid, 2.4 computed CSS px at DPR 1.25 (3 px token). These are basic checks, not a full WCAG audit.

## PERFORMANCE IMPACT

- Renderer JS increases approximately 1.56%; no font network dependency at runtime. An initial renderer Zod import was removed in favor of a small, tested allowlist parser; native boundary validation remains unchanged.
- Final isolated six-node readiness sample: 5,344 ms. This is not a comparative performance benchmark or 100/300-node/FPS acceptance; those remain EV13 work.
- No remount of the Canvas, restart of Core-owned processes or mutation of persisted Canvas geometry is required by appearance/density changes.

## KNOWN LIMITATIONS

- Windows is the runtime-validated platform. macOS/Linux chrome options have unit coverage only. Physical drag/Snap behavior was not manually tested; native controls are retained. `capturePage` captures web content, not OS-drawn caption-button pixels.
- SYSTEM changes were emulated in Electron, not made to the user's OS settings. Hidden smoke launches report `visible: false`; they prove startup/quit, while the separate native capture harness proves rendered UI.
- Appearance storage is renderer-origin/profile-local. Global settings persistence, language, profiles and complete Settings remain future integration; no new domain persistence was introduced.
- Existing future-module layouts were not comprehensively redesigned. Full visual polish, full keyboard/AA audit and performance validation remain their corresponding gates.
- The user's existing dev process on port 5175 was not terminated. Renderer HMR tolerates its older preload; reopening Electron is needed to load the new native chrome/preload.
- **Original Master Gate 10 remains PARTIAL: GitHub integration, packaging and final polish must close before final PASS / EV-GATE 14.** Authentication success is not implementation completion.

## SPEC DEVIATIONS/CONFLICTS

No SPEC CONFLICT identified. Evolution explicitly authorizes the appearance delta; unchanged Master restrictions remain binding. No provider call, credential inspection, remote mutation, publication, commit or destructive operation was performed for this gate.

Implementation follows Electron's native overlay and drag-region APIs: [custom title bar](https://github.com/electron/electron/blob/main/docs/tutorial/custom-title-bar.md), [custom window interactions](https://github.com/electron/electron/blob/main/docs/tutorial/custom-window-interactions.md).

Integrity: 151 product/config/test/script files compared between operational checkout and mirror, zero mismatches; 127 unchanged / 12 modified / 12 new against the pre-EV1 backup. All 90 files under packages unchanged; no baseline source file removed. Original Master, Evolution and archived historical ledger hashes remain unchanged. See [integrity inventory](EV_GATE1_INTEGRITY.json). Git remains unborn: no invented commit provenance.

## NEXT

EV-GATE 1 complete. **STOP before EV-GATE 2 for user review.** No next-gate implementation started. Review Appearance through Settings; save any active draft before manually reopening Electron for native chrome.
