# LLM call ledger

Count model calls separately from HTTP requests, CLI processes and turns. Nodus does not observe all underlying CLI/model requests. No subscription/API billing route is inferred from official login or a CLI executable. No private auth files were read.

| ACTION | NUMBER_OF_LLM_CALLS | PROVIDER | MODEL_REQUESTED / EFFECTIVE | INPUT_CONTEXT_SOURCE | ESTIMATED_INPUT_TOKENS / OUTPUT / COST | AUTOMATIC_OR_EXPLICIT | WHY_CALL_WAS_NEEDED | Classification/evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Open Conversation | 0 local | none | none | local Sources/Runs | 0 billed by this local action | explicit open | Local history read/reconciliation; separate provider load is an independent action. | PROVEN E01/E02 |
| Send normal message | 0 | none | none | local message only | not applicable | explicit Send | Source persistence, no inference. | PROVEN E01/E12/R01 |
| Prepare Handoff | 0 | none | none | excerpt + explicit chosen Sources | local estimate only | explicit | Deterministic compilation. | PROVEN E02/E04/R01 |
| Open Handoff | 0 | none | none | saved snapshot | local estimate only | explicit | Read/review snapshot. | PROVEN E04/E07 |
| Execute Shell | 0 model; 1 executor | local shell | none | instruction and snapshot-file env reference | no Nodus LLM usage; command can have its own external effects | explicit reviewed start | Run native command. | PROVEN E21/R01 |
| Execute Codex / Start Codex | 1 CLI invocation; underlying LLM requests UNKNOWN | official CLI configured provider | requested null in audited Review; effective unknown | prompt + path + CLI own context/tools/history | CLI reported input 38715 / output 203; monetary cost unknown | explicit reviewed start | Agent task; CLI internals not bounded to one inference. | PROVEN invocation; UNKNOWN internal requests E09/R01 |
| Execute Claude | 1 CLI invocation when installed; internal calls UNKNOWN | Claude CLI configured auth | optional profile --model | prompt + snapshot path + CLI defaults | unknown; not run | explicit reviewed start | Adapter exists; CLI unavailable. | BLOCKED_BY_CONFIG E13/E14 |
| Receive Result | 0 additional | none | none | observable outcome metadata | 0 extra Nodus inference | automatic local return if durable origin resolves; explicit manual import also exists | Deterministic operational presentation; legacy null origin cannot resolve automatically. | PROVEN primary path E02/E10/R01; legacy origin R07/F27 |
| Open Result | 0 additional | none | none | RunResult and artifact references | not applicable | explicit open | Display metadata. | PROVEN E23 |
| Use Result as context | 0 | none | none | selected Source ID | deferred estimate at preparation | explicit | Renderer selection only. | PROVEN E01 |
| Add Source | 0 on local capture path | none | none | explicit captured bytes/reference | local estimate if later compiled | explicit | Persist candidate; connector retrieval is a separate action. | PROVEN E12 |
| Remove Source from context | 0 | none | none | selection metadata | not applicable | explicit | Deselection, not inference. | PROVEN E12/E37 |
| Switch Conversation | 0 local | none | none | local timeline and drafts | not applicable | explicit | Navigation; provider website loading separately unmeasured. | PROVEN code; NOT_TESTED UI E01/E38 |
| Restart | 0 local model | none | none | durable SQLite state | not applicable | explicit | Recovery/reconciliation; no automatic Run resume. | PROVEN core R01; NOT_TESTED Electron UI |
| Open guided Builder | 0 | none | none | public Library recipes and explicit local wizard state | not applicable | explicit | Deterministic guided setup. | PROVEN code E28 |
| Confirm configured remote Builder assistance | 1 model + 1 catalog HTTP GET | OpenRouter | configured model verified free before completion | explicit request/answers + public Library definitions; no private history/files | provider free-price guard; real invocation not tested | explicit one-shot preview consent | Interpret requested public Library structure; no execution tools. | PROVEN code E28; NOT_TESTED live |
| Open Terminal surface | 0 model; 0 PTY until Start | none | none | session metadata/transcript | not applicable | explicit | Renderer/read only. | PROVEN E01/E16 |
| Start Terminal | 0 model; 1 Shell PTY | none | none | project cwd, platform shell | no Nodus model usage | explicit authorized | Free interactive Shell. | PROVEN code/core E16/R03 |
| Stop | 0 new model | none | none | owned live Run/session ID | prior work may already have consumed quota; final count unknown | explicit | Cancellation/termination. | PROVEN code E10/E19; NOT_TESTED UI |
| Retry | 0 until explicit new dispatch; new CLI invocation if rerun | chosen CLI or remote Builder | requested profile/config | new snapshot or guarded vendor resume | unknown internal requests/cost | explicit | No automatic adapter Run retry loop. | PROVEN code E09/E14/E28; NOT_TESTED UI |
