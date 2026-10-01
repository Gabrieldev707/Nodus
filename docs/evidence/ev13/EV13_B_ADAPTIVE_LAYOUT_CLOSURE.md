# EV13-B — adaptive desktop layout closure

Baseline: `b3ee75db2128d0f3bd0389f77028497c4d9870bc`. Scope: shell, Sidebar, Canvas allocation/chrome, Inspector, and width-sensitive transient surfaces only. This is offline renderer evidence, not native Electron, provider, or EV12 certification. EV13-C+ remains unauthorized by this closure.

## Layout contract

- The practical docked Canvas minimum is **560 CSS px**. The Inspector is **300–440 CSS px** (wide mode has a 320 px floor). Docking begins at 960 px of workspace; below that the Inspector overlays the Canvas with EV13-A modal focus ownership. At a 640 px window the 64 px rail leaves a 576 px Canvas; the 340 px Inspector overlays it and is closeable by visible button/Escape. The compact calculation also caps panel width to available workspace below the supported matrix.
- At 1600–1280 px the Sidebar is expanded (232 px); at 1024–640 px it is an icon rail (64 px). Automatic rail behavior does not overwrite the saved collapse preference. In Focus Mode the Sidebar track becomes zero and the Sidebar is hidden; exit restores the same Canvas viewport/state.
- Long project/session titles truncate in header, strip, and rail with title/accessible labels retained. Full operational workspace path remains in secondary environment detail, not the primary header. The duplicate Project Commands action was removed; global Commands remains reachable in the header/Sidebar/shortcut.
- Only Sidebar lists, Inspector body, Usage tables, Focus content, Quick Look content, and dialog bodies scroll intentionally. Canvas uses pan/zoom. The document has no horizontal scroll at the tested widths. The Save status stays visible at compact widths; docked minimap and toolbar, and compact mode/spatial controls, do not collide.
- Inspector separator uses the same calculated limits for rendering, pointer and keyboard resize, and `aria-valuemin/max/now`. Pointer updates are local and frame-coalesced; reversal works immediately after clamping. Pin state persists when the panel changes from docked to overlay. `Ctrl+I` remains operational.

## Width matrix and interaction proof

| Window CSS px | Workspace / Canvas with Inspector | Inspector presentation | Sidebar |
| ---: | ---: | --- | --- |
| 1600 | 1368 / 1028 | docked wide, 340 | expanded |
| 1440 | 1208 / 868 | docked medium, 340 | expanded |
| 1280 | 1048 / 708 | docked medium, 340 | expanded |
| 1024 | 960 / 620 | docked medium, 340 | rail |
| 900 | 836 / 836 | modal overlay, 340 | rail |
| 720 | 656 / 656 | modal overlay, 340 | rail |
| 640 | 576 / 576 | modal overlay, 340 | rail |

The deterministic Chrome harness at `apps/desktop/scripts/acceptance-ev13-b.mjs` uses the accepted pre-EV13 and EV13-A offline fixtures, expanded with long identities and 15 sessions. At every matrix width it opens the Inspector through node selection, checks Canvas/Inspector allocation, Sidebar and visible primary controls, keyboard/shortcut close and restore, Quick Look, Focus entry/exit, palette, environment tabs, Save status, global overflow, and Canvas toolbar bounds/collisions. Additional cases exercise Sidebar preference, keyboard and actual pointer resize, pin transition, node actions at 640, Permission Center/Usage/Activity at 640, Files Focus shell at 640, EV13-A Execute→Run eventual focus, and Pure Light/True Black transient surfaces. The 640 CSS px case represents a 1280 px physical window at 200% display scaling in the same viewport-division method used by the EV13-A harness; it does **not** certify native OS scaling or 200% text-only zoom.

`b/before/result.json` records 18 baseline checks (5 PASS, 13 FAIL), zero page errors. The baseline images are original pre-change pixels. Their initial Chrome light OS scheme was corrected in filename/metadata to `system-light` with unchanged image hashes; a mislabeled pseudo–True Black diagnostic was excluded to ignored local storage. This provenance correction is not a re-run of the baseline. At 1280/1024 the old Inspector unnecessarily overlays; at 900/720/640 min-content inflation pushes shell/Inspector controls off-screen. The pure layout test began with 16 expected RED cases of 22. Post-change `b/after/light-result.json` and `b/after/result.json` contain the full final harness result, per-image SHA-256, source script/fixture and built asset hashes, browser version, and geometry. Explicit Pure Light/True Black captures have unique `-from-system-light`/`-from-graphite` names so neither run overwrites the other's manifest. All fixture paths/identities are synthetic.

