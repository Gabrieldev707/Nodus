# Nodus terminal and agent usability correction

The reported agent surface looked like a terminal but used a noninteractive structured-task composer. Slash commands could not reach an interactive CLI. The Canvas Shell also reconstructed its output view without an authoritative cursor, used unscoped subscriptions, and estimated cell dimensions independently of xterm.

## Changes

- Added a real interactive CLI tab for Codex and Claude Code using the existing project-owned Windows PTY. The executable and safe arguments are resolved in Core; the renderer supplies only validated project and agent IDs. No arbitrary launch command is exposed over IPC. Codex uses explicit sandbox/approval settings and no shared daemon; Claude keeps its standard permission mode. No bypass flags are used.
- The interactive CLI is a separate vendor conversation. Previous structured Runs and drafts remain in Saved tasks, where review and the Nodus authorization are now inline. Claude follow-up is no longer incorrectly disabled after the earlier continuation implementation. While a structured task runs, its next draft remains editable.
- Interactive startup respects PROCESS_START and EXTERNAL_INTEGRATION_ACTION. Denial/cancellation creates no PTY. Duplicate starts share the same operation; scope and active-task state are rechecked after authorization and executable resolution. Navigation away from a pending opening cancels that request; detaching a live view preserves the process.
- Unified Canvas and workspace Shell rendering in TerminalViewport. Each attachment has a unique subscription ID; output is buffered before attachment, reconciled against the authoritative snapshot sequence, and then delivered once. The renderer fits using actual xterm cell dimensions and resizes only when necessary. Opaque theme colors and a legible light ANSI palette replace transparent rendering. Keyboard input stays owned by the terminal, including shortcuts, slash input, arrows and Backspace.
- Permission cards remain next to the agent terminal, with clear Portuguese/English copy and technical IDs in expandable details. Native CLI model choices and prompts are handled inside that CLI; the Nodus control labels now say Close/Reopen CLI. Existing fonts, three themes and icons are retained.

## Verification

- Isolated package, Electron and renderer build/typecheck: PASS. Final renderer was rechecked after the tab lifecycle adjustment.
- Lint: 56 changed TypeScript files, zero errors/warnings; git diff --check passed.
- Terminal, agent, persistence and trusted-IPC subset: 36 passed, 0 failed.
- Packaged UI: PASS using a synthetic interactive CLI on a real Windows PTY, an isolated profile and a synthetic project. Checked typing, two Backspaces, Enter, slash input, model menu and arrow selection; deny-once; cancellation by switching tabs; command preservation across Canvas/Focus with only one PTY; inline saved-task review and denied dispatch preserving its draft. Zero model requests and zero renderer errors.
- Layout/theme qualification: 1320/980/720/400px, light/graphite/true-black and Portuguese labels. Screenshots contain fixture data only.
- Full suite: 865 passed, 1 failed, 3 pending out of 869. The remaining failure is the pre-existing EV7 Sources integration case hitting its 5000ms timeout, followed by SQLite cleanup EBUSY. It repeated in the full run; isolated recheck of that unchanged file passed all 6 tests at the original timeout. This report does not claim a fully green regression suite. Known ConPTY AttachConsole helper diagnostics were retained in local logs.
- All 498 EV14 and 14 user-frozen implementation files retain their hashes. MCP, Drive, Calendar, Gmail and Notion remain frozen.

## Live state and limits

Restarted the human Nodus normally through its save/close gate and opened the corrected package on the existing agent in the project, with Terminal CLI selected. Existing agent sessions and the completed task remain visible; no test fixture or credentials were inserted into that profile. No vendor prompt, sign-in, trust acceptance or model request was performed by the agent. The actual first-use vendor path remains for the human to exercise.

The CLI uses its own history and model menu. Interactive PTY association to an agent is process-local; a cold restart retains old output in Shell history but does not automatically resume the same interactive vendor conversation. The 30-second model response is distinct from input transport; this pass does not promise a model inference latency. Source changes remain uncommitted.
