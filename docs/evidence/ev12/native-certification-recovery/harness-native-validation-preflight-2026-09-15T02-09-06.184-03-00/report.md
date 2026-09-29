# EV12 Performance Harness Native Validation — preflight STOP

`EV12 PERFORMANCE HARNESS VALIDITY = BLOCKED`

No Electron process was started. Native runs: `0`; retries: `0`; current scoped Electron processes: `0`.

The authorized harness identity is present exactly as frozen (`b96ecaec978d36e753157526142c7dbd2498a5aebf2d47c4b9390a26ec1454cb`). Its native non-classificatory runner selects the `permission-ui` scenario, calls `runPermissionUiAttempt`, opens Permission Center, and invokes `window.nodus.bundle.exportProject` to create a pending request.

The current authorization explicitly prohibits Permission Center, Import/Export and harness modification. Executing the frozen harness would therefore violate the authorized scope; changing it would violate the frozen hash and the prohibition on changes. The STOP condition was applied before native launch.

No production, launcher, oracle, GPU policy, threshold or fixture change was made. The earlier process-authorization blocker remains preserved separately and was not overwritten.

Next action: human decision between a separately authorized tooling repair that uses a neutral instrument-only Electron observation, or explicit authorization for the current `permission-ui`/export-based non-classificatory action.
