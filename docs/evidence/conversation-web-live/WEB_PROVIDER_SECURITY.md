# WEB provider security

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

Code inspection confirms sandbox, context isolation, web security, no Node integration or privileged provider preload, exact-origin navigation, denied provider permissions/downloads and explicit external-browser fallback. Trusted Nodus IPC validates sender/project/node ownership; human confirmation requires the owned active view. No authentication/permission/security control was changed by the patch.

Existing boundary/state tests rerun after the patch: 15 passed, 0 failed, across conversation-provider.test.ts, provider-focus-runtime.test.ts and provider-surface-ipc.test.ts. These are offline mocked boundary tests, not real accounts. Renderer typecheck, all seven package/Electron typechecks and isolated production renderer build passed. Changed-component lint: 0 errors, 0 warnings. Existing bundle-size advisory remains.

Validation: 36/36 real packaged Electron public WEB cases: three providers, 1320x820 and 980x700 content windows, EN/PT, Pure Light/Graphite/True Black, Chromium device scale 1. All cases reached AUTH_IN_PROGRESS with official origins observed; none was authenticated. Nodus session actions and visible buttons stayed inside the window. Host heights were 297.5-417.5px according to available space, with no 48% cap and no unused space below the host. Zero renderer errors were observed. These are public-page layout tests, not provider account qualification, Windows OS scaling certification or provider styling control. Folder selection was fixture setup only; project/node/provider/navigation controls used the real UI. No fetch/response override or fabricated authentication state was used.

API_CALLS = 0_EXPECTED: only WEB controls were used and no native API configuration/dispatch was initiated; public-site traffic is expected. No independent packet counter is claimed. There was no paid API request, purchase, credential reuse or unattended message campaign.

Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.

No account logout/reset was performed. Authenticated cross-provider isolation and untrusted remote navigation with an account are NOT_TESTED. Requests that would require reading secrets or bypassing authentication are forbidden. EV14: all 498 hashes rechecked after isolated build, 0 mismatches. EV16: NOT_STARTED.
