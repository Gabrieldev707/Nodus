# WEB qualification and approved frontend correction

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

| Required field | Result |
| --- | --- |
| WEB_QUALIFICATION_OVERALL_STATUS | PARTIAL_AUTHENTICATION_BLOCKED; approved UI defect fixed and validated |
| CHATGPT_WEB_STATUS | BLOCKED_BY_ENVIRONMENT |
| CLAUDE_WEB_STATUS | BLOCKED_AWAITING_HUMAN_LOGIN |
| GEMINI_WEB_STATUS | BLOCKED_AWAITING_HUMAN_LOGIN |
| CHATGPT_AUTHENTICATED_CHAT | NOT_QUALIFIED |
| CLAUDE_AUTHENTICATED_CHAT | NOT_QUALIFIED |
| GEMINI_AUTHENTICATED_CHAT | NOT_QUALIFIED |
| EMBEDDED_LOGIN_COMPATIBILITY | ChatGPT human attempts failed; exact email/code cause undetermined; Google outside existing allowlists; Claude/Gemini authenticated NOT_TESTED |
| EXTERNAL_BROWSER_FALLBACK_STATUS | ChatGPT official browser page opened; desired authenticated response NOT_QUALIFIED; Claude/Gemini live browser journeys NOT_TESTED |
| SESSION_RESTART_PERSISTENCE | Authenticated persistence NOT_TESTED |
| WEB_HISTORY_OWNERSHIP | PROVIDER; Nodus stores explicit local excerpts only |
| WEB_TO_SOURCE_CAPTURE_STATUS | Existing explicit-paste path; real reply -> approved Handoff NOT_TESTED |
| API_CALLS | 0_EXPECTED; no native API dispatch/configuration, no independent packet counter |
| PRODUCT_FILES_CHANGED | 2 approved frontend files |
| CONFIRMED_PRODUCT_DEFECTS | WEB_UI_001 FIXED_AND_PUBLIC_UI_VALIDATED |
| PROVIDER_LIMITATIONS | Separate browser session; unsupported embedded OAuth; home-URL reopen; remote history and identity not extracted |
| HUMAN_STEPS_REQUIRED | Review the corrected UI; complete supported login and harmless manual chat independently for each provider; then navigation/restart/logout and selected excerpt/Handoff checks |
| EV14_FREEZE | PASS: 498 checked, 0 mismatches |
| EV16_STATUS | NOT_STARTED |

WEB_UI_001 is FIXED_AND_PUBLIC_UI_VALIDATED following explicit human approval. Exactly two product files changed: apps/desktop/src/canvas/ProviderFocusControls.tsx and apps/desktop/src/conversation/hybrid-conversation.css. The WEB Focus container now uses the remaining height instead of the legacy 48% cap and fixed 340px host cap. Existing sign-in/block reporting, reconnect and disconnect actions are visible. Reset remains behind session options and its confirmation. Open browser is prominent at blocked/required login states; the embedded action explicitly says Try isolated sign-in inside Nodus. Browser/link notices are localized for PT/EN. No authentication allowlist, credential, partition, runtime or IPC behavior was changed.

Validation: 36/36 real packaged Electron public WEB cases: three providers, 1320x820 and 980x700 content windows, EN/PT, Pure Light/Graphite/True Black, Chromium device scale 1. All cases reached AUTH_IN_PROGRESS with official origins observed; none was authenticated. Nodus session actions and visible buttons stayed inside the window. Host heights were 297.5-417.5px according to available space, with no 48% cap and no unused space below the host. Zero renderer errors were observed. These are public-page layout tests, not provider account qualification, Windows OS scaling certification or provider styling control. Folder selection was fixture setup only; project/node/provider/navigation controls used the real UI. No fetch/response override or fabricated authentication state was used.

## Validation and limits

15/15 existing offline WEB boundary tests passed after the correction, lint passed with 0 errors/warnings, typecheck and isolated production renderer build passed, and git diff --check passed. The installed distribution and all frozen dist/evidence files were not replaced. The corrected EXE is a separate existing-runtime validation package. No dependency was installed. Full authenticated journeys remain incomplete and no login-page result is promoted to PASS. Raw profiles, screenshots, process details, build logs and authentication/account content are excluded from the repository evidence.

## Independent experience scores

| Dimension | Score |
| --- | --- |
| ChatGPT WEB authenticated experience | NOT_QUALIFIED |
| Claude WEB authenticated experience | NOT_QUALIFIED |
| Gemini WEB authenticated experience | NOT_QUALIFIED |
| Authentication comfort | NOT_QUALIFIED |
| Browsing comfort with a real conversation | NOT_QUALIFIED |
| Persistence | NOT_QUALIFIED |
| Authenticated provider switching | NOT_QUALIFIED |
| Visual integration of authenticated provider experience | NOT_QUALIFIED; public shell layout passed 36/36 cases |
| Overall authenticated experience | NOT_QUALIFIED |

The observed layout correction is demonstrated by geometry and control visibility, not an invented authenticated score. Nodus does not control the provider's native styling. Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.

Stop for human review. No API, Builder, MCP or EV16 pass follows this report. Code/report changes remain local until separately requested publication.
