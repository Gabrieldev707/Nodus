# EV14-D host-gate method repair (prospective)

Status: METHOD_QUALIFICATION ONLY. The sealed formal series `ev14-d-formal-20261003t042645z` and its original tooling manifest are immutable. No value or classification in that series is replaced.

## Authority and scope

[EV14 performance protocol](EV14_PERFORMANCE_PROTOCOL.md), **Host gate — exact EV13-E thresholds retained**, inherits two read-only host samples at least 20 seconds apart, a three-second process CPU delta interval frozen in the collector, whole-machine normalization by logical processor count, the process classifier, and limits of total CPU <=20%, free memory >=2048 MiB, largest unrelated process CPU <=5%, combined unrelated process CPU <=15%, and maximum GPU engine <=10% when available. Sample 1 FAIL stops; an invalid sample stops without eligibility. The inherited [EV13-E protocol](../ev13/e/BENCHMARK_PROTOCOL.md) does not prescribe how to estimate CPU for processes that start or exit within the interval. No threshold, classifier, interval, or accepted product boundary changes here.

## Identity and churn rule

The collector compares process snapshots by PID, process start ticks and process name. A continuing process with the same identity and finite monotonic CPU counters is `STABLE`. A classified PID seen only at the end is `STARTED_DURING_SAMPLE`; one seen only at the start is `EXITED_DURING_SAMPLE`; a PID present at both ends with different start ticks or name is `REPLACED_DURING_SAMPLE`. Missing identity/CPU or duplicate PID is explicitly unqualified. The classifications, identity fields and any issue are retained in the durable raw capture; the validated sample repeats their classifications and issues.

Only stable processes have a coherent two-endpoint CPU delta for the full three-second interval. The two endpoint snapshots do not provide a timestamped CPU counter at an intervening process start/exit. Therefore any classified churn or unqualified identity makes the **sample INVALID / BLOCKED_BY_METHOD**. Largest and combined unrelated CPU become `null`, even if some stable process deltas are available for diagnosis. No missing contribution is zero-filled, extrapolated, dropped, merged by name or used for eligibility. An empty classified set has a deterministic valid largest/combined value of zero if all other required telemetry qualifies. Process query or collector exception produces an invalid method summary, never a valid host sample. The rule is conservative, prospective, deterministic and may block a naturally changing host; it is not a retry or idle-until-green policy.

## Validity and terminal state

Each sample has `SAMPLE_VALIDITY=VALID` only for a complete PASS or FAIL decision with required numeric telemetry; `INVALID` pairs with `BLOCKED_BY_METHOD`. The formal host envelope follows the same pairing: `VALID/PASS`, `VALID/FAIL` or `INVALID/BLOCKED_BY_METHOD`. A missing metric, process issue or inconsistent claimed gate PASS is classified invalid before the formal runner can enter D02. The envelope validator rejects other pairings. A first blocked or failed host sample terminates the series, and its seal prevents a later transition to PASS.

The original formal [host sample](performance/ev14-d-host-ev14-d-formal-20261003t042645z/host-sample-1.json) remains `BLOCKED_BY_METHOD`, and its [envelope](performance/formal/ev14-d-formal-20261003t042645z/0003-host-gate.json) retains the historical `VALIDITY=VALID` inconsistency. This repair does not edit either file or its seal.

Offline process, envelope, STOP, deadline, evidence and manifest-mismatch tests must pass before any new method-only collector observation. Any such observation has `EVIDENCE_PURPOSE=METHOD_QUALIFICATION` and `CLASSIFICATION=NON_ACCEPTANCE`, uses one new identity, and cannot qualify a product performance result. A future formal series needs a new frozen manifest and separate human authorization.
