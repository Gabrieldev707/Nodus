# EV13-A accessibility / UX audit

Result: **PASS for practical A foundation**. Auditor: implementing agent, separate accessibility-tree, keyboard and screenshot review. No human visual review or live assistive-technology session is claimed.

## Surface review

All 23 required groups were reviewed; unchanged groups were not edited merely to touch them.

| Surface | Review basis / disposition |
| --- | --- |
| Shell | Current header names/native buttons; keyboard focus and theme screenshots. |
| Sidebar | Named native navigation controls, rail/name preservation and three-theme trees. |
| Canvas chrome | Existing native toolbar commands; node-wrapper Enter and non-tab-stop pointer handles; no XYFlow rewrite. |
| Inspector | Modal/nonmodal ownership, visible focus/40 px close targets, keyboard return and resize regressions. |
| Command Palette | Native dialog, combobox/listbox, disabled Enter, active descendant and keyboard screenshot. |
| Quick Look | Read-only preview, initial/reverse Tab, Escape return, scroller outline and retained-Inspector regression. |
| Focus Mode | Six types, focus containment/return, editor Escape ownership and representative scaling. |
| Conversation | Native labeled capture controls/local truth; composer outline; no simulated real provider history. |
| Terminal | Native/PTY owner preserved; renderer Focus route only, not live shell certification. |
| Note | Native editor; closed Historical Handoffs details no longer expose hidden Tab targets. |
| Diagram | Named tools/editor/title, modal background isolation and keyboard back; no full relationship equivalence claim. |
| Files | Native disclosure/selection controls preserved; Focus keyboard route; hierarchy work deferred. |
| Browser | Isolated/untrusted provenance and labeled actions preserved; Focus route, no external browser action. |
| Execute With | Profile-backed labels, keyboard launch and disabled API option; native nested cancellation. |
| Run / Run Result | Nonmodal focus entry/Escape/return, textual failure reason, polite headline outside elapsed timer. |
| Sources | Existing labeled forms/disclosures, selection and alerts reviewed; no new content/trust model. |
| Environment | Roving tabs, named panel, Home/End/arrows and keyboard screenshot. |
| Background Processes | Native process actions/names/disabled states and inherited Environment panel reviewed; no process operation invoked. |
| Activity | Native filter/page disclosure, text state and existing status count retained; no pagination redesign. |
| Usage | Table/header semantics, labeled project filter and keyboard return exercised with empty offline data. |
| Notification Center | Named native dialog/controls, visible textual severity/state and existing polite toast region preserved. |
| Permission Center | Native labels/decision text, named modal/keyboard cycling and existing alerts; no real permission mutation. |
| Settings | Native Appearance controls, six theme/density trees, focus ring and scaling; no preference-system redesign. |

Transfer/recovery were also reviewed for native modal/label/status behavior; transfer entry/close was exercised without importing/exporting. Real recovery/native scenarios remain outside this renderer fixture.

## Visual and semantic judgment

Ten PNGs in `a/` were opened and inspected: overlay Inspector, Quick Look, Environment tabs, palette, Execute, failed Run, three theme focus states and high scaling. Focus outlines are real keyboard states, not injected CSS. Primary visible close/back actions remain reachable in the executed cases; failed Run retains explicit text and icon, not color alone. Theme/density trees verify accessible shell/control names.

Contrast is measured by the six new token tests: ordinary primary/secondary/muted/operational text ≥4.5:1; focus and meaningful strong boundaries ≥3:1 on background/surface/secondary surface. Disabled text is visibly disabled and is not misrepresented as enabled-text AA proof. Decorative low-contrast separators are not interactive-boundary claims. User-supplied images/content are outside token proof.

Reduced motion removes nonessential transitions and animation while retaining state and controls. High scaling is CSS-viewport/DPR renderer emulation, not OS zoom certification. Native dialogs may cycle focus through browser chrome; background application controls remain unavailable, and the next Tab returns. Custom modals contain application focus; nonmodal Run does not falsely trap it.

No remaining Critical/Important A finding identified. Screen-reader/native certification and comprehensive B+ layout/performance matrices are not inferred from these results.
