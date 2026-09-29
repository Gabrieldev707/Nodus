# Regression Audit

Disposition: **PASS for affected scopes; global repository baseline remains non-green.**

- Focused 63-test gate passed across execution presentation, icon primitive, entries, Command Palette, connection gesture/actions/history, IPC, StructuredRunService, ExecutionProfileService, and Core roundtrip.
- Post-visual-fix connection gate passed 27/27.
- Typecheck, scoped ESLint, build, and deterministic capture passed.
- Terminal shell behavior and canonical execution IPC were not replaced.
- Profiles remain stored/versioned and snapshot by existing services.
- Final edge component was not changed in this round.
- No reconnect, Conversation redesign, EV13, EV14, provider API call, native probe, or external side effect was introduced.

Informational global results remain: Vitest FAIL from 22 EV12 collector mismatches; ESLint FAIL with 44 pre-existing EV12/historical-fixture findings. Neither is reported as a new regression or repository-wide PASS.
