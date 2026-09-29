# EV12 GPU Intermittency Characterization

Date: 2026-09-14  
Scope: bounded native-startup characterization only  
EV12: **FAIL / PENDING CERTIFICATION**  
EV13: **NOT STARTED**  
EV14: **NOT STARTED**

## STATUS

**C. NOT REPRODUCED**

The bounded matrix completed its maximum budget of 20 real Electron main-process launches without reproducing GPU exit `-1073741515` / `0xC0000135` / `STATUS_DLL_NOT_FOUND`. Every launch reached its mode-specific READY marker and exited with code 0.

This clean characterization round is not native functional certification and does not change EV12's formal state.

## RUN COUNT

20 Electron launches:

- Minimal Electron (`A`): 4
- Nodus normal launch (`B`): 4
- canonical direct smoke (`C`): 12 attempts across four direct invocations of `smoke-ev1.mjs`

The launch budget counts Electron main-process starts. Each unmodified canonical smoke invocation contributes its three internal attempts. The neutral wrapper was not used.

Sequences, counting each canonical smoke group as `C`:

1. `A -> B -> C`
2. `C -> B -> A`
3. `B -> A -> C`
4. `C -> A -> B`

This ordering produced exactly 20 Electron starts while retaining two final control positions after the last smoke group.

## FAILURE COUNT

0 GPU `0xC0000135` failures.  
0 other process failures.  
0 missing READY observations.

## PASS COUNT

20/20 diagnostic launches passed:

| Mode | PASS | READY | Exit 0 | `GPU state invalid` |
| --- | ---: | ---: | ---: | ---: |
| Minimal Electron | 4/4 | 4/4 | 4/4 | 0/4 |
| Nodus normal | 4/4 | 4/4 | 4/4 | 3/4 |
| Canonical direct smoke | 12/12 | 12/12 | 12/12 | 10/12 |
| **Total** | **20/20** | **20/20** | **20/20** | **13/20** |

## FAILURE SEQUENCES

None in this round.

The historical failing sequences remain preserved and are not reclassified. In particular, the earlier direct-smoke batches with GPU `0xC0000135` and subsequent main-process `0x80000003` remain valid historical observations.

## CONTROL RESULTS

### Minimal Electron

- 4/4 `DIAGNOSTIC_READY`
- exit code 0 in 4/4
- duration range: 446-528 ms; mean 488.5 ms
- no `GPU state invalid` message
- no GPU exit message

The WMI polling did not observe GPU or renderer subprocesses in these short-lived, sub-530 ms controls. Therefore their absence from the sampled tree is an instrumentation limit, not evidence that those subprocesses did not exist.

### Nodus normal

- 4/4 `NODUS_DESKTOP_READY`
- exit code 0 in 4/4
- duration range: 1,798-13,091 ms; mean 4,646.25 ms
- one cold/first Nodus launch was the 13,091 ms outlier and did not emit `GPU state invalid`
- the remaining three emitted two `GPU state invalid` lines each and completed in 1,798-1,887 ms

### Canonical direct smoke

- 12/12 `NODUS_DESKTOP_READY`
- exit code 0 in 12/12
- duration range: 1,605-2,034 ms; mean 1,822.33 ms
- 10/12 emitted two `GPU state invalid` lines
- GPU subprocess observed in 12/12
- renderer observed in 11/12; the missing observation is attributed only to sampling, because that attempt emitted READY and exited 0

## RESOURCE CORRELATION

No resource threshold or environment change correlated with failure because no failure occurred.

Observed pre-launch ranges:

- free physical memory: 2.31-3.26 GiB
- committed memory: 24.63-25.61 GiB
- process count: 426-436
- total system handle count: 154,344-157,120
- TEMP top-level entries: 6,379-6,390

Comparing launches with and without `GPU state invalid`:

| Resource | With message (13) | Without message (7) |
| --- | ---: | ---: |
| mean free physical memory | 2.93 GiB | 2.78 GiB |
| mean committed memory | 25.13 GiB | 25.22 GiB |
| mean process count | 430.31 | 429.14 |
| mean total handles | 155,586 | 155,535 |

The small differences do not identify a resource condition. Notably, the message occurred with both the minimum and near-maximum free-memory observations.

The relevant environment snapshot was constant across all runs:

- PATH SHA-256: `791e20648422fc11faae3419bd0b650a2beee9a1d00e413a35e313a037421f86`
- TEMP/TMP: `C:\Users\gabriel\AppData\Local\Temp`
- SystemRoot/WINDIR: `C:\Windows`
- architecture: `AMD64`
- Electron executable: `C:\Dev\Nodus\apps\desktop\node_modules\electron\dist\electron.exe`
- cwd: `C:\Dev\Nodus`

