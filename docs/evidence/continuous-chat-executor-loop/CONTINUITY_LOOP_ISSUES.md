# Continuity loop issues

| ID | SURFACE | OBSERVED_FRICTION | REPRODUCTION | ROOT_CAUSE | CHANGE | VALIDATION | STATUS |
|---|---|---|---|---|---|---|---|
| CL01 | Conversation | Preparing work exits Conversation | Prepare Handoff | global execution navigation | Local inline review using existing launcher | Focused tests and native loop PASS | FIXED |
| CL02 | Result | Manual destination selection required | Complete Run | Result attachment only manual | Persisted provenance return plus reconciliation | Focused tests and native loop PASS | FIXED |
| CL03 | Composer | Send and execute not distinct | Read primary action | Only Prepare Handoff action | Separate local message save and explicit review | Focused tests and native loop PASS | FIXED |
| CL04 | Timeline | Local draft only, no sent messages | Send normal message | No local timeline | Local unselected Sources, no simulated assistant | Focused tests and native loop PASS | FIXED |
| CL05 | Notification | Opens Run outside conversation | Open outcome toast | No nested origin resolution | Deep-link actual originating node | Focused tests and native loop PASS | FIXED |
| CL06 | Modal | Informational dialogs ignore backdrop | Click outside command dialog | No dismissal classification | Noncritical backdrop dismissal; critical protection | Focused tests and native loop PASS | FIXED |
| CL07 | Pure Light | Composer merges with content | Read conversation | Flat surface hierarchy | Restrained layering and border | Focused tests and native loop PASS | FIXED |
| CL08 | Scroll | Long conversation needs stable reading position | Read old content during polling | No following policy | Only follow near bottom plus Go to latest | Focused tests and native loop PASS | FIXED |
| CL09 | Optional Run detail | Panel appeared beneath Conversation Focus | Open inline diagnostics then click close | Run z-index 70 below Focus 120 | Scope detail panel z-index 125 above Focus | Pointer open/close in final package PASS | FIXED |

CL05 final qualification also preserves the exact notification Run ID through existing navigation and focuses its actual timeline card. See FINAL_NATIVE_CHECK.json and screenshot 26.

The narrow sidebar click rejected while Inspector was modal/inert was expected ownership, not a product defect. Escape closed Inspector; the same Settings button then accepted pointer input. Two final native launch attempts without elevation failed in the sandbox; elevated launch succeeded. These are support-environment events, not execution outcomes.
