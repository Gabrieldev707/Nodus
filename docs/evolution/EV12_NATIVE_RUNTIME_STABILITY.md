# EV12 Native Runtime Stability Gate

## Final classification

**E. `QUALIFICATION_INCONCLUSIVE = STOP`**

`EV12 = FAIL / PENDING CERTIFICATION`  
`EV13 = NOT STARTED`  
`EV14 = NOT STARTED`

No performance remediation, Permission Center/Pending optimization, Activity rerun, classificatory performance sample, Revision 1 change, threshold change, launcher/GPU workaround, dependency repair, commit, push, or deploy occurred.

## Frozen identities

The native matrix executed under frozen execution identity `6d037385ad06f633b2e1b6490d08907f2e819b6de855694ee94a37afeee1f84c`:

| Identity | SHA-256 / value |
| --- | --- |
| Source | `614e85e08b7dbe67ea674ba75ebe8591cb8190e211beb790369a79357eae3bd4` |
| Production | `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b` |
| Build | `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e` |
| Qualification harness | `709bc610a4f020e191b06540a57fc0a0525836b6a20672d1781aacd628a109f1` |
| Electron runtime package | `741dca04d511aa9827854050da0aaada105e53f498384a269c77b4f571eff66d` |
| Electron executable | `07b043bf9b0a0ac14a82fac0b612b7b7ed13cde727d706d74e41a45278ab51f1` |
| Node runtime | `12081cd9459af0491ec5e1e7634d085426bf7f4ea17a870eef1b72ef4929a099` (`v24.17.0`) |
| Launcher | `8deafe7f72326a431455990cf960c7e256db9b969c6d50a57efba2fd78069aa5` |
| Composite oracle | `0030e387afaf22ed36a347f3d843e80bd85dd185c0e6973f881faafd183473a7` |
| Performance fixture | `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960` |
| Executed minimal fixture | `5a013d48bae0963845e08a43d93bcf920cbf6bba375e18e4d129e359f0268a24` |

GPU policy was `PRODUCT_DEFAULT`; instrumentation was `RENDERER_CDP_ONLY`; no workaround flag or `disableHardwareAcceleration()` was used. Revision 1 remained `INPUT_DISPATCH -> REQUIRED_VISIBLE_STATE` with thresholds Permission Center `250 ms`, Pending Request `250 ms`, and Activity after recovery `500 ms`.

The last successful native execution identity remains harness `971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780`. Post-report aggregate `a4c0ee678bcf632240b130712e71fc5c980e683ecbf2664a7b46a4182442ff12` had no native execution claimed under it.

After the matrix exposed the missing minimal-app manifest, test infrastructure was repaired and regression-covered. The resulting future-only identity is `0f9acf54b65eef6f58dae7f5997dae60c4561d19b2cfe751690dcba4542e3780`, harness `1b007e926c94bf71159e04fc389315be0a8811e5c754ba2012b16a3d73f5b25e`. No native execution is claimed under that identity.

## Historical inventory and correlation

The exhaustive launch-level reconstruction is in `docs/evidence/ev12/native-runtime-stability/historical-inventory.md`. It records 39 preserved failing launches and the intervening/later successful series, including 20/20 clean GPU-characterization launches, five lifecycle-successful canonical starts, the functional acceptance PASS, the Revision 1 recovered native validation, and twelve valid startup/measurement attempts.

The fail/pass history proves that the runtime was not persistently broken. It does not identify a deterministic executable, package, build, CWD, PATH, CDP, GPU, fixture, launcher, oracle, timing, or host-state difference that explains every failure. Historical `0xC0000135` remains preserved and its exact cause remains unproven.

## Static dependency inspection and Windows event evidence

- Electron executable and seven checked runtime payload files were present and hashed.
- `where.exe` resolved `vcruntime140.dll`, `vcruntime140_1.dll`, `msvcp140.dll`, `D3DCompiler_47.dll`, `dxgi.dll`, and `d3d11.dll` on the current search path.
- No installed static import enumerator was available; only `sxstrace.exe` was discovered. The presence checks do not prove which DLL Electron failed to load historically.
- Electron's executable reported `NotSigned`; this is recorded but does not prove corruption or a loader failure.
- The read-only Application/Error Reporting/SideBySide query returned zero matching Electron/loader events for the retained interval.
- No DLL was downloaded/copied, PATH was not modified, and Windows/Electron was not repaired or replaced.

