# EV9 UX Audit

Date: 2026-09-11  
Audit mode: read-only; production was not edited during this audit  
Rendered evidence: `native-2026-09-11T02-24-37.769Z/environment-overview.png`, `background-processes-log.png`, `environment-restart.png`, and `project-usage.png`, inspected at original resolution

## Initial result

`FINDINGS`

The Environment dialog is a single transient surface with clear Overview, Processes and Activity tabs. Information hierarchy is compact, the modal preserves Canvas context behind it, process ownership and unavailable metrics are explained, filters are labeled, and safe Activity targets use an explicit `Open in Canvas` action. Usage clearly separates prepared/transferred context and explains estimates and unavailable values. The surface uses existing theme, density and focus language.

## Finding

### EV9-UX-001 — LOW — mandatory

The bounded Terminal log is functionally available, but the rendered native evidence exposes raw ANSI/control sequences from the PTY stream, which makes the diagnostic text harder to read. Sanitize presentation output when the log is read while preserving the stored log bytes, byte count and truncation truth. Prove ordinary text remains unchanged and ANSI styling/control codes are absent from the returned display text.

## Scope boundary

Whole-product accessibility and final visual polish remain in their approved later gates. This audit does not claim them for EV9.

## Re-audit

`PASS`

`EV9-UX-001 RESOLVED`: Environment strips VT/ANSI control sequences only from the returned display text. The persisted file, bounded-tail behavior, byte count and truncation flag remain unchanged. A directed test proves styled and plain text become readable while retaining CR/LF content and evidence metadata.

Final UX Re-Audit: `PASS`, subject to refreshed native evidence after the correction.

## Post-audit regression finding

### EV9-UX-002 — LOW — mandatory

The preserved regression `regression-2026-09-11T06-08-06.639Z` passed EV1–EV8 and initially exposed a possible current-project default race in EV9 Usage. Usage now synchronizes its local scope whenever the current project identity changes, without resetting user selection during ordinary five-second refreshes.

The repeat `regression-2026-09-11T06-21-15.464Z` established that the observed assertion itself was premature: the `<select>` temporarily contains only `All projects` until the asynchronous Usage snapshot supplies project options, while React already retains the intended project id in state. The corrected oracle waits for the real project option and then verifies the current-project default without selecting it. Both failed attempts remain harness-timing evidence and are not reclassified as product regressions.

## Final re-audit

`PASS`

`EV9-UX-002 RESOLVED`: Usage follows a changed current-project identity while leaving ordinary refreshes and subsequent user selection alone. The native oracle waits for the real project option to be attached, then confirms the selected value is the current project without mutating it. Native acceptance `native-2026-09-11T06-43-52.106Z` and complete regression `regression-2026-09-11T06-44-24.242Z` pass.

The final rendered Process Center evidence shows readable Terminal output with stored byte truth retained. Activity batching keeps the same hierarchy and provides an explicit count plus `Show more`. Final UX Re-Audit: `PASS`.
