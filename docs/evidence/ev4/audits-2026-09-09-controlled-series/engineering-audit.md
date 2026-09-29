# EV4 Engineering Audit

Date: 2026-09-09  
Mode: read-only independent audit  
Decision at audit: **FAIL — two MAJOR findings**

## EV4-ENG-001 — MAJOR

Confirmed local Handoffs were persisted without updating the owning Connection's `lastHandoffId` and `state`. Required correction: create the Handoff and link `lastHandoffId`/`HANDOFF` atomically, prove rollback on a missing Connection, prove persistence across restart and project the updated Connection to the live edge.

## EV4-ENG-002 — MAJOR

`ContextHandoff` loaded destinations only on node/project changes, so a Connection created while the Inspector remained open could be absent until remount. Required correction: derive destinations from the reactive editor graph or explicitly invalidate the snapshot, with a create-Connection-to-preview test without closing the Inspector.

Verified without mandatory finding: project ownership, IPC/GraphQL validation, preview single use and expiry, exact bytes, persisted routing/eligibility and absence of implicit dispatch.

No production file was edited during this audit. The findings were corrected afterward. A new Engineering re-audit was not started because the mandatory post-fix performance series became `BENCHMARK_INVALID`, which triggered the human-decision STOP.
