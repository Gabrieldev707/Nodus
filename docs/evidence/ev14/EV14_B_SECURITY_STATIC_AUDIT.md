# EV14-B security and governance static audit

Status: **PASS for EV14-B static/unit checks**. No EV12 native security investigation or real-provider use occurred.

| Invariant | Evidence | Result |
| --- | --- | --- |
| Renderer isolation and CSP | `electron/main/window-options.ts`, `browser-security.ts`, `apps/desktop/index.html`; eight-package build verified CSP and preload/main artifacts | PASS static/build |
| Trusted IPC caller | `electron/main/index.ts` binds handlers to the owned `webContents` and main frame; IPC handlers reject untrusted events | PASS static/unit |
| IPC/GraphQL input validation | Domain/Zod parses in Canvas, context, terminal, execution, permission, bundle and browser handlers; GraphQL resolvers parse registered domain inputs | PASS registered tests/static review |
| Project path and symlink boundary | `context-surface-service.ts` rejects absolute, traversal, separator and null paths, resolves real paths and checks workspace containment; corresponding integration tests passed | PASS unit/integration |
| Permission and import/export authority | `permission-service`, `project-bundle-service`, EV12 IPC and domain schema tests passed; imported source paths remain validated service inputs | PASS unit/integration |
| Browser privilege | Unique nonpersistent partition; sandbox/isolation on; no preload or webview; external window opening denied | PASS static/unit; native browser lane later |
| Provenance and redaction | Context/Sources tests, safe evidence/redaction tests in the supported `node:test` partition passed | PASS offline |

The supported partition ran 22 EV12 files and 176 assertions, including path safety, validity, redaction and policy oracles. This does not promote prior EV12 native certification or demonstrate live provider security. Source scan found no new renderer direct filesystem/child-process/database import or secret-bearing debug print in the examined TS/TSX product scope. No credential values were read or logged.

SECURITY_GOVERNANCE_STATIC_AUDIT: **PASS within EV14-B**; 0 new Critical and 0 new Important static security findings. Later renderer/native and Phase U lanes remain unmeasured here.
