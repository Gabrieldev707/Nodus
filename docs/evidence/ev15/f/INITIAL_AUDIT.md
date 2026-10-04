# EV15-F initial functional inventory

Baseline verified before production edits: `f16d8c7ac294ffd05f02087b2cfc7ac606005efc`, branch `codex/ev14-full-regression-product-audit`, upstream divergence 0/0, no tracked changes. Fifty pre-existing EV14 raw untracked files remain excluded. E report and authoritative F request read in full.

| Surface | Existing implementation and functional entry |
| --- | --- |
| Canvas, Inspector, connections | CanvasWorkspace, CanvasSurface, CanvasInspector, ConnectionInspector; node keyboard selection and structural commands |
| Conversation | NodeVisualSurface Conversation Focus; explicit excerpts, Sources, History capture, Send to Agent; isolated provider controls |
| Terminal | NodeVisualSurface Terminal, PTY runtime; separate explicit execution |
| Files | ContextInspector; browse/text/diff, explicit selected files |
| Browser | BrowserInspector; isolated surface, explicit research Sources |
| Note | ContextInspector; saved document separate from local draft |
| Diagram / Architecture | DiagramEditor; saved document, documentation-only relationships and explicit Source |
| History | HistoryView; immutable archive import/capture, Source/new Handoff, provenance |
| Library | LibraryView; 15 built-ins, Recipes, search, Favorites, versioned My Library |
| Builder | StartBuilder; guided deterministic flow, optional remote consent/schema, Draft/Preview/Apply |
| Paths | PathControls; selection/focus/metadata, Save as Blueprint, Duplicate as Draft |
| Sources | SourcePanel; explicit inclusion, provenance, inspect/delete; ResearchFindings |
| Handoffs | SendToAgent, ContextHandoff, ExecuteWithDialog; immutable exact context preview |
| Results | RunWorkspace; status/diff/log, explicit return to a selected Conversation |
| Notifications | NotificationCenter, settings/toasts; persisted records and deep links |
| Permissions | PermissionCenter and execution prompts; capability scope, once/session/persistent/revoke |
| Connections | ConnectionsView; AI accounts distinct from external integrations, protected Builder configuration |
| Usage | UsageView; local resource/activity presentation |
| Assets | Diagram-local managed assets; no standalone Assets navigation surface exists |
| Settings | AppearanceSettings, profile/sidebar/notification/capture settings via NavigationDialog |
| Command palette | CommandDialog; native modal, searchable registry, arrows/Enter |
| Focus, Quick Look, menus | FocusMode/useModalFocus, QuickLook, Canvas action menus, native NavigationDialog |
| Other important dialogs | ExecuteWith, result return, project transfer/removal, environment, layouts, source research |

Existing owners retained: SQLite repositories, WorkSession visual checkpoint (~400ms), canonical archive/Handoff snapshots, RunService ownership and vendor continuation, PermissionService, NotificationService, existing navigation and appearance settings. No parallel state systems or frontend redesign planned.

Qualification limits retained: embedded ChatGPT/Claude/Gemini authentication OPEN/UNQUALIFIED; external browser session cannot qualify connection; Claude Code live UNVERIFIED. Optional remote tests use explicit consent and synthetic/public payloads only; no existing key/auth profile is read. Native tests use fresh owned profiles and owned process trees. Earlier C/D/E evidence and failed attempts remain immutable.

Planned gates: four real native product workflows, actual keyboard/focus/modal/theme/viewport checks, renderer E2E and accessibility checks, bounded resource/responsiveness observations, real Terminal and official Codex continuation, full unique regression totals, isolated build/typecheck, baseline lint classification, frozen/canonical integrity and staged sensitive-artifact scan. Record visual/content debt without polish. Stop before G.
