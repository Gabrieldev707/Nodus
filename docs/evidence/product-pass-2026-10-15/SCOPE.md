# Product pass — 15/10/2026

User approved remaining usability, authentication groundwork, Claude/Gemini supported flows, agents, performance and a reviewable checkpoint. Added design request: adopt the macOS/HIG skills listed in the user-confirmed VoltAgent/awesome-agent-skills catalog.

Frozen by explicit latest user request: MCP, Google Drive, Google Calendar, Gmail and Notion. Preserve implementation; no development, live integration validation, transport publication or new OAuth setup for these features. Existing local tests may run as regressions. Source hashes are preserved in FEATURE_FREEZE.json. Per-agent Git diff remains future.

Active work: Connections layout and provider entry paths, responsive controls and placeholders; supported Claude/Gemini account/API paths; reviewed Claude Code continuation; bounded API agent tools; optional Nodus identity provider configuration and protected sessions; loading improvements; documentation, validation and organized commits.

External prerequisites must remain explicit: no account backend currently exists. Live sign-in requires human credentials/consent; no fake login, verification code or successful provider response is permitted. Existing data and 498 EV14 frozen files stay intact.
