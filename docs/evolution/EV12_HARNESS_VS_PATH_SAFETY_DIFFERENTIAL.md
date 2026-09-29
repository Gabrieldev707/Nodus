# EV12 Harness-Validity vs Path-Safety Startup Differential

## Formal state

- EV12: `FAIL / PENDING CERTIFICATION`
- EV13: `NOT STARTED`
- EV14: `NOT STARTED`
- Harness Validity: `PASS`, non-classificatory
- Path Safety: `UNPROVEN`
- New Electron launches performed by this differential: `0`

## Required classification

**D. HARNESS IMPLEMENTATION DIFFERENTIAL CAUSAL**

This classification is causal only for the apparent contrast “Harness Validity PASS vs Path Safety startup STOP.” Harness Validity did not launch Electron. It validated fixture hashes, thresholds, sampling rules, evidence schema, source/build identities, and a constructed launch specification. Path Safety was the first of the two entrypoints to execute that specification.

This finding does **not** identify why the GPU child exited with `0xC0000135`. The GPU/DLL root cause remains `UNPROVEN`.

## Answer: what differed before `electron.exe` was created?

On side A, `electron.exe` was never created.

`validate-ev12-performance-harness.mjs` constructs a configuration whose path is explicitly named `nonexecuted-launch-fixture`, converts it into a CDP launch spec, validates the spec as data, writes the validity result, and exits. There is no call to `launchEv12ViaCdp()` in this entrypoint. See lines 114–115 and 140–159.

On side B, the path-safety entrypoint:

1. created a fresh temporary root;
2. validated and seeded the canonical fixture into SQLite;
3. opened Core and serialized the base bundle;
4. generated the malicious-case manifest;
5. called `launchEv12ViaCdp()` at line 58.

The helper then called Node `spawn()` at `ev12-cdp-launch.mjs:19`.

Therefore A is not a known-good Electron launch. It is a known-good static/non-classificatory tooling-validity gate.

## Structured comparison

| Dimension | A — Harness Validity | B — Path Safety |
|---|---|---|
| Parent entrypoint | `validate-ev12-performance-harness.mjs` | `acceptance-ev12-path-safety.mjs` |
| Parent runtime | Node v24.17.0 x64; exact historical executable inferred as `C:\nvm4w\nodejs\node.exe` | Same host/toolchain inference |
| Electron version declared/used | 44.2.0 declared | 44.2.0 used |
| Electron launch helper | Imported, not called | Called |
| `electron.exe` created | No | Yes, PID 15352 |
| Child-process API for Electron | Not applicable | `child_process.spawn` |
| Shell | Not applicable | `false` |
| Detached | Not applicable | `false` |
| `windowsHide` | Not applicable | `true` |
| stdio | Not applicable | Default pipes |
| Effective cwd | Not applicable | Fresh temporary `...\nodus-ev12-export-import-hTMmFu\primary` |
| Effective env | Not applicable; the `{}` belongs only to an unexecuted spec | Inherited parent env plus Nodus fixture paths; `ELECTRON_RUN_AS_NODE` removed |
| Electron args | Declared only | `--remote-debugging-port=0`, desktop entrypoint, fresh `--user-data-dir` |
| userData/profile | Neither created | Fresh temporary profile |
| Renderer target | None | Built `dist/index.html`; load reported `ERR_FAILED` after GPU exits |
| Preload | None loaded | Normal built CommonJS preload |
| CDP | None | Endpoint announced; websocket connected, then disconnected 1006 |
| Timeout | None for Electron | 60,000 ms |
| READY | Not requested | Not reached |
| GPU process | Not created | Repeated `-1073741515`, then fatal unusable |
| Traversal logic | Not applicable | Zero cases reached |

## Effective Electron command line for B

```text
C:\Dev\Nodus\apps\desktop\node_modules\electron\dist\electron.exe
  --remote-debugging-port=0
  C:\Dev\Nodus\apps\desktop
  --user-data-dir=C:\Users\gabriel\AppData\Local\Temp\nodus-ev12-export-import-hTMmFu\primary\profile
```

