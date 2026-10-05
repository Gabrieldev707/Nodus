# Nodus 0.0.1 functional boundary

Decision: internal Windows directory package ready for the separately authorized Visual Baseline Audit and Product Polish after G gates pass. This is not public release approval.

| Capability | Classification | Qualification |
| --- | --- | --- |
| Local Canvas, six primitives, Paths | SUPPORTED | Local project/session structure, explicit composition, restart/recovery; presence/edges do not start processes. |
| Library and offline Builder | SUPPORTED | Eight reusable Recipes and all fifteen built-in Blueprints; schema Preview/Apply, manual Sources, no mandatory account/model. |
| History | SUPPORTED | Explicit eligible local capture, capture policy, immutable original provenance, selected new continuation Source. |
| Handoff, Files/Sources, Note/Diagram | SUPPORTED | Explicit immutable compiled context, exact payload preview, managed local content, bounded file types/size/access and trusted paths. |
| Terminal and Result return | SUPPORTED | Explicit execution/permission, actual exit artifacts, notification, restart and selected return. |
| Codex and official continuation | SUPPORTED_WITH_LIMITATIONS | Authorized official host CLI required. Three G live opt-ins and historical F native continuation qualification; no Nodus-owned login/session substitution. |
| Claude Code | UNQUALIFIED | Live executable unavailable/unverified on this host. Capability status must remain truthful; no fallback impersonation. |
| ChatGPT embedded authentication | UNQUALIFIED | PROVIDER-AUTH-001 remains open; neither Chrome access nor surface load is authenticated Nodus evidence. |
| Claude embedded authentication | UNQUALIFIED | Same boundary; G performs no real account login. |
| Gemini embedded authentication | UNQUALIFIED | Same boundary; human official login remains required for qualification. |
| Browser | SUPPORTED_WITH_LIMITATIONS | Managed sandboxed navigation/local browsing and explicit evidence capture; website auth/embedding policy may reject a surface. |
| Remote Builder / OpenRouter / free Nemotron | SUPPORTED_WITH_LIMITATIONS | Explicit selected-data consent and protected credential; only configured free model IDs, structured schema validation, no Canvas mutation by remote text. Preserve earlier external-boundary evidence; no live G inference or provider SLA claim. |
| Google/Drive/Calendar/Mail/GitHub integrations | DEFERRED | Declared capabilities and truthful unavailable states are metadata; no implemented connector/account asserted. Optional Blueprints accept manual evidence. |
| Notifications/Permissions | SUPPORTED_WITH_LIMITATIONS | Execution/permission/recovery events and existing policy scopes; provider-login/conversation-response notification events unavailable. |
| Usage | SUPPORTED_WITH_LIMITATIONS | Local observed process/run/context counts; token heuristic, missing values remain missing. Provider billing/token/research/remote-request analytics deferred. |
| Assets | SUPPORTED_WITH_LIMITATIONS | Diagram managed images and document references; general Assets manager/discovery/lifecycle UX deferred. |
| English and PT-BR | SUPPORTED_WITH_LIMITATIONS | Central resources, preference/system/fallback/plurals, bounded real layout/keyboard checks. Original content/paths/commands/diagnostics retain identity; final wording and state-complete screenshot review deferred. |
| Accessibility | SUPPORTED_WITH_LIMITATIONS | Bounded native keyboard and AX checks; no screen-reader/WCAG certification. |
| Windows packaging | SUPPORTED_WITH_LIMITATIONS | Self-contained unsigned x64 directory package built and actually launched. Separately installed CLI tools remain dependencies for those executors. |
| Installer / signing / auto-update | DEFERRED | No installation/uninstallation wizard, update delivery, executable signing or automatic-update UI claim. |
| Visual polish / final visual baseline | DEFERRED | Authoritative debt and 220-shot next-phase plan only. |
| Formal EV14 performance certification | DEFERRED | 498 frozen hashes only; eligible final benchmark remains a separate phase. |

## Build identity and start/recovery

`release/desktop.json` is the product release metadata source, version **0.0.1**. `electron/shared/product-version.ts` supplies the same Settings display. The packager generates resources/app/package.json and copied @nodus package manifests at 0.0.1. Frozen development manifests remain historical 0.1.0 by the explicit EV14 freeze; they do not describe the shipped product. Electron's own runtime DLL/PE metadata remains Electron's version, not a signed Nodus installer/build claim.

Reproduction: compile to an isolated runtime, then set NODUS_COMPILED_DESKTOP and a new NODUS_PACKAGE_OUTPUT outside the frozen checkout and run `scripts/package-desktop.mjs`. The generated PACKAGE.json lists all 36 dereferenced runtime packages and qualifications. An existing output is refused. Real Nodus.exe launch requires no Vite server, Canvas fixture or provider account. Fresh migration, first project, clean restart, same-profile multiple launch, existing generated data, abnormal owned shutdown and reopening are in READINESS.json / FINAL_LOOP.json. No real user profile or credentials were used.

## Install/uninstall and local data

Default durable data is under Electron `app.getPath('userData')`: `nodus.sqlite`, managed data/artifacts and logs, Main remote-builder configuration and OS-encrypted credential. Chromium/provider partitions and cache also live under the selected profile, with distinct owners/directories; they are not the authoritative project/History/Result database. Locale is an atomic Main-owned locale-preference.json record. Existing appearance preferences reside in that profile's renderer storage; browser preview locale storage is a fallback only. Local source project folders remain external files and are not bundled app assets.

Deleting the application directory is not data deletion. Deleting the entire userData profile removes durable state, preferences and protected credentials as well as disposable cache; never describe that as cache cleanup or perform it implicitly. No uninstall purge exists. `--user-data-dir=<owned directory>` was exercised to isolate G; it is an advanced profile override, not a new automatic portable-data mode. The binary directory is self-contained; app data does not automatically roam beside Nodus.exe. `NODUS_DATA_PATH` is an existing advanced Core DB override and is only used in the owned final-loop harness. Native readiness uses the normal DB owner under its explicit profile.

Single-instance locking is per selected profile. Second launch returns to its owner, avoiding concurrent app-owned DB lifecycle. Startup storage rejection shows bounded English native copy and exits without deleting/resetting the DB. Native corrupt-DB injection, signed installer behavior, update/rollback and real user-profile migration are not claimed by G.
