# Resource observations

Method: owned packaged Electron process family, identified by PID plus creation time; exact automation launcher and probe excluded. No other user app/process was stopped. Published observations omit raw process IDs, paths, command lines, cookie/profile data and identities. All test apps were closed after each scenario.

| History corpus | Process-family working-set sum MiB | Owned processes |
|---|---|---|
| 1 | 668 | 4 |
| 20 | 666 | 4 |
| 50 | 674 | 4 |
| 100 | 683 | 4 |
| 200 | 691 | 4 |

The observed sum ranged from 666 to 691 MiB. It is an observational sum of Windows working sets and can count shared pages more than once; it is not unique private RAM or an isolated leak measurement. Four owned Electron processes were observed during native/local history checks; no PTY, coding-agent session or Run was created by chat navigation. Initial DOM remained near 827–828 elements for 50/100/200-message corpora because only the latest 50 messages mounted. Explicitly loading all 200 produced 3227 elements. No automatic API request occurred during navigation, typing, history, resize, theme/locale change or either 36-case matrix.

No formal CPU/heap/latency benchmark was substituted for EV14. Observation time includes UI actions and the process probe. This pass does not certify physical Windows scale changes or a new minimum-hardware budget. Electron's existing base footprint and the Vite >500 kB chunk warning remain open observations; no unrelated bundling rewrite was introduced.

EV14 remains BLOCKED_BY_BENCHMARK_ENVIRONMENT. The 498 frozen files are checked separately by SHA-256. EV16 remains NOT_STARTED.