No PATH, TEMP, architecture, executable-directory, or cwd differential was observed.

## PROCESS CLEANUP

- scoped orphans before launch: 0 in all 20 records
- scoped orphans after exit: 0 in all 20 records
- final fresh scoped-orphan check: 0
- Electron main exited in all runs
- observed GPU, renderer, and utility descendants exited with their parent
- no crashpad process was observed by polling

The canonical smoke's three attempts start consecutively without an injected delay. This behavior was intentionally not modified. Resource snapshots were taken when each Electron main was first observed; the explicit short pause and trivial-process check occurred between top-level mode invocations. No cleanup workaround or silent process termination was used.

Three preliminary characterization-instrument attempts were invalidated and preserved separately:

1. hash conversion unavailable before any Electron start;
2. a PowerShell collection-unwrapping error during the first Minimal control;
3. a PowerShell record-shape error after the first Minimal control exited.

Both started controls self-terminated, post-abort checks found zero scoped orphans, and trivial Windows processes still launched. These are instrument failures, not product observations, and are excluded from the 20-launch denominator.

## GPU STATE INVALID ANALYSIS

**CORRELATED with Nodus-based startup in this bounded sample; correlation with `0xC0000135` remains UNPROVEN.**

- Minimal Electron: 0/4 launches with the message
- Nodus normal plus canonical smoke: 13/16 launches with the message
- first Nodus-based launch: no message
- later Nodus-based launches: message became frequent, including the final eight consecutive Nodus-based launches
- every launch with the message still reached READY and exited 0
- no GPU subprocess recreation or `0xC0000135` followed the message in this round

The message is therefore a repeatable non-fatal observation in the Nodus startup path under this host state. It is not evidence, by itself, of the historical loader failure and is not classified as causal.

## 0xC0000135 REPRODUCED

**NO**

Decimal: `-1073741515`  
Hexadecimal: `0xC0000135`  
Windows interpretation: `STATUS_DLL_NOT_FOUND`

No failure snapshot or post-failure control pair was triggered because the status did not recur.

## CONDITION IDENTIFIED

**NO**

The round identified a condition associated with non-fatal `GPU state invalid` logging—Nodus-based startup rather than the minimal control—but did not identify a condition that produces `0xC0000135`.

No temporal, prior-mode, resource, PATH, TEMP, orphan-process, or cleanup condition selected a failure in this matrix.

## ROOT CAUSE

**UNPROVEN**

This round provides no direct evidence for a specific missing DLL, Electron defect, driver defect, product defect, antivirus action, or Windows component. The historical intermittent GPU loader termination remains unexplained.

## CONFIDENCE

- high that `0xC0000135` did not occur in these 20 launches
- high that all 20 launches reached READY and exited 0
- high that the captured PATH/environment stayed constant
- moderate that no scoped orphan existed between runs, subject to WMI sampling and scope filters
- moderate that `GPU state invalid` is associated with the Nodus startup path in this sample
- low that this clean interval predicts future host stability
- no confidence increase regarding the exact root cause

## NEXT SAFE ACTION

Stop and await human decision. Do not infer that EV12 certification may resume solely from this clean round.

If a future, separately authorized characterization is needed, the safest next step is to retain the same real-GPU controls and collect immediate failure-only native loader/event evidence when `0xC0000135` recurs. No driver, runtime, package, GPU workaround, neutral wrapper, or production change is justified by this result.

## EVIDENCE

- normalized primary result: `docs/evidence/ev12/gpu-intermittency/run-2026-09-14T11-40-33.634Z/result-normalized.json`
- immutable raw result with known DateTime subtraction defect: `docs/evidence/ev12/gpu-intermittency/run-2026-09-14T11-40-33.634Z/result.json`
- preliminary instrument aborts: `docs/evidence/ev12/gpu-intermittency/instrumentation-aborts.json`
- canonical smoke group records: same primary evidence directory

The normalized artifact changes only `durationMs` and `elapsedSincePriorRunMs`, recomputed from preserved ISO timestamps. Product outcomes, logs, process IDs, environment, resources, and classifications are unchanged.

## FORMAL STATE AND STOP

- EV12: **FAIL / PENDING CERTIFICATION**
- native functional certification started: NO
- Permission Center certification: NOT RUN
- Recovery certification: NOT RUN
- Import/Export certification: NOT RUN
- native performance: NOT RUN
- UX re-audit: NOT RUN
- EV12 final regression: NOT RUN
- EV13: NOT STARTED
- EV14: NOT STARTED

STOP reached after 20 launches without reproduction.
