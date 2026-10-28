# Resource map

This is bounded product resource observation, not EV14 performance certification. Sum of process working sets may double-count shared pages and is not unique physical memory. Direct-core and Electron data must not be compared as identical scenarios. [R02/R03]

| Feature | Processes | Memory/renderer implication | Network | Idle behavior/evidence |
| --- | --- | --- | --- | --- |
| Conversation | Existing Electron main/renderer; no model child on Send | Complete returned timeline renders; focus poll every 1.5s | Local Send none; separate provider browser can network | Polling may read/reconcile SQLite; E01/E02. Current focused RAM NOT_TESTED. |
| Terminal | Core native Shell PTY + Windows console helper | xterm instance per owning visible surface; separate native map survives detach | Commands can choose network; echo fixture local | Session poll 750ms when mounted; stopped metadata still polls E01/E16. |
| PTY | cmd.exe/conhost pairs in R03 | Direct core totals measured at 0/1/2/5; not renderer measurements | Shell-dependent | Native children closed in bounded check; R03. |
| Codex | Non-PTY spawned official CLI; own child/tool processes possible | Raw log bytes appended; terminal metadata session; no effective-model memory sample | Official configured model service, internal request count unknown | Child ends on completion; vendor thread persists on disk/Run metadata E09/R01. |
| Browser | Electron WebContents/renderer and shared utility/GPU | Additional page memory not measured here | Explicit page destinations under navigation policy | Lifecycle shutdown closes pages E33; live release observation NOT_TESTED. |
| GitHub | Fetch in main, no always-running GitHub service process | Cached bounded results in connection services | Explicit REST/GraphQL/avatar requests | Current authenticated idle polling not exercised; code read-only service. |
| Builder | Guided local UI; confirmed remote fetch path | Library recipe/proposal state in renderer/main | Remote assistance only after configured protected credential and per-request preview consent | No automatic model call on opening guided Builder E28. |
| Database | Embedded SQLite connection in main/core | Synchronous API and WAL artifacts; no SQL child | None for SQLite itself | Recovery/metadata reads; statement-level idle trace NOT_TESTED E25. |

| Required native state | Observation |
| --- | --- |
| A. Fresh packaged startup | 6.1s: 1 process / 66584576 bytes; 36.9s settled: 4 processes / 378523648 bytes. Use IDLE_RESOURCES for later samples. |
| B. Project open | NOT_TESTED in Electron. |
| C. Conversation open | NOT_TESTED in Electron. |
| D. Terminal surface open without session | NOT_TESTED in Electron. |
| E. One PTY | R03 direct-core total 278257664 bytes / 4 processes; Electron equivalent NOT_TESTED. |
| F. Five PTYs | R03 direct-core total 383115264 bytes / 12 processes; Electron equivalent NOT_TESTED. |
| G. Codex running | Real Run occurred; synchronized memory NOT_TESTED. |
| H. Codex finished | Real completion and log/Result observed; synchronized memory NOT_TESTED. |
| I. Terminals closed | R03 direct core 120614912 bytes / 2 baseline host processes. |
| J. 15min idle after closing | NOT_TESTED for post-close Electron; R02 fresh idle is a different scenario. |

Do not infer a leak from R01 compiler-heavy host RSS or immediate heap retention. R03 samples after closure were lower and all created shell PIDs absent. Runtime watcher/listener multiplicity under repeated product navigation remains NOT_TESTED.
