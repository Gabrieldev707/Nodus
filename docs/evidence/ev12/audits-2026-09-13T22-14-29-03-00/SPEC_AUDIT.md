# EV12 Spec Audit

Result: **IMPLEMENTATION PASS / GATE EVIDENCE INCOMPLETE**

The final implementation matches the frozen EV12 permission, recovery and project-bundle contracts. Scope precedence is `RUN > NODE > SESSION > PROJECT > GLOBAL`; decisions are capability-specific; safe defaults distinguish local operations, external actions and destructive Git; ASK is persisted and resolved before the guarded side effect. Recovery uses a durable epoch and never revives terminal, Browser, Run or authorization state. `.nodus` V1 is strict UTF-8 JSON, excludes execution state, artifacts and secrets, validates before mutation, assigns fresh identities and imports atomically.

Initial findings and corrections:

- `EV12-SPEC-001`: a decision could arrive between persisting/publishing a pending request and registering its waiter. The waiter is now registered before `PERMISSION_REQUESTED`; a fast-grant regression test proves completion without a lost wake-up.
- `EV12-SPEC-002`: external-reference metadata was validated but not retained on import. Migration `0010_ev12_bundle_references` and repository mapping now preserve it as unresolved/relink-required data.
- `EV12-SPEC-003`: the recovery notice originally routed to Notifications. It now opens Environment Activity, matching the frozen recovery lineage contract.

Re-audit: all three findings are resolved in code and automated tests. The overall gate cannot PASS because the required native Permission Center and project-transfer acceptance was not completed on this host.
