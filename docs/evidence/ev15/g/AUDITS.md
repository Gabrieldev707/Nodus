# EV15-G independent product audits

Baseline: EV15-F `9b2bf282cbb2f2b4756935c701bf4a651cab3f12`. The pre-edit inventory is in INITIAL_AUDIT.md. This audit reviews source owners and boundaries; the final native receipts and tests supply bounded behavioral evidence. It does not replace external provider qualification, screen-reader certification or EV14 performance certification.

## Engineering and ownership

| Area | Authoritative owner / review result |
| --- | --- |
| Desktop shell and navigation | `src/App.tsx`, navigation hooks/dialogs, Core WorkSession/navigation repositories. Temporary views and locale updates retain the mounted Canvas/session. No second project/session store introduced. |
| Canvas and six primitives | Domain node schema, Canvas EditorContext/store, Core structure/runtime services. Exactly CONVERSATION, TERMINAL, NOTE, DIAGRAM, FILES, BROWSER. Geometry/edges remain visual/context relationships; visual presence does not start a process. |
| Conversation | Existing provider surface bridge and explicit local selections. Connect/open/surface visibility are distinct from authenticated state. Send to Agent creates an explicitly reviewed Handoff; provider content cannot invoke privileged execution. |
| Files and Sources | Core/context repository and trusted Main IPC. Workspace path containment, text/binary/size/error handling and explicit selected Sources remain intact. Canvas membership does not select every file. User paths/Git refs/content are retained literally. |
| Notes and Diagram | Existing context/diagram service and immutable saved-source revisions. Draft/saved identity stays distinct. Managed Diagram images are content-addressed local assets, not a replacement Files repository. |
| History | Archive service/repository remains separate from compiled continuation context. OFF/ASK/ALWAYS capture policy, explicit eligible local capture and original provenance remain unchanged. Using an archive as Source creates an explicit new selection. |
| Handoffs / execution / Results | Existing Core dispatcher/context compiler, terminal-runtime adapters, repository snapshots. Exact preview hashes, explicit Run/permission gates, official executor lineage, immutable Result/context artifacts. No renderer child_process or provider dispatch path added. |
| Library / Builder / Paths | Domain Recipes/Blueprints and existing Core LibraryService/repositories. Preview persists a draft without changing Canvas; Apply adds schema-valid structure atomically. Remote proposal remains consented/schema-validated input to the same owner. Fifteen native scenarios and independent contracts in BLUEPRINT_CONTRACTS.md. |
| Browser | Existing sandboxed managed Browser runtime with origin/navigation/permission gates; no privileged preload in remote contents. Saving a URL/evidence Source is explicit. |
| Migrations | Existing infra-sqlite schema/migration owner; G adds no DB schema or data rewrite. Fresh packaged migration plus existing-profile restart/abnormal restart pass; complete migration/recovery regressions retained. |
| Events and cleanup | Existing unsubscribers, polling disposal, WebContents/process cleanup, Core stop, permission expiry and recovery owners reviewed. Locale uses useSyncExternalStore with removals for subscriptions and a single durable Main preference owner in desktop. Browser preview fallback is not a second desktop authority. No parallel services or broad component refactor. |

Large App/ContextInspector/NodeVisualSurface and repeated modal presentation remain engineering/visual debt, not a reason to change healthy ownership. The locale hook updates copy without remounting the session. Canonical values, DOM IDs, CSS type classes, source bytes and executor instructions remain unchanged by translation. Seven formerly implicit select options were given explicit canonical values so PT-BR labels cannot change stored permission/process filters. Permission decisions have SSR and real EN/PT-BR policy-save checks. Focus/command memo dependencies now include locale.

## Settings, Connections, notifications, Usage and Assets

