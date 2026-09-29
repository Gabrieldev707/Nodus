# EV12 EBUSY Differential Diagnosis

## Phase A — exact delete contract (before synthetic experiments)

- API: asynchronous `node:fs/promises.rm` in `removeControlledFixtureWithDiagnostic`, called from the `finally` block of `runSingleNonClassificatoryNativeValidation` in `apps/desktop/scripts/ev12-performance-validity-native.mjs`.
- Arguments: the controlled `state.temporaryRoot`, `{ recursive: true, force: true }`. `maxRetries` and `retryDelay` are omitted. The executable runtime is Node `v24.17.0` on Windows.
- Target of the latest failure: `C:\Users\gabriel\AppData\Local\Temp\nodus-ev12-permission-ui-WGPtXO`; the error reports `rmdir` of its child `primary`. The parent was still present afterward. The error message does not show the internal order of file operations within `primary`.
- Call stack at source level: native validator `finally` → `removeControlledFixtureWithDiagnostic` → `fs.promises.rm` → Node/Windows recursive removal. The serialized cleanup error contains a stack headline but no deeper Node internal frames.
- Harness process cwd: `C:\Dev\Nodus`. Electron was launched with cwd equal to the controlled `primary` directory. Child process cwd values were not captured directly; parent/child command lines and PIDs were captured at launch.
- At the failed removal, the observed Electron main process had signal `SIGTERM`, no numeric exit code, and CDP had connected. The scenario had completed. Known launch-time renderer/GPU/utility PIDs were recorded; none appeared in the later diagnostic process inventory.
- The harness-owned fixture seeder closes its database after preparation. The native app's production `before-quit` path performs asynchronous `core.stop()`. The evidence does not establish completion of that shutdown before `SIGTERM`.
- Exact fixture tree immediately before removal: `NOT_CAPTURED` by the consumed identity. The post-EBUSY tree and 41 registered files are preserved in the diagnostic evidence.

