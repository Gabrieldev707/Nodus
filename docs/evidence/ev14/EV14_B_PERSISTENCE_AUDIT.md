# EV14-B persistence contract audit

Status: **PASS for code-level persistence contracts**. Native crash/restart and full recovery workflows belong to later EV14 blocks.

| Contract | Source and test evidence | Result |
| --- | --- | --- |
| SQLite integrity and durability policy | `packages/persistence/src/database.ts` sets foreign keys ON, journal mode WAL and synchronous FULL. `ev12-repositories.test.ts` verifies WAL/FULL on a real temporary database. | PASS |
| Migration/schema continuity | `migrations.ts` tracks applied IDs in `schema_migrations`; `persistence.test.ts` and repository suites passed. | PASS |
| Run/Result/Handoff identity | Unique Run Result per Run, linked handoff/context rows, typed repository operations; execution/context/persistence suites passed. | PASS code-level |
| Event, settings and recovery metadata | Activity/notification/permission/recovery repositories and services passed their registered tests. | PASS code-level |
| Import/export versioning and path authority | Domain bundle schema, bundle repositories/services, EV12 IPC and path tests passed. | PASS code-level |
| Frozen EV12 performance fixture | Manifest hash initially failed under Windows CRLF checkout; committed LF blob and frozen manifest match. Path-specific `text eol=lf` checkout rule restored the original bytes; supported `node:test` partition passed 176/176. | PASS after infrastructure fix |

The initial fixture failure did not demonstrate a SQLite product defect: `seedCanonicalDatabase` rejected bytes before opening the database. The two failed assertions are preserved in local logs; no historic fixture blob or manifest was reauthored. One isolated file retest and one full supported-runner partition verified the correction. The broad Vitest collection was not rerun.

PERSISTENCE_CONTRACT_AUDIT: **PASS in EV14-B scope**; 0 open Critical/Important persistence findings established by these code-level checks. This result does not certify unclean native restart, crash durability under real process loss, or EV12 native exit.
