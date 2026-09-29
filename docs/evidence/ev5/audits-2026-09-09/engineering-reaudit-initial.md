# EV5 Engineering Re-Audit — initial result

Status: **FAIL — mandatory finding open**  
Mode: read-only; the auditor did not edit production during this audit.

## EV5-ENG-004 — MAJOR — Connection lifecycle / R30

The Core-owned Conversation policy proves that an eligible explicit Connection exists, but then discards that Connection and calls `ConversationBridgeService.captureSelection` without its `connectionId`. The Handoff is persisted as READY, while the first-class Connection remains `IDLE` with `lastHandoffId: null`.

Required correction: create the explicit Conversation Handoff through the already validated Connection so the existing atomic Handoff/Connection persistence updates `state` and `lastHandoffId`. Add Core and native acceptance oracles.

EV4 remains FAIL / PENDING CERTIFICATION. This finding does not alter EV4 evidence or status.
