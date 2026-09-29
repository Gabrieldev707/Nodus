# EV12 Smoke Harness Validity

Date: 2026-09-14  
Scope: harness validity only  
EV12 status: **FAIL / PENDING CERTIFICATION**

## QUESTION

Does the neutral wrapper preserve the same smoke test semantically and operationally, changing only the identity of the parent Node entrypoint?

## VERDICT

**UNPROVEN**

The wrapper is source-level equivalent to importing the canonical smoke module, and successful direct and wrapper runs produced equivalent Electron process roles and launch configuration. However, the previously observed direct-entrypoint failure did not reproduce in the validity run: the direct launcher reached `NODUS_DESKTOP_READY` in 3/3 attempts. Consequently, the required comparison of a direct FAIL process tree against a wrapper PASS process tree could not be made, and the claimed host-compatibility effect tied to parent-entrypoint identity is not reproducibly established.

**Formal decision: EV12 NATIVE CERTIFICATION REMAINS BLOCKED.**

The neutral wrapper is not adopted as the certification launcher by this recovery step. The historical failures remain failures and are not reclassified.

## CONFIDENCE

High confidence in the source-level equivalence and GPU-policy findings. High confidence that the expected direct/wrapper split was not reproducible in this run. Low confidence in parent-entrypoint identity as the current causal selector because the new direct run passed.

## DIRECT ENTRYPOINT RESULT

Command:

`node apps/desktop/scripts/smoke-ev1.mjs`

Fresh validity observation:

- attempts: 3
- `NODUS_DESKTOP_READY`: 3/3
- Electron main exit: 0 in 3/3
- GPU process observed: yes
- `0xC0000135` GPU exit observed: no
- prohibited handler-error patterns matched by the canonical assertion: none
- page errors: not separately instrumented by the canonical EV1 smoke
- overall captured duration: 13,065 ms
- result: PASS for this diagnostic run
- smoke evidence: `docs/evidence/ev1/smoke-2026-09-14T07-02-51.076Z/roundtrip.json`
- process evidence: `docs/evidence/ev12/smoke-harness-validity/process-tree-direct-2026-09-14T07-02-50.626Z/result.json`

One of the three successful attempts emitted `GPU state invalid after WaitForGetOffsetInRange` twice, but exited 0. This message is preserved and is not treated as a GPU crash or suppressed.

Historical direct-entrypoint evidence remains preserved separately:

- `smoke-2026-09-14T06-26-52.235Z`: 0/3 READY
- `smoke-2026-09-14T06-41-30.831Z`: 0/3 READY
- `smoke-2026-09-14T06-45-48.046Z`: 0/3 READY
- `smoke-2026-09-14T06-49-24.683Z`: 0/3 READY

Those 12 failures retain their original `0xC0000135` GPU and `0x80000003` main-process observations. The new PASS does not alter their historical classification.

## WRAPPER RESULT

Command:

`node apps/desktop/scripts/diagnose-ev12-entrypoint.mjs`

Fresh validity observations:

- attempts: 6 across two invocations
- `NODUS_DESKTOP_READY`: 6/6
- Electron main exit: 0 in 6/6
- GPU process observed in the instrumented invocation: yes
- `0xC0000135` GPU exit observed: no
- prohibited handler-error patterns matched by the canonical assertion: none
- page errors: not separately instrumented by the canonical EV1 smoke
- instrumented invocation duration: 8,769 ms for three attempts
- results: PASS for both diagnostic invocations
- smoke evidence:
  - `docs/evidence/ev1/smoke-2026-09-14T07-03-04.964Z/roundtrip.json`
  - `docs/evidence/ev1/smoke-2026-09-14T07-06-57.087Z/roundtrip.json`
- process evidence: `docs/evidence/ev12/smoke-harness-validity/process-tree-wrapper-2026-09-14T07-03-04.724Z/result.json`

Four of the six successful attempts emitted `GPU state invalid after WaitForGetOffsetInRange`, but all exited 0. The stderr was retained unchanged.

## SEMANTIC DIFFERENCES

The neutral wrapper contains only:

```js
import './smoke-ev1.mjs'
```

Canonical smoke SHA-256: `53962F28A8CD0E34A55DC73DD07777DAE72DFD4F092F7E041A60877BE4DDD272`  
Neutral wrapper SHA-256: `81183E027BC682680F607F5E32017DF1276917E04C40375223BED87C3A7CB239`

The wrapper does not duplicate or intercept the smoke implementation. Static module evaluation runs the canonical module in the same Node process. The only demonstrated input difference is the Node entrypoint path exposed as `process.argv[1]`; the canonical smoke does not read `process.argv`.

