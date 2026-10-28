# Session usability confusions

| ID | FLOW | SCREEN | GOAL | VISIBLE_OPTIONS | CONFUSION | SEVERITY | FIX | VALIDATION |
|---|---|---|---|---|---|---|---|---|
| UX-01 | Create Shell | Foundation Environment panel | Reach a prompt | Type/profile/create, then Canvas node | Node creation was a ritual for a simple Shell | High | Project Terminal launcher starts a free Shell | Real headed prompt and unchanged Canvas node count |
| UX-02 | Create agent | Foundation session list | Choose ongoing work | Raw UUID/state | Identity looked like backend data | High | Friendly deterministic names and local rename | Metadata tests and headed list |
| UX-03 | Finish task | Foundation Run inspection | Read answer | Run/Result detour | Actual narrative was secondary | High | Primary stored narrative and per-session task timeline | Real Codex answer/Result pointer qualification |
| UX-04 | Switch and return | Initial productization build | Retain written task | Shell/Codex rows | Stale list draft overwrote the saved task | High | Authoritative hydration and guarded persistence before input | Failure retained; corrected headed switching/close/restart passed |
| UX-05 | Create agent | Initial launcher close | Type immediately | New session button retained focus | Modal restoration displaced input focus | Medium | Focus after hydration and launcher close | Headed ready-input assertion |
| UX-06 | Close session | Session controls | Leave view safely | Close vs Stop | View closure could imply process destruction | High | Close view/Hide distinct from Terminate Shell/Stop | Headed lifecycle and restart |
| UX-07 | Review context | Review dialog | Know what is sent | Item count | Task itself could be mistaken for an attached Source | Medium | Selected-item count plus this task, full exact context in Details | Review assertions and explicit-source tests |
| UX-08 | Use existing work | Project sidebar + Terminal | Understand session meaning | WorkSession recents, logical agents, Shells | Existing WorkSession and AgentSession names still overlap conceptually | Medium | Local Terminal scope and documented owners | Open residual: broader navigation naming belongs to human review |
| UX-09 | Read complex reply | Agent response | Read code/Markdown | Safe prose text | Markdown remains literal and final response is batch-delivered | Medium | Main body font/full saved response; no unsafe HTML | Open residual: richer safe rendering and streaming need a later bounded pass |
| UX-10 | Change model/profile | New session | Preserve configuration | Saved profile/editor | Editing a referenced profile can block old continuation | Medium | Explain immutable configuration and new-session requirement | Existing drift tests; residual discoverability cost |
