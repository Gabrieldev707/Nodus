# Session resource observations

These are packaged-app observations, not formal EV14 measurements. Working sets include shared resident pages; the same machine was used for bounded UI qualification.

| Case | Observed sum working set (MiB) | Scope |
|---|---:|---|
| IDLE_MEMORY | 530.6 | Captured state; warm-cache/history differences apply |
| ONE_SHELL_MEMORY | 628 | Captured state; warm-cache/history differences apply |
| FIVE_SHELL_MEMORY | 714 | Captured state; warm-cache/history differences apply |
| ONE_IDLE_AGENT_MEMORY | 594.1 | Captured state; warm-cache/history differences apply |
| FIVE_IDLE_AGENT_MEMORY | 652.4 | Captured state; warm-cache/history differences apply |
| ACTIVE_CODEX_MEMORY | 843.9 | Actual active Stop task plus five live Shells |
| POST_CODEX_MEMORY | 633.3 | Captured state; warm-cache/history differences apply |
| POST_CLOSE_MEMORY | 0 | Matched process identities absent after clean close |

Ten runtime-idle logical agents were sampled 21 times over 622941 ms. There were zero active Runs, live PTYs, hidden xterms, model invocations, or observed owned execution descendants after catalog settlement. The working-set range during this observation was 347.1–555.5 MiB. Memory fell as the process working sets settled; this does not prove behavior under all workloads.

Only the exact cmd automation launcher root is excluded. Real child cmd processes, conhost and vendor helpers remain in the application family. The process observer and its descendants are excluded by observer PID, never by globally ignoring PowerShell or console process names. Cleanup compares PID plus CreationDate and retains the first and follow-up observations. All 26 tracked identities were absent after clean close.

The earlier foundation alert for PID 4696 lacked the original creation timestamp. That original identity cannot be reconstructed from a PID alone. The PID was absent in this pass's samples, and no matched owned descendant remained after cleanup. This is no confirmed leak; it is not an exhaustive proof about unobserved external descendants. The previous failure/follow-up records were not overwritten.

Five real Shells mounted one visible xterm. Switching disposed input/output/resize/appearance observers without ending PTYs; background output remained available. Ten logical agents mounted zero xterms and started zero idle executors. Output leases isolate replacement views, exited streams drain and release listeners, and raw scrollback is bounded while full received output is written locally.
