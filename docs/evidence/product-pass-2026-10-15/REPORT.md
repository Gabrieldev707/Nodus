# Nodus — confirmed design reference and local qualification

The user confirmed VoltAgent/awesome-agent-skills. Installed macos-design-guidelines from ehmo/platform-design-skills and hig-components-controls / hig-components-layout from raintree-technology/hig-doctor using the system skill installer. Exact revisions, installed-file hashes and original licenses are recorded in docs/design/references/awesome-agent-skills/. No optional CLI, MCP server or application dependency was added. DESIGN.md now uses the confirmed reference. The earlier mistaken awesome-design-md reference files created in this pass were hash-checked and removed individually.

## Changes

Connections now uses a provider list and detail panel, with explicit observed/configured/unverified states and official icons. ChatGPT, Claude API and Gemini API actions select the corresponding native conversation; existing drafts are flushed and retained. Manual Sources and the unavailable web research state remain visible. MCP, Drive, Calendar, Gmail and Notion are listed under Deferred without activation controls; their implementation files are unchanged. Existing English/Portuguese localization, keyboard controls and theme tokens are retained.

The in-flight Claude continuation work is complete for local qualification: the official stream system/init UUID is persisted, same-project/session/profile continuation uses --resume, changed UUIDs are rejected, and a cold restart restores identity without dispatch. Launch review labels now name Claude Code correctly. This is distinct from Claude consumer web login.

## Evidence

- Isolated packages, Electron and renderer typecheck/build: PASS. Existing large-bundle warning remains; startup performance is not closed.
- Lint: 47 changed TypeScript files, zero errors or warnings.
- Claude/Codex/parser regression subset: 26 passed. Fake processes only, zero paid model calls.
- First full suite: 858 passed, 2 failed, 3 pending. Both failures were Connections assertions that caught removal of the manual Sources path and explicit unimplemented-connector status. Restored these behaviors; the targeted final rerun passed both cases. The entire suite was not rerun after that presentation correction.
- Packaged UI: PASS in an isolated profile, zero provider requests and zero renderer errors. Checks include provider selection, unsent draft preservation, bounded icon dimensions, English/Portuguese, light/graphite/true-black and 1320/980/720/400px. Screenshots use a synthetic workspace.
- Integrity: all 498 EV14 files and all 14 user-frozen feature files unchanged; three installed SKILL hashes verified.

## Boundaries and remaining work

This completes the confirmed skill installation and the reviewed Connections/Claude local changes, not the whole product backlog. No live Claude/Gemini consumer sign-in or real-account CLI request was performed. Nodus online account backend, bounded API agent tools, broader responsiveness/placeholder audit and loading improvements remain pending. MCP, Drive, Calendar, Gmail and Notion remain frozen.

The normal human application/profile was left untouched. The qualified build is an isolated test package; source changes are uncommitted.
