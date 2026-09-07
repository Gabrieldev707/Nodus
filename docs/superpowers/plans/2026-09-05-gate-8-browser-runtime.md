# Gate 8 — isolated Browser runtime

## Design and acceptance

Implement MASTER_SPEC sections 13, 73 and 83. Core owns project/session policy, metadata, observations and Activity. Electron implements a narrow runtime port; no Electron object, arbitrary JavaScript or shell command crosses preload. The existing Browser node gets a neutral contextual inspector.

Each actively opened Browser uses a unique in-memory Electron session, never a personal/default partition. A lazy dedicated browser window renders only after explicit open; it has no preload, no Node integration, context isolation, sandboxing and normal web security. Limit managed browser sessions to three. Restart preserves metadata/observations but marks old sessions stopped; no automatic restoration of authenticated state or navigation.

The user explicitly grants exact HTTP(S) origins when creating a session. Core validates navigation, and Electron independently denies requests/redirects/frame navigation outside that allowlist. Credentials in URLs, file/javascript/data schemes, popups, downloads and browser permission requests are denied. Localhost is supported only as an explicitly granted origin. No personal history, cookies, credentials or authenticated provider content is used by acceptance tests.

Read/snapshot is an explicit bounded text observation (URL, title, timestamp, session/project, optional same-project Run, actor identity). It never executes instructions from page text or dispatches a Handoff. Browser page data is labeled untrusted. Screenshots for visual acceptance are synthetic and remain disk artifacts.

## Tasks

- [x] Domain schemas, exact-origin policy and adversarial unit tests.
- [x] Versioned policy/observation migration, Browser repositories and restart tests.
- [x] Renderer-independent BrowserService and runtime port; ownership/capacity/state/provenance/Activity tests.
- [x] Hardened Electron runtime adapter with independent request/navigation/permission boundaries and cleanup.
- [x] Narrow GraphQL and trusted-sender IPC/preload contracts.
- [x] Browser inspector, explicit origin grant, open/navigate/reload/read/close controls in frozen themes.
- [x] Real Electron localhost acceptance: rendering/read/provenance, cross-origin denial, popup/download/permission denial, separate cookie jars, restart truth, no terminal authority.
- [x] Local security review, typecheck/lint/test/build/smoke and rendered evidence. Auxiliary reviewer interrupted by usage limit; not recorded as approved. See ledger for evidence.

## Documentation consulted

Public generic Electron API queries via Context7 on 2026-09-05; no repository content sent:

- [Session partitions and permission handlers](https://github.com/electron/electron/blob/main/docs/api/session.md)
- [WebContentsView](https://github.com/electron/electron/blob/main/docs/api/web-contents-view.md)
- [Web preferences](https://github.com/electron/electron/blob/main/docs/api/structures/web-preferences.md)

Installed Electron 44 type declarations remain the compile-time authority. Detailed drawing, agent click/type/upload capabilities and provider authentication remain outside Gate 8 foundation.