Configuration was product-default GPU with renderer CDP instrumentation only. No wrapper or GPU workaround was present.

There is no effective Electron command line for A.

## Electron child differential

Side A has no Electron child, GPU child, utility child, renderer, CDP timing, or READY timing to compare.

Side B recorded:

- DevTools endpoint announced;
- CDP connection established;
- repeated GPU child exits `-1073741515`;
- renderer load `ERR_FAILED` for the built `index.html`;
- fatal `GPU process isn't usable. Goodbye.`;
- CDP disconnect code 1006;
- no `NODUS_DESKTOP_READY`.

The historical evidence did not capture GPU/utility child PIDs or their exact command lines. Those fields remain `UNPROVEN`; they are not reconstructed by assumption.

## Temporal state

The A result was written at `2026-09-14T17:14:06.855Z`; B's evidence directory was stamped at `2026-09-14T17:14:18.600Z`, approximately 11.745 seconds later.

A could not leave Electron-specific crashpad, GPU, renderer, utility, userData-lock, GPUCache, or profile state because it never launched Electron and its declared profile path does not exist. Its actual child processes were awaited Git and PowerShell metadata commands; the code contains no detached or background start.

**DID HARNESS VALIDITY LEAVE STATE BEHIND? `UNPROVEN`.**

Qualification: Electron-specific leftover state is `NO`; a global host-process conclusion is `UNPROVEN` because no process/handle snapshot was captured at the A→B boundary.

## Script and import-graph differential

The static module graph is largely common. Both entrypoints load the native adapter, which statically reaches:

- `@nodus/core`;
- `@nodus/persistence` and `node:sqlite`;
- `@nodus/terminal-runtime` and `node-pty`;
- Playwright;
- the Electron CDP launch helper.

The material difference is execution, not mere import presence:

- A performs hashes, schema/contract validation, awaited Git/PowerShell metadata collection, and launch-spec construction.
- B instantiates Core, mutates only a fresh temporary SQLite fixture, serializes a bundle, then invokes the Electron launch helper.

No import-only difference has evidence of causing the GPU crash. `node-pty`, SQLite, and the Electron helper are common transitive dependencies.

## Controlled reproduction decision

No new Electron launch was executed. The identified implementation differential is proven directly by control flow and the preserved evidence: A has an explicitly nonexecuted spec and no PID/log/CDP/READY evidence, while B contains the actual spawn and failure log.

Additional launches would investigate the underlying intermittent GPU/DLL problem, which is outside this differential's STOP boundary after the causal harness distinction was established.

## Path Safety status

**PATH SAFETY = UNPROVEN**

Reason: desktop startup failed before `NODUS_DESKTOP_READY` and before the first traversal case. It is neither functional PASS nor functional FAIL.

## Preserved conclusions

- Decimal: `-1073741515`
- Hexadecimal: `0xC0000135`
- Windows interpretation: `STATUS_DLL_NOT_FOUND`
- Exact missing DLL: `UNPROVEN`
- GPU/DLL causal root: `UNPROVEN`
- Product regression: `UNPROVEN`
- EV12 remains `FAIL / PENDING CERTIFICATION`
- EV13 and EV14 remain unstarted

## Evidence

- `docs/evidence/ev12/harness-vs-path-safety-differential/structured-diff.json`
- `docs/evidence/ev12/harness-vs-path-safety-differential/import-graph.md`
- `docs/evidence/ev12/harness-vs-path-safety-differential/artifact-manifest.json`
- `docs/evidence/ev12/native-certification-recovery/harness-validity-2026-09-14T17-14-02.640Z/result.json`
- `docs/evidence/ev12/native-certification-recovery/path-safety-2026-09-14T17-14-18.600Z/result.json`

No historical run was deleted, replaced, or reclassified.
