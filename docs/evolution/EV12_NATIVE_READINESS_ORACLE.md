# EV12 Native Readiness Oracle Recovery

Date: 2026-09-14  
Formal state: **EV12 = FAIL / PENDING CERTIFICATION**  
EV13: **NOT STARTED**  
EV14: **NOT STARTED**

## Decision

**NATIVE READINESS ORACLE VALIDATED**

The pre-change audit classified the available signal set as **B. COMPOSITE EXISTING ORACLE AVAILABLE**. No single externally observable normal-lifecycle signal proves all required layers, but the conjunction below uses only behavior that already existed in Nodus:

`CDP_CONNECTED AND MAIN_PROCESS_ALIVE AND RENDERER_MAIN_FRAME_COMPLETE AND PRELOAD_READY AND APP_SHELL_READY AND INTERACTION_SURFACE_READY AND NAVIGATION_IPC_READY`

`NAVIGATION_IPC_READY` is the non-cosmetic application boot component. It requires the existing `window.nodus.navigation.snapshot()` call to cross the context-isolated preload bridge, the trusted main-frame IPC handler, and the Core/GraphQL navigation service, then return the existing `NavigationSnapshot` shape (`projects[]`, `sessions[]`, `preferences`). The app shell and interactive Permission Center control must also be mounted. No production readiness hook was added.

## Required fields

- **OLD_ORACLE:** stdout JSON event `NODUS_DESKTOP_READY`.
- **OLD_ORACLE_VALIDITY:** **INVALID FOR NORMAL-LIFECYCLE CERTIFICATION**.
- **NORMAL_LIFECYCLE_MISMATCH:** normal certification explicitly sets `NODUS_SMOKE_TEST=''`; `apps/desktop/electron/main/index.ts` emits the marker only inside `NODUS_SMOKE_TEST === '1'`, after which the same branch calls `app.quit()`. The old marker therefore changes and terminates the lifecycle it was being asked to observe.
- **CANDIDATE_SIGNALS:** audited in the matrix below.
- **SELECTED_ORACLE:** `EV12_COMPOSITE_EXISTING_ORACLE_V1`, the seven-component conjunction above.
- **ORACLE_CLASSIFICATION:** **B. COMPOSITE EXISTING ORACLE AVAILABLE**.
- **PRODUCT_CHANGED:** **NO**.
- **CANONICAL_LAUNCHER_CHANGED:** **NO**. `apps/desktop/scripts/ev12-cdp-launch.mjs` remains the launcher; the recovery worker still asserts this identity.
- **GPU_POLICY_CHANGED:** **NO**. Recorded launch policy is `PRODUCT_DEFAULT`; no GPU workaround is present.
- **SELF_TEST_RESULTS:** **PASS — 18/18**, zero failures, plus three syntax checks PASS. See `docs/evidence/ev12/native-readiness-oracle/self-test-summary.json`.
- **SINGLE_NATIVE_RESULT:** **ORACLE_READY** — exactly one launch; all seven components true; GPU process present; zero GPU exits; no `0xC0000135`; no page/console errors; cleanup called once and PASS; zero residual processes.
- **NEXT_ALLOWED_ACTION:** **STOP.** Await explicit human authorization to resume the pending EV12 functional certification. This result is not EV12 PASS.

## Candidate signal audit

| Signal | Owner | When it fires / becomes true | What it proves | What it does not prove | Normal-launch safe | Stable for certification |
|---|---|---|---|---|---|---|
| `app.whenReady()` | Electron main (`electron/main/index.ts`) | Electron initialization completes before Core/window creation | Electron main reached framework readiness | Core, preload, renderer, React, or interaction readiness | Yes | No, insufficient alone |
| `BrowserWindow` construction | Electron main (`createMainWindow`) | Main creates the native window | Native window object exists | Loaded/healthy renderer or initialized application | Yes | No, insufficient alone |
| `loadFile(rendererPath)` completes and window is shown | Electron main | Main-frame load promise resolves, then `window.show()` runs | Renderer document load completed far enough for Electron | Preload API contract, React state, Core IPC, or interaction | Yes | Useful only in composite |
| `nodus:continuity:ready` | Renderer navigation effect → preload → main | `useNavigation` installs its continuity flush handler | React effect ran and close-continuity listener exists | It is not externally observable without changing the product/test contract | Yes | Strong internal candidate, not selected as external oracle |
| `NODUS_DESKTOP_READY` stdout | Smoke-only main branch | Only after continuity ready when `NODUS_SMOKE_TEST === '1'` | Smoke-specific renderer milestone | Normal lifecycle; branch immediately quits | No for normal certification | No |
| CDP endpoint and usable page | Canonical launcher/Chromium | DevTools endpoint appears and Playwright attaches | CDP and a renderer target are usable | Nodus application boot | Yes | Required composite component |
| Canonical renderer URL + `document.readyState === 'complete'` | Chromium renderer | Main frame finishes loading `dist/index.html` | Correct renderer main frame and document completion | Preload/Core/React application health | Yes | Required composite component |
| `window.nodus.runtime.appName === 'Nodus'` and navigation method present | Existing preload bridge | Context bridge initializes | Correct Nodus preload loaded with expected API | Main IPC/Core response or mounted UI | Yes | Required composite component |
| `main.workspace-shell` mounted | Existing React `App` | React root renders the application shell | Nodus React application shell exists | Functional backend connectivity by itself | Yes | Required, but never sufficient alone |
| Permission Center button in `.project-header` | Existing React `App` | Interactive application header mounts | A stable user-interaction surface is present inside the shell | That every EV12 feature is certified | Yes | Required composite component |
| `window.nodus.navigation.snapshot()` resolves with `NavigationSnapshot` shape | Existing preload/main IPC/Core/GraphQL path | Trusted renderer invokes the registered navigation handler successfully | Preload, trusted IPC, Core/GraphQL path, persistence-backed application snapshot contract | Full EV12 functional acceptance | Yes; read-only | Required non-cosmetic component |

