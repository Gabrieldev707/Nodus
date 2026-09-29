# EV12 Startup Differential Diagnosis

Date: 2026-09-14  
Status: **DIAGNOSIS COMPLETE — STOP**  
EV12: **FAIL / PENDING CERTIFICATION**  
EV13: **NOT STARTED**  
EV14: **NOT STARTED**

## Decision

**PRIMARY CLASSIFICATION: F. ENVIRONMENTAL / HOST INTERACTION CAUSAL**

Confidence is **HIGH** for the isolated causal boundary and **LOW** for the exact external mechanism. The reproducible selector is the identity of the parent Node entrypoint: launching `apps/desktop/scripts/smoke-ev1.mjs` directly causes the Electron GPU subprocess to exit with `0xC0000135`; importing and executing that exact module through a neutral entrypoint passes without changing the Electron child configuration or Nodus build.

This does not identify whether the external discriminator is the command executor, host security/instrumentation, process policy, or another Windows component. No such actor is named without evidence.

## Required output

- **STATUS:** DIAGNOSIS COMPLETE — ROOT CAUSAL BOUNDARY REPRODUCED — STOP.
- **PRIMARY CLASSIFICATION:** F. ENVIRONMENTAL / HOST INTERACTION CAUSAL.
- **CONFIDENCE:** HIGH for direct-entrypoint selection; LOW for the exact external actor/module.
- **NORMAL LAUNCH RESULT:** PASS repeatedly; `NODUS_DESKTOP_READY`, exit 0, no GPU exit.
- **SMOKE RESULT:** direct entrypoint FAIL 12/12 across four three-attempt batches; zero READY; nine GPU `0xC0000135` exits per attempt; main exit `0x80000003`.
- **MINIMAL ELECTRON RESULT:** PASS before and after direct-smoke failures; no GPU exit.
- **ROOT CAUSE:** external launch-context interaction keyed to the direct parent entrypoint identity. The precise external mechanism and missing DLL remain UNPROVEN.
- **ROOT CAUSE CONFIDENCE:** HIGH for the boundary; LOW for exact mechanism.
- **0xC0000135 INTERPRETATION:** `STATUS_DLL_NOT_FOUND`, emitted by the GPU subprocess. Exact missing module UNPROVEN.
- **0x80000003 INTERPRETATION:** **SECONDARY**. The Electron main process returns `STATUS_BREAKPOINT` only after nine GPU loader exits and Chromium's `GPU process isn't usable` fatal path. Exact breakpoint site was not independently traced.
- **PRODUCT CODE INVOLVED:** NO as the differential trigger. The identical Nodus build passes under controlled launchers.
- **SMOKE HARNESS INVOLVED:** YES, limited to its identity as the direct parent entrypoint; its JavaScript behavior and Electron child configuration are not sufficient causes.
- **NATIVE ADDON INVOLVED:** UNPROVEN.
- **USERDATA INVOLVED:** NO; fresh/pre-existing, direct/nested, prefix and cwd matrices all passed.
- **ENVIRONMENT INVOLVED:** YES.
- **RECOMMENDED NEXT ACTION:** outside this STOP-bounded round, reproduce the direct-versus-imported entrypoint pair from a clean interactive Windows terminal independent of Codex command routing, while tracing process creation/module loads with already available native tooling. Do not resume EV12 certification until the direct native command is stable.

## Baseline matrix

| Mode | Executable/build | Result | READY | GPU exits | Notes |
|---|---|---:|---:|---:|---|
| Minimal Electron | Electron 44.2.0 | PASS | `DIAGNOSTIC_READY` | 0 | BrowserWindow + data URL, isolated profile |
| Nodus normal diagnostic | Same Electron, built Nodus | PASS | yes | 0 | Fresh profile, built `dist/index.html` |
| Nodus development | Exists (`pnpm dev`) | NOT RUN | N/A | N/A | STOP reached before a dev-server launch was justified |
| Nodus built controlled | Same Electron/build | PASS 7/7 | 7/7 | 0 | cwd and profile-path matrices |
| Nodus smoke, direct entrypoint | Same Electron/build | FAIL 12/12 | 0/12 | 9 each | Four independent three-attempt batches |
| Same smoke module, neutral importing entrypoint | Same code/config/build | PASS 6/6 | 6/6 | 0 | One default and one explicitly outside-sandbox parent launch |

Versions: launcher Node `24.17.0`; Electron-embedded Node `24.20.0`; Electron `44.2.0`; Chromium `152.0.7977.76`; architecture `x64`.

## Objective normal-versus-smoke diff

Static comparison found the same Electron executable, Nodus application directory, built renderer, `NODUS_SMOKE_TEST=1`, `NODUS_DATA_PATH=:memory:`, fresh userData, piped stdout/stderr, `windowsHide:true`, 30-second timeout, no shell, no detach and no GPU flags.

Initial differences were tested rather than assumed:

| Candidate difference | Experiment | Result |
|---|---|---|
| cwd parent vs cwd=userData | Four-way cwd/profile matrix | Refuted; 4/4 PASS |
| userData absent vs pre-created | Same four-way matrix | Refuted |
| direct `%TEMP%` vs nested profile | Three-way path matrix | Refuted; 3/3 PASS |
| `nodus-ev1-smoke-*` prefix | Same path matrix | Refuted |
| sequential three-attempt behavior | Exact module imported by neutral entrypoint | Refuted; 6/6 PASS |
| sandbox vs external host execution | Neutral entrypoint executed both ways | Refuted; both 3/3 PASS |
| direct parent entrypoint identity | Direct module vs neutral import | Confirmed association; direct 0/12, imported 6/6 |

The direct entrypoint identity is the only controlled difference that consistently selects failure.

## Experiments

1. **Temporal host hypothesis.** Minimal Electron and normal Nodus were run after a failed smoke. Both passed. Interpretation: the host was not globally unable to launch Electron at that moment.
2. **Bracketed direct smoke.** Normal Nodus PASS → direct smoke 0/3 → normal Nodus PASS. Interpretation: a global time-window failure is unlikely.
3. **cwd/userData existence matrix.** Parent/project/profile cwd and absent/present userData; 4/4 PASS. Hypothesis refuted.
4. **profile topology/prefix matrix.** Direct/nested `%TEMP%` and original/neutral prefixes; 3/3 PASS. Hypothesis refuted.
5. **direct smoke repeat.** Direct entrypoint again failed 0/3. Association reproduced.
6. **neutral importing entrypoint.** It imported the exact unmodified `smoke-ev1.mjs`; 3/3 PASS.
7. **sandbox-boundary control.** The neutral entrypoint explicitly executed outside the sandbox; 3/3 PASS. Sandbox boundary refuted.
8. **equivalent direct path spelling.** `.\apps\desktop\scripts\smoke-ev1.mjs` still failed 0/3. The direct entrypoint identity, not slash spelling, remained associated.

All experiments used the real/default GPU path. No GPU-disabling flag or hardware-acceleration override was used. Diagnostic source additions are isolated harnesses; production code was not changed.

## Startup-stage and command-line audit

Nodus constructs Core first, starts migrations/recovery, then constructs one `BrowserWindow`, loads the fixed preload and built renderer, waits for the preload continuity-ready signal, emits `NODUS_DESKTOP_READY`, and quits in smoke mode. No `WebContentsView` or Browser-node surface is created during this startup path.

The application and built main source contain no `app.commandLine.appendSwitch`, GPU switch, SwiftShader/ANGLE override, in-process GPU option, `disableHardwareAcceleration()` or certification GPU workaround. Explicit child arguments are only the application directory and `--user-data-dir=...`. BrowserWindow uses the default session partition with `contextIsolation`, renderer sandbox and web security enabled; preload is `dist-electron/preload/index.cjs`.

In failed runs, the first GPU `0xC0000135` occurs while `loadFile(dist/index.html)` is pending. The renderer then reports `ERR_FAILED`; after nine GPU exits Chromium enters its fatal GPU-process-not-usable path. This places the observed failure after BrowserWindow creation and before renderer readiness. The exact GPU subprocess command line and loaded-module list were not captured in this bounded round.

## Native addon audit

Nodus statically imports `node-pty` through `@nodus/terminal-runtime`; installed x64 bindings are `conpty.node`, `conpty_console_list.node` and `pty.node`. Persistence uses Electron's built-in `node:sqlite` `DatabaseSync`, not a third-party SQLite `.node` binding. The smoke sets an in-memory database and does not start a PTY or terminal process.

Because the identical Nodus module graph passes 7/7 in controlled built launches and 6/6 through the imported smoke, no native addon is a sufficient differential cause. Whether a native binding participates in the unidentified external loader interaction remains **UNPROVEN**.

## Process lifecycle and state

Pre/post checks found no surviving Nodus Electron or Crashpad process around the controlled normal/minimal launches. Each direct-smoke attempt used a distinct fresh userData path. Attempt N therefore has no demonstrated SingletonLock/profile reuse dependency on attempt N+1. The 12 direct failures and six imported passes preserve every run; no result was replaced or promoted.

## Evidence

Machine-readable summary: `docs/evidence/ev12/startup-differential/diagnosis-summary.json`.

- Direct FAIL: `smoke-2026-09-14T06-26-52.235Z`, `06-41-30.831Z`, `06-45-48.046Z`, `06-49-24.683Z`.
- Imported PASS: `smoke-2026-09-14T06-46-35.365Z`, `06-48-09.568Z`.
- cwd matrix: `docs/evidence/ev12/startup-differential/cwd-matrix-2026-09-14T06-43-13.679Z/result.json`.
- profile-path matrix: `docs/evidence/ev12/startup-differential/profile-path-matrix-2026-09-14T06-44-43.443Z/result.json`.
- Bracketing normal/minimal runs remain under `docs/evidence/ev12/native-certification-recovery/`.

Historical failures and their classifications remain unchanged. EV12 is not certified. Permission Center, Recovery and Import/Export native certification were not run. EV13 and EV14 were not started.

## Stop

The differential is reduced to a reproducible external launch-context boundary; the exact actor/missing DLL is still unknown. Per contract, stop here and await human direction.