Node documents that `force` ignores a missing path; it does not suppress `EBUSY`. With `recursive: true`, `maxRetries` can retry `EBUSY`, `EMFILE`, `ENFILE`, `ENOTEMPTY`, or `EPERM` with linear backoff; its default is `0`. This is analysis only, not authorization to change retry behavior. Source: [Node file-system API](https://nodejs.org/download/release/latest-jod/docs/api/fs.html#fspromisesrmpath-options).

## Synthetic differential matrix

Evidence: `docs/evidence/ev12/ebusy-differential-diagnosis/synthetic-matrix-2026-09-20T06-58-48.152Z.json`. The script used Node `v24.17.0` and the exact asynchronous `fs.promises.rm(root, { recursive: true, force: true })` primitive. Each case used an isolated synthetic directory under the OS temp path; its cleanup after releasing the synthetic resource passed. The historical `WGPtXO` fixture was read only for two copied-tree cases.

| Case | Condition | Delete result |
| --- | --- | --- |
| 1 | Baseline | PASS |
| 2 | Open Node file handle | PASS |
| 3 | Active write stream | PASS |
| 4 | Live child with `primary` cwd | `EBUSY`, errno `-4082`, `rmdir <root>/primary` |
| 5 | Disposable subprocess with its own `primary` cwd | Same directory-level signature |
| 6 | SQLite database open | `EBUSY`, errno `-4082`, `unlink <root>/primary/synthetic.sqlite` |
| 7 | SQLite database closed | PASS |
| 8A | SQLite WAL/SHM open | `EBUSY`, errno `-4082`, `unlink` of SQLite file; the selected file varied between matrix runs |
| 8B | SQLite WAL/SHM closed | PASS |
| 9 | Active file watcher | PASS |
| 10 | Active readdir/stat | PASS |
| 11 | Restart Manager probe completed before removal | PASS |
| 12 | Export-like stream after write callback | PASS |
| 13 | Copy of controlled historical fixture tree, no holding process | PASS |
| 14 | Copy of that tree with a child cwd in `primary` | `EBUSY`, errno `-4082`, `rmdir <root>/primary` |

The child-cwd cases reproduce the historical error's code, errno, syscall and relative target (`primary`). Restart Manager returned `NO_OWNER` in these cases, including the copied fixture with 41 registered files. This establishes a sufficient synthetic cause and a limitation of the file-registration probe for directory cwd ownership. It does **not** identify a process that held the native fixture in the historical run. In contrast, the open SQLite cases failed at file `unlink`; Restart Manager identified the synthetic Node PID. The synthetic file-handle, stream, watcher and query results describe only those exact synthetic conditions, not all possible Windows handle modes.

## Passive native instrumentation and target decomposition

The changed test-only harness records `PRE_DELETE_STATE.json` before the single removal call. On `EBUSY`, it would record `POST_EBUSY_STATE.json` and `STATE_DIFF.json` before invoking the existing Restart Manager probe. Each tree is sorted and contains path, type, size and modification time; symlinks are not traversed. It also records harness cwd, configured Electron launch cwd, known PIDs and process inventory. Snapshot failures remain separate from the original cleanup error. No cleanup retry was added.

The one native execution of this identity passed, so no post-EBUSY snapshot was applicable. Its pre-delete tree had 64 entries: `primary`, `canonical-export.nodus`, `nodus.sqlite`, `nodus.sqlite-wal`, `nodus.sqlite-shm`, `profile` and `workspace` among them. The harness cwd was `C:\Dev\Nodus`; configured Electron launch cwd was the new controlled `primary`; actual Electron child cwd was `UNKNOWN`. The scoped Electron inventory at removal was empty. Deleting this whole fixture passed. The historical failure had `rmdir primary` and 41 residual files after the attempted removal, but lacked a pre-delete tree. Therefore a precise historical tree diff and handle owner cannot be reconstructed. The copied historical tree's successful deletion without a holding process rules out the static tree alone as a sufficient cause.

## Retry and owner decision

`recursive: true` enables Node's optional retry facility for `EBUSY`, but `maxRetries` was omitted and therefore zero. `force: true` only addresses a missing path. A bounded retry is **not justified** by this evidence: the synthetic cwd cases resolve only after release of the owning process, and no native owner or transient release interval was proven. The harness retained one removal attempt and zero retries. Root cause of the historical native `EBUSY`: **UNPROVEN**. Proven synthetic sufficient condition: a live cwd reference to `primary`. Product defect versus test-only lifecycle versus external transient: **UNCLASSIFIED**.

## Frozen identity, execution and formal result

- Diagnostic identity `49b4bda07fc386daa9eb5cbb026c68aa0c83f54284989914e8e065ec466bae2b` (28 files); one native execution, zero retries. Previous `ff3783384a200ef97b0a4c7959f1d826c049a4ccf664b62e737ba118c8e9cc81` remains historically failed and consumed.
- Preflight: 18 focused tests, 107 regression tests, ESLint on changed JS, desktop typecheck all passed. Product `54271f6052c0e69f2fec5a1f820a4b334ed986db56b49cf06b21e2d42b51a4b0`; build `86a0d036aba74f2434a6fc807289fdb140c1b6d261a336f582f550e096d77616`; fixture `9bad1b5c01d7b8cabde53fe1864cac24ab509b9fab73ca4e8afb7160b591a960`; launcher `ff0945a78184177f7054731a6191b87722fd07d4022b4903c7baa3a4a1cb9334`; oracle `cc9cd59e691a98c48e8816ad7002bf87328a892a3f43215bfc22b0d44f8012e4`.
- Native source: `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-20T07-06-13.392Z/`. Aggregate gate `PASS`, reasons `[]`; native non-classificatory `PASS`, `nativeRunsExecuted=1`, `retryCount=0`, `PRIMARY_ERROR=null`, `cleanupResult=PASS`, `cleanupCount=1`, `fixtureRemoved=true`, residual scoped Electron process count `0`. Composite oracle, collector, counters, GPU and host checks passed. No classificatory benchmark was run.
- Loop: one diagnostic instrumentation identity, one native execution, zero causal repairs, zero retries. Product, build, fixture, launcher, oracle, GPU policy, protocol and thresholds were not changed in this loop. The successful run establishes harness validity for this identity; it does not retrospectively reclassify earlier failed runs or prove their EBUSY owner.

**Final formal state:** EV12 performance harness validity `PASS` for this identity. EV12 overall `FAIL / PENDING CERTIFICATION` because the classificatory EV12 benchmark has not run. EV13 and EV14 remain `NOT STARTED`. Stop at harness certification; no benchmark or next EV was initiated.
