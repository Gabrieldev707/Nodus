# EV14-D controlled host environment preparation

PREPARATION_TIMESTAMP: `2026-10-03T05:35:42Z`. This is a preparation record, not an eligibility sample or a new formal series. The sealed V2 series `ev14-d-formal-v2-20261003t051736z` remains historical `VALID / FAIL` at host sample 1; its result is unchanged.

| Field | Preparation record |
| --- | --- |
| USER_WORKLOADS_IDENTIFIED | Five unrelated containers (`lens-db` and four `saas-foundation` Supabase services), Docker Desktop, an idle Ollama server, one Arcaica development/build process, and active browser, IDE and agent sessions. Node/Python helpers with uncertain ownership were also observed. No CPU measurement or full command line/process roster was collected for this record. |
| USER_WORKLOADS_STOPPED | The five named containers stopped through `docker stop` with a 30-second shutdown allowance. Docker Desktop accepted its non-force stop command. Ollama had no loaded model; its app and server were stopped. |
| REQUIRED_NODUS_WORKLOADS_PRESERVED | Frozen runner, fixture and build files remain available. The runner launches its own PowerShell collector, local renderer server and browser, and native Electron instance when a future authorized series reaches those phases; no pre-existing Nodus dev server was required or stopped. The current agent session remained available. |
| SYSTEM_SECURITY_PROCESSES_UNTOUCHED | Yes. No Defender, antivirus, firewall, OS service, protection or update policy was changed. |
| UNKNOWN_LEFT_UNTOUCHED | Browser, IDE, agent and uncertain Node/Python helper processes were left running. The Arcaica process was explicitly preserved at the user's request. |
| REBOOT_RECOMMENDED | Optional only after saving/closing Arcaica and other active work; no reboot during this continuation. |
| REBOOT_PERFORMED | NO |
| FORMAL_HOST_SAMPLING_PERFORMED | NO |
| PRODUCT_MEASUREMENT_PERFORMED | NO |

After preparation, branch `codex/ev14-full-regression-product-audit` remained at `294031792551f53d5a510a5b54b841c152c5b1ae` with a clean tracked worktree and upstream 0/0 before this documentation update. The V2 manifest SHA-256 remained `f58803723edfbf94a43c4eec19695ac057093c82b5b231aaad5f79b0b2618ece`; all 137 frozen file hashes matched. No V3 manifest, build, tooling or product change occurred.

ENVIRONMENT_PREPARATION_STATUS: `PARTIAL`; procedural readiness is `NOT_READY_FOR_FORMAL_SERIES` while the explicitly retained Arcaica work and other preserved user sessions remain open. Host eligibility is **UNKNOWN** because no CPU, GPU or memory acceptance sample was taken. A future formal series requires separate human authorization.
