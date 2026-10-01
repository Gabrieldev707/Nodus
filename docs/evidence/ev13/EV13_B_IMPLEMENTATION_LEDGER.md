# EV13-B implementation ledger

Plan: approved EV13-B attachment and EV13_IMPLEMENTATION_PLAN.md, B only.
Source baseline: b3ee75db2128d0f3bd0389f77028497c4d9870bc.
Branch: codex/ev13-accessibility-performance-polish.

## Approved contract and execution

Human approved: 560 CSS px practical Canvas when docked; Inspector 300–440 px (320 px minimum in wide mode), overlay when insufficient; retain Sidebar rail/preferences, Focus/Quick Look ownership, progressive disclosure, no page horizontal scrolling. Compact below the practical window matrix still fits the available workspace during scaling.

Tasks: 1 baseline/RED evidence; 2 Inspector/chrome adaptation; 3 seven-width interaction/visual gate; 4 focused and one broad classification; 5 distinct audits, safety, dedicated commit and normal push. No C+.

Pre-flight: Inspector presentation drives CSS reservation and A modal ownership. Width range and accessibility separator consume identical boundaries. Focus/Quick Look suspend retained Inspector focus ownership. Automatic rail must not change the saved Sidebar preference.

Ruling: work in the explicitly named existing EV13 branch/checkout, not a second worktree — preserves the authorized baseline/upstream and artifacts — cost if wrong: no additional checkout isolation.

Ruling: this durable B-only ledger replaces skill scratch scripts/per-task commits — approved procedure requires one B commit and preservation of local artifacts — cost if wrong: explicit rather than script-generated bookkeeping.

Ruling: broad suite once at final classification, not redundant setup — user explicitly requires this and provides 22-file baseline — cost if wrong: focused/before evidence must establish pre-change behavior.

Design restraint: retain Geist/JetBrains Mono and existing three-theme semantic tokens. Layout allocation, not new colors, fonts, navigation or content hierarchy, is the intervention.

## Progress

- Baseline HEAD/upstream verified; 0/0. Tracked tree clean; local ZIP untracked, untouched. Fresh baseline build PASS; existing chunk-size advisory retained.
- Baseline capture and RED contract: 18 offline checks, 5 PASS / 13 FAIL, seven retained system-light/Pure Light captures; 22 pure contract cases, 16 RED before implementation.
- Implementation and focused gates: 25 files / 138 tests PASS, 8-package typecheck PASS, scoped lint zero findings, 8-package build/CSP PASS. The existing Vite chunk-size advisory is unchanged.

Ruling: enter dock mode at 960 px workspace rather than the arithmetic floor of 860 px — retains EV13-A's modal Inspector at physical 1000 px (workspace 936 px), and avoids a zero-slack Canvas/Inspector seam — cost if wrong: Inspector overlays between 860 and 959 px despite enough arithmetic room for a 560 px Canvas.

Baseline renderer evidence: seven-width screenshots and scripted interactions recorded in `b/before/`; 5 PASS, 13 FAIL, zero page errors. At 1280/1024 the Inspector overlays despite ample room. At 900/720/640 `.project-space` fits but `.navigation-content` exceeds its grid column (954.5 px), pushing close/header actions off-screen; Focus Sidebar is still visually exposed behind its fixed overlay. Focused pure-logic RED: 16 of 22 tests fail for intended EV13-B changes.

Resize regression: B renderer test observed all 25 ArrowLeft presses leave the Inspector at 340 px. Diagnostic document key listener received no event despite separator focus. Root cause: `App` capture-phase Canvas shortcut registry owns ArrowLeft before the separator handler; the existing `data-canvas-keyboard-owner` convention exempts owned controls. The separator now declares that ownership (RED witnessed before fix).

Visual review found another Important layout collision at 1280 px: the docked Canvas toolbar covered the minimap (measured rectangle intersection with toolbar x327–845/y932–984 and minimap x404–584/y864–984). Added a failing seven-width chrome collision assertion before repositioning the minimap above the toolbar. The compact-width Save status remains visible rather than being suppressed.

The expanded chrome assertion then caught a separate 640 px mode/spatial toolbar overlap (14.9 px horizontal intersection with identical vertical bounds). The existing compact icon treatment is retained; the spatial controls move to the right edge only below 680 px.

Evidence theme correction: original pre-change screenshots used Chrome's light OS scheme, so six renamed originals are labeled `system-light`. Pixels and SHA-256 values are unchanged; an invalid pseudo–True Black image was excluded and preserved in ignored local diagnostics. Fresh post-change captures explicitly control light/dark emulation and assert the resolved theme before capturing Pure Light/True Black. No false Graphite/True Black claim is retained from the early run.

EV13-A `--baseline` replay returned 16/17 twice; its immediate Execute→Run focus assertion runs after the Run aside becomes visible but before RunWorkspace's scheduled `requestAnimationFrame` focuses the first button. The default A capture path inserts a screenshot before launch, explaining why this baseline-only timing differs from historical A evidence. No A source/evidence was modified. B's renderer harness waits for the actual Run focus transition, checks background remains non-inert, then Escape return; this passed in the B harness. The A replay is reported as a separate harness timing limitation, not silently converted to 17/17.

The one broad `pnpm test` classification was run after focused gates. It recorded 404 tests, 401 passed, 3 skipped, zero failed assertions, and the exact same 22 failed EV12 collection suites as `.tmp/ev13-a-global.json`: 22 known, zero new, zero resolved. The ignored JSON reports remain local. No EV12 diagnostics were reopened.

An independent read-only engineering reviewer found no Critical/Important B-introduced issue. The seven-width E2E additionally checks actual pointer reversal, node actions at 640 px, Permission Center/Usage/Activity at 640 px, three themes, and a characterized A Execute→Run focus handoff. Evidence is renderer-only, with representative height 1000 CSS px; it does not certify every height, 200% text-only zoom, native Electron, or providers.

Final visual-evidence integrity gate: the first dual-theme after run used the same filenames for explicit Pure Light/True Black captures, so the second run overwrote two files referenced by the first manifest. No mismatched evidence was staged. The capture name now includes its originating base theme; both full 30/30 suites were rerun, all 31 referenced screenshot SHA-256 values across before/light/dark manifests match, and the after script hashes match current source. The two superseded B-generated images were moved intact to ignored `.tmp/ev13-b-superseded-evidence/`; all pre-existing ignored/local artifacts and the intentional ZIP were untouched.
