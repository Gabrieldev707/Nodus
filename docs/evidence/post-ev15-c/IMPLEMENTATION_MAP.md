# Post EV15-C implementation map

Baseline: 256f0a8, codex/ev14-full-regression-product-audit. Human product decision: 2026-10-04. EV15-A/B/C historical results remain authoritative. EV14 certification remains frozen.

| Concern | Existing implementation | Extension |
| --- | --- | --- |
| Six primitives | domain/entities.ts, schemas.ts | Preserve enum and XYFlow |
| Conversation card/Focus | canvas/NodeVisualSurface.tsx, spatial/SpatialNavigation.tsx | Restrained controls in existing component |
| External providers | main/provider-external-runtime.ts, provider-surface-ipc.ts | Explicit fallback retained |
| Provider sessions | main/provider-surface-runtime.ts, shared/provider-surface-policy.ts | Managed Focus WebContentsView; isolated partitions |
| History/import | domain/conversation-archive.ts, core/archive-service.ts, persistence/archive-repository.ts | Existing explicit capture/import; immutable hashes |
| Sources/context/Handoff | orchestration/source-service.ts, context-service.ts, context-handoff-service.ts, handoff-service.ts | Compile selected data, verify provenance |
| Execution/results | structured-run-service.ts, core/application.ts, execution/RunWorkspace.tsx | Real preview before Run, explicit return |
| CLI/PTY | terminal-runtime/codex-adapter.ts, provider-cli-adapter.ts, claude-adapter.ts, shell-adapter.ts, process-manager.ts | Official adapters and permission gates |
| Canvas/document | canvas-structure.ts, canvas-structure-service.ts, editor-store.ts | Transactional Path insertion; original document retained |
| Connections | entities.ts contextPolicy, canvas/SemanticEdge.tsx | Relationship semantics, no dispatch |
| Settings/navigation | App.tsx, Sidebar.tsx, work-session.ts | Existing shell for Library and Connections |
| Permissions/notifications | permission-service.ts, notification-service.ts | Existing meaningful trust boundaries |
| SQLite/migrations | database.ts, migrations.ts | Additive Library/Path/draft persistence |
| Core/renderer/GraphQL | application.ts, graphql/api.ts, main IPC, preload/index.cts, env.d.ts | Trusted-main-frame commands with schemas |
| Events/logging | events, Activity projector, runtime log storage | No secrets or profile data in evidence |
| Tokens/tests | appearance/tokens.css, primitives.css, canvas.css; Vitest/native Playwright | Existing themes, modal focus, isolated build |

SPEC DEVIATION — PROVIDER FOCUS: later human decision permits embedded provider surface; EV15-B external mode remains valid. Public page load is not authentication. Google OAuth embedded user agents are unsupported; no cookie transfer/auth inference.

SPEC DEVIATION — OPTIONAL BUILDER INTELLIGENCE: optional intent/structured-research proposals only. Library/Builder remains deterministic. Model output must pass schema/Library/capability checks before Preview and Apply; no executor or direct graph authority.

Fresh feasibility spike: Electron 44.2.0 WebContentsView, default GPU/security, isolated test profiles, no preload/credentials. Public load events completed for all three. Claude/Gemini captures succeeded; ChatGPT capture returned UnknownVizError. Login, authenticated restart and chat are unverified. No supported external-auth session transfer is available. Authentication-dependent dogfood requires a human sign-in.