| Setting/surface | Data owner | Persistence and functional boundary |
| --- | --- | --- |
| Theme/fonts/density/motion | Existing renderer appearance preference | Existing local preference/reset owner; G adds language control in the same dialog. General/Appearance navigation density remains visual debt. |
| Language | Trusted Main `locale-ipc.ts` / `locale-preference.json`; renderer locale subscription | Explicit en/pt-BR/system; atomic validated record with fsync/replace, confirmed writes/startup hydration. Browser-only preview uses nodus.locale.v1. System/fallback/error remain visible; actual clean/abnormal restart and malformed record recovery. Does not rename project/file/Path/History content. |
| Profile/sidebar/session/favorites/layout | Navigation preferences and existing local appearance profile owner | Each existing owner retained; shared navigation routes expose the same setting rather than independent copies. Session/project data stays in Core/repositories. |
| History capture | Archive settings service/repository | Same OFF/ASK/ALWAYS owner across Settings and capture controls. No provider scraping or automatic transcript capture added. |
| Notifications | Core notification settings/global plus project overrides | Supported durable execution, permission and recovery events; native Result target/read behavior plus projector/settings regressions. Provider/auth/remote Builder errors are inline; conversation-response and provider-login notifications are not promised. |
| Permissions | Core permission service/repositories | Allow once, session/project/global policy and revocation retain one authority. Localized display stores canonical ALLOW/ASK/DENY. No UI label is a capability identifier. |
| Executors | Existing project execution-profile repository / Core | Real Terminal and official Codex are qualified; Claude executable qualification remains unavailable. No automatic fallback executor. |
| Remote Builder credentials/config | Trusted Main service; safeStorage encrypted file and sanitized JSON configuration | Explicit remote data consent precedes request; fail closed if OS protection unavailable. No plaintext fallback, renderer token readback, or cache-based auth assertion. G does not use live credentials. |
| Connections and GitHub route | One existing ConnectionsView and capability service | AI Accounts and External Integrations remain separate; browser opening keeps UNKNOWN. GitHub/Google/Drive/Calendar/Mail metadata does not imply a connector/authenticated account. Two navigation routes to one owner are recorded as navigation debt. |
| Usage | Core UsageSnapshot, managed process samplers and durable run/context counters | Root managed Terminal/Browser process samples, sampled peak and lifecycle durations are actual observations with exclusions. Context token count is explicitly heuristic. First/unavailable CPU/RAM/cost/provider-token metrics remain unavailable; no billing or free-price zero invented. Remote request/cost dashboard is deferred. Number formatting/content polish remains future debt. |
| Assets | Diagram managed asset store / Diagram document | Imported local Diagram images, their hashes and managed references persist beside local app data. Files and selected Sources/Results retain separate provenance owners. A general asset catalogue/garbage-collection UX is deferred; existing Assets wording/discovery is audited as product debt. |

No conflicting new state owner or dead G setting was found. Visual Settings duplication is not classified as a functional blocker. The explicit locale failure message avoids a false saved state when storage is unavailable.

## Security review

| Boundary | Decision / evidence |
| --- | --- |
| Privileged renderer navigation | G corrects the prior broad file:// allowance: only the configured renderer document pathname, no file host/UNC; same-document query/hash permitted. Unit test rejects other local documents, malformed and remote URLs. Development URL/fixture flags are ignored by packaged startup. |
| Electron renderer/preload | Existing contextIsolation, sandbox and nodeIntegration=false retained. Typed preload exposes bounded methods; trusted sender/origin checks remain in IPC. No arbitrary renderer shell/filesystem bridge added. |
| Provider WebContents | Provider partitions, sandbox, no privileged preload, deny permission handlers and controlled navigation/popups remain. No provider session was accessed to fabricate G authentication evidence. |
| Browser/external links | Existing navigation protocols and origin rules, permission-aware Browser service and trusted external-open boundary retained. External browser launch is not Nodus auth. |
| Execution and child_process | Core trusted dispatcher/permission gate; payload schema and project/session scope precede process creation. Result originates in observed executor artifacts. Terminal final loop and three live Codex tests pass; model prose is not Result evidence. |
| Remote consent and secrets | Explicit selected data disclosure, free-only configured models/no paid fallback, schema-valid proposal gate and protected Main-only storage retained. G has no remote inference or secret read. Canonical staged blob scan and artifact allowlist required before commit. |
| DB/file access | Main/Core repositories own DB; Files/context containment and immutable Source revision checks retained. Same-profile single-instance lock prevents a second application owner. Startup failure gives a bounded message, stops Core and quits without resetting durable data. |
| Logging | User-visible errors keep useful diagnostics; no G secret logging, raw startup SQL/path/credential dump, developer console pane or accidental stack surface introduced. Receipt allowlist excludes profiles/DB/cookies/storage. Detailed log/content classification below. |