Therefore `MISSING_COMPONENT = UNPROVEN`; no hard static runtime failure was established.

## Minimal Electron matrix

Five independent launches executed; no internal retry occurred. All five created an Electron main process, emitted no `0xC0000135`, exposed no CDP endpoint within 60 seconds, never reached the minimal READY oracle, and left zero scoped Electron processes after parent cleanup. Immediate fixture removal recorded `EBUSY` in every run; the five exact temporary directories were later removed in a separate, validated postflight cleanup without rewriting the original evidence.

The runner initially emitted state B from those observations. Postflight validation then proved that the frozen minimal-control directory contained `main.cjs` and `index.html` but no `package.json`; Electron was never proven to select or execute `main.cjs`. Consequently all five observations are **harness-invalid**, the preliminary B result is **nonauthoritative**, and they cannot prove host/Electron instability.

## Nodus startup matrix

Not entered. The contractual prerequisite—minimal Electron 5/5 PASS—was not met. Nodus native startup launches executed: `0`.

## Protocol-deviation audit and STOP guard

The six prior post-dispatch probe directories were audited individually in the historical inventory. Five complete diagnostic artifacts are retainable only as non-classificatory diagnostic evidence; the incomplete raw-only probe is nonauthoritative. None reached a performance metric or changed production. The additional launches after the first prior STOP remain an `OPERATIONAL_PROTOCOL_DEVIATION`.

The new pure STOP-policy state machine and tests enforce explicit qualification mode, unique run IDs, zero retries, exactly five authorized launches per entered matrix, conditional Nodus entry, and rejection of every launch after a terminal decision. A new executable-fixture regression now requires the minimal control's `package.json` and `main.cjs`, preventing recurrence of this specific harness defect.

## Automated gates

Final post-repair automated results:

- native harness, runtime qualification, STOP policy, Path Safety regression, and frozen validator subset: **129/129 PASS**;
- desktop typecheck: **PASS**;
- authoritative scoped lint: **PASS**, zero warnings;
- desktop build and artifact verification: **PASS**.

Automated PASS does not retroactively validate the five already executed native controls.

## Root cause and confidence

- Historical `0xC0000135`: `ROOT_CAUSE = UNPROVEN`, confidence high that the code denotes `STATUS_DLL_NOT_FOUND`, low for any exact component or actor.
- Current qualification failure: invalid minimal-control packaging in the executed frozen harness, confidence high.
- Current host/Electron stability: unproven because the control matrix had zero valid samples.
- Nodus-specific instability: not evaluated in this round.

## Next allowed action

**STOP.** Do not resume Permission/Pending performance work automatically.

The minimum next action requires new explicit recovery authorization: freeze the repaired identity, run exactly five valid minimal controls, and enter five Nodus startup qualifications only if the minimal matrix is 5/5 PASS. No repair, rerun, or performance benchmark is authorized by this report.

---

## Qualification rerun with validated fixture — 2026-09-22

This section is additive. The original five minimal controls above remain non-authoritative, their preliminary State B remains invalidated, and their original EBUSY cleanup results remain preserved separately. Nothing in this rerun reclassifies that history.

### Rerun classification

**E. `QUALIFICATION_INCONCLUSIVE = STOP`**

The frozen runner emitted a preliminary State A after ten `READY` observations. Final independent review invalidated that promotion: every worker artifact records `EXIT_CODE = null`, while the launcher may force termination and the recovery harness records cleanup PASS without requiring an observed clean process exit. Therefore `CLEAN_SHUTDOWN` is not proven and the first minimal execution is INVALID, not PASS or runtime FAIL.

`EV12 = FAIL / PENDING CERTIFICATION`  
`EV13 = NOT STARTED`  
`EV14 = NOT STARTED`

Historical `0xC0000135` remains **PRESERVED**. Its exact root cause remains **UNPROVEN**.

