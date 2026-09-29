# EV10 UX Audit

Status: **CONDITIONAL PASS — mandatory findings open**  
Audited: 2026-09-11  
Production edits during audit: **NONE**

## Evidence reviewed

- `acceptance-2026-09-11T21-49-15.522Z`
- `performance-EV10-NOTIFICATIONS-PERF-V1-2026-09-11T21-50-37.584Z`
- Original-resolution Graphite/Comfortable, Pure Light/Compact and True Black/Spacious/narrow captures.

## Findings

- `EV10-UX-001` — **MEDIUM / mandatory**: transient toasts remain visible behind and beside the Notification Center. The duplication is distracting on wide layouts and overlaps the modal region in the narrow True Black capture. Clear transient toasts when the Center or Notification Settings opens. Persisted Center and Activity history must remain unchanged.
- `EV10-UX-002` — **MEDIUM / mandatory evidence gap**: the settings flow was exercised but no original-resolution settings image was preserved. Add settings captures, including project override/Use Global and platform limitation copy, in a regular and narrow theme/density configuration.

The Center itself has clear hierarchy, severity bars, readable timestamps, explicit Open/read actions, project source, grouped counts and an empty/read state. It fits the narrow viewport without horizontal overflow. Re-audit is required after both findings close.
