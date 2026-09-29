# EV12 Fixture Handle Owner Diagnostic

## Status

`STOP / OWNER UNPROVEN AFTER CAPTURE`

EV12 remains `FAIL / PENDING CERTIFICATION`; EV13 and EV14 remain `NOT STARTED`.
Classificatory native performance was not started.

## Diagnostic design

The frozen test-only validator makes one recursive fixture removal attempt. If that attempt
throws `EBUSY`, it preserves the original cleanup error, writes an initial durable snapshot,
and invokes a local Windows Restart Manager probe before any further destructive action.
There is no delete retry, sleep, cleanup suppression, production change, or launcher change.

The probe registers the remaining fixture files with `RmRegisterResources` and obtains
processes using those files through `RmGetList`. It also records a process inventory for
known Electron and harness PIDs and processes whose command line mentions the controlled
fixture. The Restart Manager file-user result does not establish an owner of the directory
itself or its cwd reference. Unknown fields remain `UNKNOWN`; an absent owner is never
inferred from process timing.

Windows API references: [RmRegisterResources](https://learn.microsoft.com/en-us/windows/win32/api/restartmanager/nf-restartmanager-rmregisterresources), [RmGetList](https://learn.microsoft.com/en-us/windows/win32/api/restartmanager/nf-restartmanager-rmgetlist).

## Automated evidence and identity

- TDD RED: `14/17 PASS`, three expected failures because the diagnostic helpers were absent.
- TDD GREEN: `17/17 PASS`.
- Focused tests: `56/56 PASS`.
- Relevant regression: `106/106 PASS`.
- Lint and desktop typecheck: `PASS`.
- A controlled open-file probe returned the correct holding Node PID from Restart Manager.
- Old harness SHA-256: `41c6ef2d89e24a0f1465ff98df68a31e7e371bfe26f9efe452e0541e65fd0009`.
- New diagnostic harness SHA-256: `ff3783384a200ef97b0a4c7959f1d826c049a4ccf664b62e737ba118c8e9cc81` (27 manifest participants).
- Fixture, product, build, launcher, oracle, thresholds, and GPU policy matched the prior frozen identities at preflight.

Manifest and preflight: `docs/evidence/ev12/fixture-handle-owner-diagnostic/diagnostic-2026-09-20T06-01-14Z/`.

## Single native diagnostic execution

The new identity consumed exactly one non-classificatory Electron execution, with zero
retries. Process creation, CDP, composite oracle, controlled fixture, structural permission
request, real `ALLOW_ONCE`, export continuation and completion, collector, counters, GPU,
and host checks passed. The validator again returned `FAIL / CLEANUP_INVALID` because
recursive removal of the controlled `primary` directory returned `EBUSY`. `PRIMARY_ERROR`
remained `null`; `CLEANUP_ERROR` retained the original `EBUSY`. The Electron signal was
`SIGTERM`, the exit code was `NOT_OBSERVED`, and the scoped postflight Electron residual
count was zero.

The snapshot was created 17 ms after the recorded cleanup error timestamp. Restart Manager
successfully registered 41 remaining fixture files and returned `NO_OWNER`. Its process
inventory contained the validator Node process and the diagnostic PowerShell process, but
none of the known Electron PIDs. There was no diagnostic tool error. The snapshot therefore
records `LOCK_OWNER_PID=UNKNOWN`, `OWNER_CLASSIFICATION=UNKNOWN`, and
`OWNER_CONFIDENCE=UNKNOWN`. This does not prove whether the original lock was a transient
Electron descendant, directory cwd/reference, SQLite resource, or external handle.

Native evidence: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T06-02-14.758Z/`.

## Consolidated loop result

- `LOOP_ITERATIONS = 1` diagnostic iteration; `REPAIR_ITERATIONS = 0`.
- `HARNESS_IDENTITIES_CREATED = 1`; `NATIVE_EXECUTIONS = 1` in this authorization.
- `ROOT_CAUSES_FOUND = 0`; `REPAIRS_APPLIED = 0`.
- `FINAL_HARNESS_SHA256 = ff3783384a200ef97b0a4c7959f1d826c049a4ccf664b62e737ba118c8e9cc81`.
- `FINAL_VALIDITY_STATUS = FAIL`.
- `PRODUCTION_CHANGED = false`; `SPEC_CHANGED = false`; `THRESHOLDS_CHANGED = false`;
  `LAUNCHER_CHANGED = false`; `ORACLE_CHANGED = false`; `GPU_POLICY_CHANGED = false`.
- `CLASSIFICATORY_BENCHMARK_STARTED = false`.
- `EV12_STATUS = FAIL / PENDING CERTIFICATION`; `EV13_STATUS = NOT STARTED`;
  `EV14_STATUS = NOT STARTED`.

`NEXT_ALLOWED_ACTION: STOP — the owner remains UNPROVEN after the authorized capture. No
speculative repair or second native validation under this identity.`