### Fixture authority and frozen identity

- Required fixture structure (`package.json`, `main.cjs`, `index.html`): **PASS**.
- `PACKAGE_MAIN = main.cjs`; resolved entrypoint exists: **PASS**.
- Fixture-owned `EV12_MINIMAL_MAIN_CJS_EXECUTED` marker design and behavioral regression: **PASS**.
- Production changed: **false**.
- Revision 1 semantics and thresholds: **unchanged**.
- Frozen execution identity: `5796a88b11f68190d2b3ba62888999e4871d559704eb74c89003c27c96ca48f1`.
- Source identity: `10292cb2877253c95f9ae7fcf81de421a2a69708d526b2c9017a0e89fa14266d`.
- Qualification harness: `51894fff15b365d140877fe12c641a6aa5cfdf15692545d51a14fcdfbebdfd46`.
- Minimal fixture: `78b1bf537d19a770837b9b0f4d8853545aa979099816eef3374feec3279ef58b`.
- Production: `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b`.
- Build: `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e`.
- Electron runtime: `741dca04d511aa9827854050da0aaada105e53f498384a269c77b4f571eff66d`.
- Node runtime: `12081cd9459af0491ec5e1e7634d085426bf7f4ea17a870eef1b72ef4929a099`.
- Launcher: `8deafe7f72326a431455990cf960c7e256db9b969c6d50a57efba2fd78069aa5`.
- Oracle: `0030e387afaf22ed36a347f3d843e80bd85dd185c0e6973f881faafd183473a7`.
- GPU policy: `PRODUCT_DEFAULT`, renderer CDP instrumentation only, no workaround flags.

The post-preflight and post-matrix execution identities matched the freeze exactly.

### Automated preflight

- EV12 runtime, STOP-policy, native-harness, Path Safety, fixture, observability, and frozen-validator tests: **153/153 PASS**.
- Desktop typecheck: **PASS**.
- Authoritative scoped lint: **PASS**, zero warnings.
- Desktop build and Electron/CommonJS preload/renderer/CSP verification: **PASS**.
- Read-only static inspection: no hard runtime failure proved; `MISSING_COMPONENT = UNPROVEN`.

### Minimal Electron executions

Five independent controls executed under the same frozen identity, with no retry or replacement. All five proved the fixture-owned `main.cjs` marker, process creation, expected Electron executable/runtime and fixture identities, CDP connection, readiness, renderer response, product-default GPU lifecycle, fixture removal, host sanity before/after, and zero material residual Electron processes. There were zero `0xC0000135` / `STATUS_DLL_NOT_FOUND` observations.

However, all five record `EXIT_CODE = null`; none proves clean native termination. The first control is therefore **INVALID: `CLEAN_SHUTDOWN_NOT_PROVEN`**. The matrix became `QUALIFICATION_INCONCLUSIVE` at that point. Minimal runs 2–5 are preserved but invalid as post-STOP certification evidence.

### Nodus startup executions

The frozen runner incorrectly treated the five minimal `READY` observations as valid passes and entered Nodus. Five Nodus starts then observed the expected executable/build identity, CDP endpoint and connection, composite oracle, responsive renderer, preload presence, app shell presence, product-default GPU lifecycle, fixture removal, host sanity before/after, and zero material residual Electron processes; there were zero observed `0xC0000135` events.

All five Nodus executions occurred after the normative STOP required by minimal run 1 and are **INVALID_POST_STOP_EXECUTION** as certification evidence. They remain preserved as diagnostic observations only. Their `EXIT_CODE = null` values independently fail to prove clean shutdown.

### Cleanup, STOP, and scope

All ten original cleanup results are preserved. All ten temporary roots were absent at postflight, and the final read-only process query found zero scoped residual Electron processes. Those facts prove cleanup and absence of material orphans, not clean native exit. The runner performed zero retries and zero replacements, but executed nine additional native probes after the STOP that should have followed minimal run 1. `PROTOCOL_VIOLATION = true`; those nine executions are non-certificatory, and no further native probe was performed after final adjudication.

