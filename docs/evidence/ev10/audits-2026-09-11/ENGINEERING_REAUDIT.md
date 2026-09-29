# EV10 Engineering Re-Audit

Status: **PASS**  
Re-audited: 2026-09-11

The audit corrections are presentation-only: transient toast state is cleared/suppressed while Center or Settings is open, optional `initialTab` is omitted under `exactOptionalPropertyTypes`, and notification checkbox rules are scoped beneath `NavigationDialog`. Notification persistence, source events, Activity, native delivery, grouping and thresholds are unchanged.

Post-fix typecheck, lint, targeted tests, builds and native acceptance passed. The final post-fix performance series `EV10-NOTIFICATIONS-PERF-V1-2026-09-11T22:09:50.927Z` remained Window-valid and passed every preregistered check. No blocking engineering findings remain.

`EV10-ENG-002` — **RESOLVED**. Two normal four-worker suite attempts timed out in different historical tests while concurrent ConPTY helpers reported `AttachConsole failed`; each failing test passed when isolated. The unchanged full suite passed 274 tests with two workers. The root test command now uses two workers, preserving every test, timeout and workload while avoiding the reproduced Windows runner contention.