| Property | Direct | Wrapper | Finding |
| --- | --- | --- | --- |
| imported smoke module | canonical module is entrypoint | imports the same canonical module | equivalent |
| arguments consumed by smoke | none | none added or removed | equivalent |
| environment | inherited by canonical module | unchanged before import | equivalent |
| cwd | `C:\Dev\Nodus` | `C:\Dev\Nodus` | equivalent |
| Electron executable | selected inside canonical module | same canonical selection | equivalent |
| Electron arguments | generated inside canonical module | unchanged | equivalent |
| userData | fresh canonical `mkdtemp` profile per attempt | same canonical behavior | equivalent |
| preload / renderer target | selected by Nodus production startup | unchanged | equivalent |
| timeout / watchdog | canonical 30-second spawn timeout | unchanged | equivalent |
| stdout / stderr | captured and asserted by canonical module | unchanged and not intercepted | equivalent |
| cleanup | Electron exits through canonical smoke lifecycle | unchanged | equivalent on observed PASS runs |
| assertions | canonical exit/readiness/error assertions | unchanged | equivalent |
| readiness | literal `NODUS_DESKTOP_READY` assertion | unchanged | equivalent |
| artifacts | path derived from canonical module URL | same path and schema | equivalent |
| exit/failure propagation | top-level assertion/import rejection exits Node non-zero | wrapper has no catch or exit override | source-level equivalent; failure branch not freshly reproduced |

The failure-propagation behavior is structurally preserved by ESM evaluation, but a direct FAIL and wrapper execution of that same failing condition were not both available in this run. This limits the operational conclusion to `UNPROVEN`.

## PROCESS TREE DIFFERENCES

Both instrumented PASS invocations observed:

- one parent `node.exe`;
- three Electron main processes, one per canonical attempt;
- three GPU subprocesses;
- three network utility subprocesses;
- three renderer subprocesses;
- no crashpad process observed during polling.

The Electron executable was the same:

`C:\Dev\Nodus\apps\desktop\node_modules\electron\dist\electron.exe`

The Electron main command shape was the same:

`electron.exe C:\Dev\Nodus\apps\desktop --user-data-dir=<fresh-profile>`

GPU, renderer, and utility roles and feature lists matched. Expected volatile differences were process IDs, temporary profile suffixes, handles, launch ticks, salts, and trace UUIDs. The parent Node command line differed only by direct versus wrapper entrypoint.

This comparison proves equivalence after Electron spawn only for successful runs. It does not satisfy the requested direct-FAIL versus wrapper-PASS comparison because no direct failure occurred during capture.

## GPU POLICY

**VALID for the wrapper implementation and observed launches.**

The wrapper:

- does not call `disableHardwareAcceleration()`;
- adds no `--disable-gpu`, `--disable-gpu-compositing`, or `--disable-software-rasterizer` flag;
- does not configure ANGLE or SwiftShader;
- does not alter Chromium feature flags;
- does not alter sandbox mode;
- does not alter software rasterization;
- does not filter or suppress GPU stderr.

The existing regression protection passed:

`node --test apps/desktop/scripts/ev12-native-gpu-policy.test.mjs` — 1 test passed, 0 failed.

Diagnostic-only GPU-disabled cases remain isolated in `diagnose-ev12-native-startup.mjs` and are not used by the wrapper or canonical smoke.

## PRODUCT CHANGES

None.

No production code, Electron startup configuration, GPU policy, preload, renderer, or application behavior was changed by this validity audit.

## HARNESS CHANGES

No canonical harness change was adopted.

The existing one-line neutral wrapper remains diagnostic-only. A read-only process-tree capture helper and this evidence set were added for the audit. Because `VALIDITY` is not `YES`, package scripts and the canonical `smoke-ev1.mjs` were not redirected through the wrapper, and no formal launcher tests were added.

## KNOWN HOST INTERACTION

Earlier evidence showed a strong association between direct Node entrypoint identity and the native failure. The fresh direct 3/3 PASS means that association is not stable across the current host state. An intermittent host/runtime interaction remains plausible, but its exact component and selector are still unproven.

The successful runs in both modes also preserve intermittent Chromium GPU-state stderr. This does not equal the historical `0xC0000135` subprocess termination, but it is a remaining observation relevant to host stability.

## WHY THIS IS NOT YET A VALID CERTIFICATION PATH

The wrapper preserves the canonical smoke logic and does not mask GPU behavior. Nevertheless, formal adoption as a **VALID HOST-COMPATIBILITY LAUNCHER** requires evidence that it reliably avoids a reproducible parent-entrypoint-specific host failure. That differential did not reproduce: direct and wrapper both passed.

Adopting the wrapper now would assign causal and certification significance to a mechanism whose operational advantage is unproven. Therefore the wrapper is not promoted, EV12 certification is not resumed, and EV12 remains **FAIL / PENDING CERTIFICATION**.

## STOP BOUNDARY

- Permission Center certification: not executed
- Recovery certification: not executed
- Import/Export certification: not executed
- Native performance: not executed
- UX re-audit: not executed
- EV12 final regression: not executed
- EV13 started: NO
- EV14 started: NO
