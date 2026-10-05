# RC Dogfood 01 evidence

Observed result: BLOCKED_EXTERNAL. Two real Codex Runs failed on usage limits before changing files. This is not a completed BikeStore or an RC certification.

The first Run diagnostic was inaccessible in Environment. Fix f567c0c exposes project-owned structured Run logs with bounded reads and three regression tests; validated through the same headed UI and persisted profile. Typecheck/build/package and product/core lint passed. The combined test result is 592 passed and three existing skipped tests; one original five-second timeout passed in isolation without changing the timeout. EV14 freeze: 498 hashes unchanged.

Full statuses: [REPORT.md](REPORT.md). Trace, friction and escape logs are local UI evidence. Raw profile/database, credentials, test caches and generated site artifacts are excluded. Full screenshot folder and raw JSON trace remain in the user workspace. Only seven relevant screenshots are included here.

The correction commit is identified in the report; this evidence is versioned by the commit containing this directory. EV14 remains BLOCKED_BY_BENCHMARK_ENVIRONMENT, and EV16 has not started.