Independent review also found that failed automated preflight did not prevent `runAttempt` in the frozen runner. A post-execution test/certification-only correction now blocks launches when preflight or identity checks fail and requires observed clean exit before classifying a run as valid. This correction has current execution identity `782a2c270829579d6e4e2d36f75bfed0e6e31055fb7472a422a53b7820a2c0b2`, claims **no native execution**, and does not rewrite the frozen matrix identity or raw evidence. Production, build, launcher, oracle, and minimal fixture remain unchanged.

Performance executions: **0**. No production, Permission Center, Pending Request, Activity, Revision 1, threshold, GPU, launcher, DLL, PATH, Windows, or Electron change occurred. No commit, push, or deploy occurred.

The complete additive evidence is under `docs/evidence/ev12/native-runtime-stability/qualification-rerun/`, including fixture authority, identities, preflight, static inspection, all ten raw and normalized runs, cleanup, STOP policy, and final classification.

### Next allowed action

**STOP.** No further native probe or performance work is authorized. A future qualification requires new explicit authorization and a harness that observes clean Electron termination before permitting the next launch.

---

## Exit-observability final qualification attempt — 2026-09-22

This section is additive. Both previous inconclusive qualification attempts, their raw artifacts, the preserved-but-invalidated raw State A, and all post-STOP diagnostic classifications remain unchanged.

### Final classification

**E. `QUALIFICATION_INCONCLUSIVE = STOP`**

The narrowest proven blocking boundary is the mandatory authoritative scoped lint gate. The static audit and behavioral tests validated the corrected exit observer, but the automated preflight did not fully pass. Consequently the protocol authorized zero native executions: the non-classificatory canary, all five minimal controls, and all five Nodus starts are `NOT_EXECUTED_DUE_TO_STOP`.

`EV12 = FAIL / PENDING CERTIFICATION`  
`EV13 = NOT STARTED`  
`EV14 = NOT STARTED`

### Exit-observability correction and audit

The certification launcher now attaches a Node child-process `exit` listener immediately after `spawn()`, persists exit code and signal separately, and awaits that event after requesting the existing window-close lifecycle. `CLEAN_SHUTDOWN_PROVEN` requires an actual close request followed by an observed integer exit code `0`, with no signal, timeout, forced termination, prior spontaneous exit, or request error. Cleanup remains independent and cannot imply clean exit.

Independent read-only review found and, before preflight, verified corrections for two Important issues: a pre-request `exit(0)` could previously be mistaken for requested clean shutdown, and the post-canary freeze would not have been durable before the first matrix launch. Both now have behavioral regression coverage; the canary result and frozen identity callbacks are awaited before any classificatory attempt. The review found no remaining Important/Critical regression in those corrections. No production, Revision 1, threshold, GPU policy, dependency, product launcher, Windows, DLL, or PATH change was made.

### Automated preflight and STOP

- Twenty scoped EV12 test files: **168/168 PASS**.
- Desktop typecheck: **PASS**.
- Authoritative scoped lint over the six changed certification files: **FAIL**, six `no-undef` errors and zero warnings (`document`/`window`, `URL`, and `queueMicrotask`).
- Build: **NOT EXECUTED DUE TO STOP**.
- Native canary: **NOT EXECUTED DUE TO STOP**.
- Minimal matrix: **0/5 executed**.
- Nodus matrix: **0/5 executed**.
- Performance executions: **0**.
- Final read-only scoped process query: **0 residual Electron processes**.
- Protocol violation: **false**; retries, replacements, and post-STOP probes: **0**.

The lint failure was not repaired automatically after the normative preflight STOP. Historical `0xC0000135` remains preserved, and its exact root cause remains unproven.

Complete evidence for this attempt is under `docs/evidence/ev12/native-runtime-stability/exit-observability-final-qualification/`.

### Next allowed action

**STOP.** New explicit recovery authorization is required before correcting the lint boundary, rerunning the complete automated preflight, or attempting the single native canary. No performance work is authorized.

---

## Narrow lint repair and resumed qualification — 2026-09-22/23

This section is additive. It does not rewrite either prior inconclusive attempt, the preserved-but-invalidated raw State A, or any post-STOP diagnostic classification.