## Existing signal references

- Electron/Core/window sequence: `apps/desktop/electron/main/index.ts` (`app.whenReady`, `core.start`, `createMainWindow`).
- Existing internal renderer milestone and smoke guard: `apps/desktop/electron/main/index.ts` (`nodus:continuity:ready`, `NODUS_SMOKE_TEST === '1'`, `NODUS_DESKTOP_READY`, `app.quit`).
- Preload bridge and read-only snapshot: `apps/desktop/electron/preload/index.cts` (`runtime`, `navigation.snapshot`, `navigation.onFlush`).
- Trusted main-frame navigation IPC: `apps/desktop/electron/main/navigation-ipc.ts` plus the trusted sender predicate in `electron/main/index.ts`.
- React initialization and continuity signal: `apps/desktop/src/navigation/useNavigation.ts` (initial `snapshot()` and `onFlush`).
- Existing shell and interaction surface: `apps/desktop/src/App.tsx` (`main.workspace-shell`, `.project-header`, `aria-label="Permission Center"`).
- Canonical launcher and GPU policy: `apps/desktop/scripts/ev12-cdp-launch.mjs`.

## Harness-only changes

- `apps/desktop/scripts/ev12-native-readiness-oracle.mjs`
- `apps/desktop/scripts/ev12-native-readiness-oracle.test.mjs`
- `apps/desktop/scripts/ev12-native-readiness-worker.mjs`
- `apps/desktop/scripts/ev12-native-readiness-validation.mjs`
- `apps/desktop/scripts/ev12-canonical-harness-recovery.mjs` — retains the oracle observation in durable evidence and permits selection of the dedicated test worker; canonical launcher unchanged.
- `apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs` — proves success/failure observation preservation and cleanup.

The raw worker field `classificatory: false` is deliberately retained from the recovered startup worker: it prevents a readiness-control run from classifying EV12 itself. It does **not** invalidate this oracle validation. The dedicated controller accepts only `status === 'READY'` together with `readinessObservation.oracleReady === true`.

## Single native validation

Command executed once:

`node apps/desktop/scripts/ev12-native-readiness-validation.mjs`

| Required observation | Result | Evidence |
|---|---|---|
| CDP_CONNECTED | PASS | `readinessObservation.requiredComponents.cdpConnected=true` |
| MAIN_PROCESS_ALIVE | PASS | `mainProcessAlive=true`; Electron PID 9044 alive at observation |
| PRELOAD_READY | PASS | runtime name `Nodus`; navigation bridge present |
| RENDERER_READY | PASS | canonical `dist/index.html`, DOM `complete`, renderer alive |
| APP_BOOT_SIGNAL(S) | PASS | shell, interactive Permission Center surface, and navigation IPC snapshot all true |
| ORACLE_READY | PASS | `readinessObservation.oracleReady=true` |
| GPU_FATAL | PASS (absent) | GPU PID 31604; `exitCount=0` |
| `0xC0000135` | PASS (absent) | `statusDllNotFound=false` |
| CLEANUP | PASS | called exactly once; result `PASS` |
| RESIDUALS | PASS | zero before and after parent residual check |

Primary evidence:

- `docs/evidence/ev12/native-readiness-oracle/single-native-validation/result.json`
- `docs/evidence/ev12/native-readiness-oracle/single-native-validation/worker-result.json`
- `docs/evidence/ev12/native-readiness-oracle/oracle-audit.json`
- `docs/evidence/ev12/native-readiness-oracle/self-test-summary.json`

## Historical preservation and boundaries

The canonical startup matrix remains unchanged at **5 x `READY_TIMEOUT` under the old oracle**. It is annotated, not reclassified: **OLD READINESS ORACLE = INVALID FOR NORMAL-LIFECYCLE CERTIFICATION**. Those five timeouts are not evidence that Nodus product startup failed.

The historic `0xC0000135` / GPU causal question remains **UNPROVEN** and was not reopened. This round did not execute Path Safety, Permission Center acceptance, Recovery, Import/Export, native performance, UX re-audit, final regression, integrity, EV13, or EV14.

Final freeze:

- **EV12 = FAIL / PENDING CERTIFICATION**
- **EV13 = NOT STARTED**
- **EV14 = NOT STARTED**
