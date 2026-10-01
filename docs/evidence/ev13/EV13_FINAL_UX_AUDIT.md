# EV13 final UX/accessibility audit

Date: 2026-10-01. Review: implementing agent's distinct visual/keyboard audit, **not independent human approval or live assistive-technology certification**. Product baseline remains EV13-E `5c29f71`.

## Actual visual inspection

All 39 deliberate F screenshots were opened and inspected, including six Graphite Canvas widths, three Inspector presentations, four Focus types at 1280/640, palette/Settings/Permission/Notifications/Usage/Environment/Processes/Activity, three representative surfaces in each alternate theme, Execute With and five Run/Result states, Quick Look and the operational-status overview at1440. `f/result.json` binds the actual PNGs, browser/build/script and fixtures by hash. No screenshot of a live provider/account/profile is included.

The Settings image is taken after its entry animation finishes; Note wide capture is taken with the representative saved Markdown/checklist before the separate unsaved-draft continuity assertion. The PRE-EV13 project label inherited by some views is synthetic fixture text, not a claim about current product phase or Git state. Environment's revision is likewise explicitly fixture data bound to the E baseline.

Before comparison reopened `c/before/{conversation,files,browser,note}-1280-graphite.png`. These original pre-C pixels remain unchanged. F's Conversation uses the full content area with capture settings contextual; Files uses a real navigable tree plus active Source detail instead of an undifferentiated sparse full-width tree; Browser demotes navigation/provenance into a compact header while page observation dominates; Note exposes Markdown and checklist together, with execution/context secondary. Comparison is qualitative, not a new performance or user-study result.

## Findings

| Question                          | Review outcome                                                                                                                                                       |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One coherent desktop product?     | Yes within inspected renderer scope: shared typography, border/elevation and control language across Canvas, overlays and system surfaces                            |
| Content over chrome?              | Conversation excerpt, Files active Source, Browser observation and Note working area dominate; raw Run/environment IDs stay secondary/exact                          |
| Narrow widths intentional?        | Rail retains names, shell actions progressively compress, overlays dismiss cleanly and Focus uses the available width; no mobile redesign                            |
| Inspector manageable?             | 1280 dock preserves useful Canvas;900/640 overlay remains visible/dismissible, technical geometry is disclosed rather than primary                                   |
| Node differentiation?             | Conversation bubble, Terminal shell, Note paper, Diagram grid, Files tree and Browser chrome remain recognizable without six unrelated palettes                      |
| Operational states truthful?      | Visible labels/marks distinguish running/waiting/blocked/failed; failed Run displays its deterministic reason, success keeps observed changes/Diff separate          |
| Themes and disabled states?       | Graphite, Pure Light and True Black retain readable text, perceptible boundaries, elevation and visible focus. Disabled commands/API cannot masquerade as executable |
| New inconsistency caused by EV13? | No Critical/Important introduced inconsistency found in inspected set; no visual/product fix required in F                                                           |

Keyboard assertions complement, not replace, image review: node-wrapper Enter; palette Arrow/active descendant/disabled Enter/Escape; Environment roving tabs/panel relation; Inspector ownership/Escape; Focus and Quick Look connected-origin return; native dialog tab containment; two densities/three-theme outlines; reduced motion and representative200% primary actions. Contrast unit coverage is still current. Browser native Tab cycling may momentarily visit BODY/browser chrome but must not land on another application control.

Scaling evidence uses viewport-division/DPR emulation at physical1280/900/640, not native OS scaling or complete arbitrary text-only zoom certification. Full screen-reader/infinite-canvas equivalence, all window heights and every state/theme permutation were not tested. This is not Phase U or dogfooding.

## Module-by-module final audit — 25/25

Classifications concern authorized renderer/regression scope. A PASS here is not provider/native certification. No finding was invented merely to populate a row.