No new Critical issue or Important functional blocker remains after the final gates. The startup catch is source-reviewed; destructive corrupt-database testing was not performed. It does not prove every OS storage failure mode or signed installer behavior.

## Failure boundaries and command semantics

Files/Browser/provider failures remain scoped; History/Library/Builder errors retain their durable owners and reject malformed proposals. Pending modal guards prevent duplicate Apply/Run; process failure/interrupt is recorded rather than converted to success. Notification missing-target handlers preserve the notification and return bounded failure. Settings corruption falls back locally. Catastrophic startup does not delete/reset the DB; renderer display failure does not authorize a durable rewrite. These are bounded source/full-suite checks, with native malformed locale, invalid Builder proposal and abnormal shutdown cases; no exhaustive crash-injection claim.

Open navigates a known entity; Open browser/Open externally starts an explicitly external surface, never an auth confirmation. Connect requests a provider surface/relationship, never execution. Send to Agent/Prepare Handoff compile explicit selections; Add to Handoff/Use as Source select context, never Run. Run dispatches only after preview/permission; Stop targets an owned live Run. Copy/Copy link copy current data, Details exposes diagnostics. Edges do not implement any of these actions implicitly.

## Overlays, content and accessibility

Machine-readable inventories enumerate source occurrences, not unique runtime dialogs or state-complete button screenshots. Native receipts cover Settings, Permission Center, Notifications, Builder, all six Focus surfaces, exact Handoff/Run review, and Result navigation. Keyboard modal containment, Escape where tested, return-to-Canvas and command focus are checked with actual rendered controls and AX trees. Historical F navigation/Inspector/Quick Look tests remain preserved. Untested destructive/remote-auth modal states are not upgraded to native PASS. Screen-reader and WCAG certification remain unqualified.

`CONTENT_CLASSIFICATION.json` labels catalogue/literal occurrences USER_FACING or ADVANCED_DETAIL using reproducible heuristics. Manual review confirms residual literals are punctuation, language self-names, font samples, Markdown examples, shell prompt and stable icons. Dynamic project names, commands, file paths, refs and raw technical exceptions are excluded from translation. Internal render-count attributes are DEBUG_ONLY instrumentation, not visible product text. Useful raw JSON/schema/IDs/provenance/logs in explicit details are ADVANCED_DETAIL / USER_REQUIRED. No clearly accidental G debug panel or secret payload appeared in primary native surfaces. Technical enum/ID density and wording remain recorded visual/content debt; the classifier is an audit aid, not a guarantee that every generated runtime string is localized.

## Governance and specification

EV14 freeze remains 498 files; C/D/E/F evidence and failed runs are preserved byte/canonical-blob verified. Historical F counts are not added to G. Failed G attempts remain in ATTEMPTS.md and selected raw logs/receipts. Provider auth OPEN/UNQUALIFIED and Claude live UNVERIFIED remain unchanged; external Chrome access is not embedded auth. Product version 0.0.1 is a functional target/internal package, not a published release. No installer/updater/signing, final screenshot baseline, visual redesign or EV14 recertification was performed. Independent readiness categories and remaining debt appear in STATUS.json / RELEASE_BOUNDARY.md. PASS authorizes one normal commit/push only, then STOP.