Visual review inspected actual before and after images, including Graphite 1600/1024/900/640, system-light 720, Focus 900, Quick Look 640, node actions 640, Environment 720, Pure Light 1280, and True Black 640. At 1024 the node, primary toolbar and close are visible beside a useful Canvas; at 900/720/640 the panel clearly layers over the unchanged Canvas and closes cleanly. Rail, header identity, bottom controls and status remain coherent. The narrow view is still the same desktop product, not a mobile navigation replacement.

Representative captures are in [`b/before/`](b/before/) and [`b/after/`](b/after/). The paired shell/Inspector states are `shell-inspector-{1600,1280,1024,900,720,640}-system-light.png` before/after; after also includes Graphite pairs and explicit Pure Light/True Black, Focus, Quick Look, Environment and node-action captures. The supported 1440 width is interacted with and measured in both final harness passes, but deliberately not duplicated as a screenshot.

## Validation and baseline classification

- Focused desktop tests: **25 files, 138 tests PASS**. Inspector presentation unit contract: **22/22 PASS** after 16 RED. Typecheck: **8 workspace packages PASS**. Scoped ESLint: **zero findings**. Build and Electron/CSP verifier: **PASS**, retaining the existing Vite large-chunk advisory.
- Final seven-width offline renderer: **30/30 PASS in system-light and 30/30 PASS in Graphite**, with explicit Pure Light/True Black checks and zero page errors. See the two `after/*result.json` records. These prove renderer interactions only, not actual packaged native runtime.
- One broad `pnpm test --reporter=json` run: **404 tests, 401 PASS, 3 skipped, zero failed assertions**; 22 failed EV12 collection suites. Exact failed-file set matches the prior EV13-A ignored `.tmp/ev13-a-global.json`: **22 known, 0 new, 0 resolved**. No EV8–EV9 intermittent file appeared. This global result is not labeled a repository-wide PASS.
- EV13-A `--baseline` replay returned **16/17 twice** on an immediate Run-focus assertion before a scheduled animation frame. The B harness independently waits for the actual focus transition and passes the Execute→Run/Escape behavior. The A script and historical evidence were not modified; the replay limitation remains disclosed.

## Distinct closure audits

### Spec audit

EV13-B purpose, scope and seven-width contract are satisfied for the shell and Canvas. ADAPT-01/02/03/04/06/07 have direct B evidence: allocation/overlay/focus, controls, overflow, long identity, and desktop continuity. ADAPT-05 has B shell evidence for Usage horizontal table scrolling, Activity/Permission containment, and Files Focus shell exit at 640; large Files-tree content hierarchy/row-density is **not** claimed complete and remains EV13-C ownership. No implementation of Focus content hierarchy, EV13-D Inspector density, EV13-E benchmarking, or EV13-F work was pulled in. No spec conflict found within B.

### Engineering audit

Independent read-only branch reviewer: **0 Critical, 0 Important introduced by B**. The panel uses one workspace `ResizeObserver` and one frame-coalesced local state update, no global rerender per pointer pixel and no per-node observer. Geometry, keyboard and ARIA limits derive from the same presentation function. The extra keyboard-owner attribute follows the established Canvas shortcut exemption, preventing ArrowLeft/Right capture. Tests and screenshot manifest are deterministic offline evidence. Height coverage is representative at 1000 CSS px, not every possible window height.

### Adaptive UX audit

Actual screenshots were reviewed, not inferred from assertions. Before/after comparison confirms controls previously off-screen are now within the viewport; Canvas is not crushed by a docked Inspector; overlay is visibly layered and dismissible; Sidebar rail/Focus transitions are intentional; minimap, toolbar and Save status remain noncolliding. Pure Light and True Black each retain panel/dialog separation. **0 Critical, 0 Important B-introduced visual finding remains.** The intentionally dense Inspector body is EV13-D polish, while individual Files/Conversation/Browser/Note Focus hierarchy remains EV13-C.

## Limits and deferred ownership

- EV13-C: individual Focus content hierarchy and large Files-tree/content-specific scanability; B proves shell containment and return only.
- EV13-D: Inspector density and repeated technical metadata hierarchy, without changing B width/focus contract.
- EV13-E: preregistered performance benchmarks and arbitrary-height/large-workspace performance validation. B used code-level performance guard and interactive checks, not latency certification.
- Native Electron, provider/network qualification, EV12 historical certification, and 200% text-only zoom are not proven here. No new Critical/Important B finding is deferred.
