# PRE-EV13 UX Refinement Round 2 Screenshot Index

Captured on 2026-09-28 from the compiled renderer with `apps/desktop/scripts/capture-pre-ev13-execution-connections.mjs`.

Provenance: deterministic local browser fixture over `apps/desktop/dist`; IPC contracts are local fakes. No Electron native launch, provider/CLI process, provider API, network request, credential, benchmark, or user profile was used. The 18 PNG files have 18 distinct SHA-256 hashes. These images prove renderer presentation and browser-level interaction only.

| File | State | Evidence |
| --- | --- | --- |
| `01-execute-with-default.png` | Execute default | Three primary cards; Codex selected; profile/model absent from the primary surface. |
| `02-codex-card-hover-selected.png` | Codex hover/selected | Interactive card affordance and OpenAI identity text. |
| `03-claude-code-selected.png` | Claude selected | Claude Code/Anthropic identity and selection state. |
| `04-api-unconfigured.png` | API unconfigured | Explicit API card, `Configure provider`, and no dispatch action. |
| `05-codex-running.png` | Codex running | Executor, active status, elapsed duration, Open Terminal and Stop hierarchy. |
| `06-claude-code-running.png` | Claude fixture | Deterministic Claude Code running presentation; not live CLI evidence. |
| `07-run-success.png` | Success | Finished headline, duration, changed-file count, and primary actions. |
| `08-run-failed-reason.png` | Failed | Operational failure hierarchy and persisted deterministic adapter reason. |
| `09-run-failed-details.png` | Failed details | Technical profile/model/context/run metadata preserved under Details. |
| `10-run-success-details.png` | Success details | Success metadata and observed file list under progressive disclosure. |
| `11-connection-idle.png` | Connection idle | Preferred final edge language before a new gesture. |
| `12-connection-drag.png` | Free drag | Temporary cable is masked by the intermediate node rather than crossing its content. |
| `13-magnetic-compatible-target.png` | Magnetic acquisition | Compatible acquired target, snapped endpoint, and preview reappearing after occlusion. |
| `14-completed-connection.png` | Completed connection | Successful create with preview cleanup and final semantic edge. |
| `15-connection-adjacent-nodes.png` | Zoomed/adjacent | Completed connection in a zoomed Canvas with nearby nodes. |
| `16-inspector-density.png` | Inspector | Representative touched right-side Inspector density. |
| `17-toolbar-icon-alignment.png` | Toolbar | Representative icon-only and icon/text toolbar alignment. |
| `18-sidebar-icon-alignment.png` | Sidebar rail | Collapsed Sidebar alignment at representative reusable icon size. |

Count: 18 PNG files. Maximum allowed: 30.