| Module                     | Classification       | Current basis / retained boundary                                                                                    |
| -------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Shell                      | PASS                 | Seven widths, header/Canvas controls, no global overflow; representative200%                                         |
| Sidebar                    | PASS                 | Expanded/rail, saved collapse preference vs automatic narrow rail, names and return                                  |
| Canvas                     | PASS_WITH_KNOWN_DEBT | Six types, creation/undo/redo, connection preview, E current controlled FPS; selection/fitView debt                  |
| Inspector                  | PASS_WITH_KNOWN_DEBT | 560Canvas floor,dock/overlay/close/Escape,pin continuity,disclosure; selection latency retained                      |
| Conversation               | PASS                 | Explicit local excerpt/composer,Sources/Handoffs,themes; provider certification NOT_PERFORMED                        |
| Terminal                   | PASS                 | Normal shell Focus vs separate structured Run,keyboard containment; native PTY isolation UNMEASURED_NATIVE           |
| Note                       | PASS                 | Working area,Markdown/checklist tests,unsaved draft continuity,Sources disclosure                                    |
| Diagram                    | PASS                 | Existing structured editor/modal/keyboard-owner semantics and focused model tests; no redesign                       |
| Files                      | PASS_WITH_KNOWN_DEBT | F nested tree/long names/selected-Source detail; retained C preview;1000 first-open debt                             |
| Browser                    | PASS                 | Content-primary observation,trust/provenance,zero cosmetic create/navigate/reload; native certification separate     |
| Execution                  | NO_CHANGE_REQUIRED   | Codex/Claude/API options,disabled unconfigured API,Profiles advanced; no real dispatch                               |
| Run                        | NO_CHANGE_REQUIRED   | Structured running/failed/completed hierarchy and deterministic reason retained                                      |
| Run Result                 | NO_CHANGE_REQUIRED   | Observed changes/exact technical disclosure/Diff distinct from shell and summary                                     |
| Sources                    | PASS_WITH_KNOWN_DEBT | Explicit membership/provenance/one-source compile;200-row latency and hidden secondary instance retained             |
| Environment                | PASS                 | Overview secondary path/revision,process/activity tabs and roving semantics                                          |
| Background Processes       | NO_CHANGE_REQUIRED   | Existing ownership/actions/log bounds; deterministic Processes capture and broad tests; native metrics not certified |
| Activity                   | PASS                 | Page-bound model,readable hierarchy and tab/panel; E update isolation                                                |
| Usage                      | PASS_WITH_KNOWN_DEBT | Local honest metrics/density/table disclosures; E500 polling isolation,initial/tail data retained                    |
| Notification Center        | PASS_WITH_KNOWN_DEBT | Group/status/primary actions,modal behavior;500-record first-mount debt retained                                     |
| Command Palette            | PASS                 | Combobox/active descendant/arrows/disabled Enter/Escape,E controlled all-five<=100; universal statistic deferred     |
| Quick Look                 | PASS                 | Temporary read-only modal,tab/Escape/origin return,containment                                                       |
| Focus Mode                 | PASS                 | Four content-first surfaces plus Terminal/Diagram keyboard paths;draft/state/origin continuity                       |
| Permission Center          | PASS_WITH_KNOWN_DEBT | Request context/deny-allow semantics and modal regression; EV12 native permission performance debt unchanged         |
| Settings                   | PASS                 | Three themes/two densities,visible focus,reduced motion,200%close; no synthetic200-result registry claim             |
| Import / Export / Recovery | NO_CHANGE_REQUIRED   | F transfer entry points/names,passing broad bundle/recovery/path tests; actual native roundtrip not recertified      |

Final count:25 audited;0 FAIL;no new Critical or unresolved EV13 Important module finding.

## Debt retained

- Node selection remains **UX_DEBT_NON_BLOCKING** (E visible89.3/settled125.0 ms, fitView-related geometry disclosures).
- Notification500 first mount retains valid711 ms tail; Files1000 initial open265.1 ms; Sources200 open116.6/selection125.5 ms remain **UX_DEBT_NON_BLOCKING**.
- Hidden secondary Sources panel remains **KNOWN_ENGINEERING_DEBT**; not falsely resolved by F visual review.
- Conversation provider bridge/login/session persistence certification is **NOT_PERFORMED**.

Result: **PASS_RENDERER for the actual inspected visuals and practical accessibility scope**, with no new Critical/Important UX finding. Final renderer acceptance/closure is governed by `EV13_FINAL_REGRESSION.md`; known native/historical debts do not disappear. No redesign, additional optimization, real-provider call or Phase U was performed.