### Final classification

**E. `QUALIFICATION_INCONCLUSIVE = STOP`**

The six-error lint boundary was repaired and the complete automated preflight passed. The single authorized non-classificatory minimal-Electron canary then failed the exit-observability validity requirement. The executable STOP policy prevented every classificatory minimal and Nodus launch.

`EV12 = FAIL / PENDING CERTIFICATION`  
`EV13 = NOT STARTED`  
`EV14 = NOT STARTED`

### Narrow lint repair

The reproduced six `no-undef` errors were all valid execution-context globals: three `document` references and one `window` reference inside a function serialized to Chromium by `page.evaluate`, plus Node test globals `URL` and `queueMicrotask`. Following the repository's existing convention, the only repair was to add narrow file-level `/* global ... */` declarations in the three affected certification/test files. No rule was disabled, no broad suppression was added, and runtime behavior did not change.

Authoritative scoped lint moved from six errors/zero warnings to zero errors/zero warnings.

### Complete automated preflight

- Twenty EV12 test files: **168/168 PASS**.
- Desktop typecheck: **PASS**.
- Authoritative scoped lint: **PASS**, zero errors and zero warnings.
- Desktop build and Electron main/CommonJS preload/renderer/CSP verification: **PASS**.
- Performance executions: **0**.

### Frozen canary identity

The exact pre-canary execution identity was `50b3dbe33034893bddea1500e07f9c62ab113544a4ee2fd1e8c949411d44d433`, and it matched the identity captured for the canary. Qualification harness identity was `bf6caa099a8c65c6ca805003a1e4d45c3ab47fe0bc51a2e99c37873de1ffd9e6`.

Production remained `b58422caed98c67cf67642abe873a16514cfce4b0a790a252a5919b04eb4883b`; build remained `f905ecb2cfffb2735a9f87f1c598c50f8feb42b0f67917c07bb31930b05d0c9e`. Electron runtime, Node runtime, minimal fixture, Nodus fixture, launcher, oracle, product-default GPU policy, Revision 1 semantics, and thresholds were recorded in `pre-canary-frozen-identity.json`. No production or product-launcher change occurred.

### Single native canary and STOP

Exactly one non-classificatory minimal-Electron canary executed. It proved the expected Electron runtime and minimal fixture, fixture-owned `main.cjs`, CDP connection, READY, responsive renderer, product-default GPU lifecycle, shutdown request, fixture removal, cleanup PASS, host sanity before/after, and zero material residual Electron processes. It observed no `0xC0000135`.

It did **not** prove clean shutdown. After the shutdown request, no exit code was observed within the bounded timeout. Cleanup then forced termination and the real child-process exit event reported `EXIT_CODE = null`, `SIGNAL = SIGTERM`. Therefore:

- `PROCESS_EXIT_EVENT_OBSERVED = true`;
- `EXIT_CODE_OBSERVED = false`;
- `EXIT_OBSERVATION_TIMEOUT = true`;
- `FORCED_TERMINATION = true`;
- `CLEAN_SHUTDOWN_PROVEN = false`;
- canary status: **INVALID**, failure signal `EXIT_CODE_NOT_PROVEN`.

The canary triggered immediate normative STOP. Minimal matrix executions: **0/5**. Nodus matrix executions: **0/5**. All ten planned runs are `NOT_EXECUTED_DUE_TO_STOP`. Retries, replacements, and post-STOP probes: **0**. Protocol violation: **false**. Final read-only query: **0 scoped residual Electron processes**.

Historical `0xC0000135` remains preserved and its exact root cause remains unproven. The canary did not reproduce it, but that does not reclassify history.

Complete additive evidence is under `docs/evidence/ev12/native-runtime-stability/exit-observability-final-qualification/lint-repair-resume-2026-09-22T21-35-42.615Z/`.

### Next allowed action

**STOP.** The narrowest proven blocker is the minimal Electron graceful-shutdown/exit-code boundary. This authorization does not permit another repair loop or another native launch. A new explicit authorization is required before investigating or changing that boundary and before any later canary. No performance work is authorized.
