# Process and network traces

R02 provides external sanitized parent/PID/role/working-set/CPU/handle snapshots for a fresh packaged Electron launch. R03 provides a separate direct-core process tree at 0/1/2/5 actual PTYs and after close/repetition. R01 provides the real Codex lifecycle and raw event-type ledger, not a synchronized Codex memory/process-tree snapshot. No command line, env values, network bodies, credential, cookies, raw personal DB or private Source bytes are published.

| PTY phase | Live sessions | Observed process count | Working-set total bytes | Process names |
| --- | --- | --- | --- | --- |
| 0 | 0 | 2 | 252149760 | node.exe, conhost.exe |
| 1 | 1 | 4 | 278257664 | node.exe, conhost.exe, cmd.exe, conhost.exe |
| 2 | 2 | 6 | 300552192 | node.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe |
| 5 | 5 | 12 | 383115264 | node.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe |
| active_safe_command | 5 | 12 | 380362752 | node.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe, cmd.exe, conhost.exe |
| post_close | 0 | 2 | 120614912 | node.exe, conhost.exe |
| post_5_repetitions | 0 | 2 | 122880000 | node.exe, conhost.exe |

The direct-core root console helper was already present at zero PTYs. PTYs added cmd.exe/conhost.exe pairs; post-close returned to the same two-process host/console shape. Ten created shell PIDs were absent at the final check, and all sampled host/helper PIDs were absent after this audit host exited. This bounds a native closure observation; it does not prove all product listeners/leaks absent. AttachConsole helper failures were retained as environmental diagnostics, without product attribution. [R03/R04]

Network sources in code: GitHub REST/GraphQL and public avatar GET (GitHubService); OpenRouter catalog + confirmed chat completion (BuilderRemoteService); provider website browsing (isolated WebContents); official Codex/Claude CLI-owned model traffic. No automatic updater is shipped in this package. Local GraphQL.fetch is an in-process request handler, not an external DB/model request. [E18/E25/E28/E33; scripts/package-desktop.mjs]

The idle monitor captured 31 TCP snapshots, with 0 connection rows. Snapshot absence does not prove no transient network requests, UDP, DNS or provider requests. No destination payload traffic was captured. Controlled UI network tracing is NOT_TESTED.
