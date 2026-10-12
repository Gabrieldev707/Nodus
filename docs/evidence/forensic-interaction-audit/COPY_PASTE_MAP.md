# Copy/paste pain map

| Transfer | Current mechanism | Required/possible/supported | Evidence |
| --- | --- | --- | --- |
| Provider web answer → Nodus Conversation | Explicit user selection/paste; no extraction/send bridge | REQUIRED for importing text through current supported local bridge; remote history unavailable | E32/E33 |
| Conversation → Codex execution | Prepare local Handoff + immutable snapshot-file path | Manual external clipboard NOT_REQUIRED; local review supported | E02/E09/E36 |
| Conversation → free Shell | User types reviewed command in free Terminal or runs structured Shell | Manual typing/copy possible; no narrative-command auto-transfer | E01/E21 |
| Codex answer → Result | No narrative extraction, only operational metadata | UNSUPPORTED narrative auto-return; answer remains log | E02/E10/R01 |
| Codex answer → next Conversation context | Open log, deliberately capture/copy desired text as Source/excerpt | Manual explicit transfer encouraged/needed for full narrative; metadata Result alone insufficient | F02 |
| Result metadata → Conversation | Automatic idempotent Source/timeline relationship | Supported; no clipboard required | E02/R01 |
| Result metadata → next Run | Use Result ID then explicit Handoff preparation | Supported; no clipboard required for metadata | E01/E36 |
| Codex output → Claude | No autonomous bridge; manual selected Source/Handoff can change recipient if available | PARTIAL manual artifacts; live Claude unavailable | E13/E14 |
| Previous Run → official Codex resume | Manually enter Nodus Run ID | ID entry required by current advanced launcher; runtime not tested | E07/E11 |
| Files → context | Explicit Source selection/resolution inside workspace | Supported; full file content need not be pasted | E12 |
| Errors → validation/next request | Operational Result carries status/failure; detailed stderr/log stays separate | Metadata supported; detailed narrative/errors can need explicit log capture | E02/E10 |
