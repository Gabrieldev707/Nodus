# WEB provider preflight

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

| Provider | Official URL | Partition | Exact HTTPS main-frame origins |
| --- | --- | --- | --- |
| ChatGPT | https://chatgpt.com/ | persist:nodus-provider-chatgpt | chatgpt.com, auth.openai.com |
| Claude | https://claude.ai/ | persist:nodus-provider-claude | claude.ai |
| Gemini | https://gemini.google.com/ | persist:nodus-provider-gemini | gemini.google.com |

WEB uses a sandboxed isolated WebContentsView in Focus. Canvas opens Focus rather than embedding the website. Provider changes/leaving Focus close the active view, clear human-confirmed gateway metadata and retain the persistent partition. Reopening loads the provider home URL; there is no stored remote conversation ID. Same-chat/account restoration must be checked by the human. Browser fallback sends only the fixed official URL to the OS browser; its session is not transferred.

Google authentication origins and popups are outside the embedded supported path. This is product policy/configuration evidence, not proof that a provider rejected Electron. Failed navigation/loading exposes browser/retry controls. Human sign-in reporting sets USER_CONFIRMED, not server-verified identity. No such reporting was fabricated in qualification.

WEB_UI_001 is FIXED_AND_PUBLIC_UI_VALIDATED following explicit human approval. Exactly two product files changed: apps/desktop/src/canvas/ProviderFocusControls.tsx and apps/desktop/src/conversation/hybrid-conversation.css. The WEB Focus container now uses the remaining height instead of the legacy 48% cap and fixed 340px host cap. Existing sign-in/block reporting, reconnect and disconnect actions are visible. Reset remains behind session options and its confirmation. Open browser is prominent at blocked/required login states; the embedded action explicitly says Try isolated sign-in inside Nodus. Browser/link notices are localized for PT/EN. No authentication allowlist, credential, partition, runtime or IPC behavior was changed.

Validation: 36/36 real packaged Electron public WEB cases: three providers, 1320x820 and 980x700 content windows, EN/PT, Pure Light/Graphite/True Black, Chromium device scale 1. All cases reached AUTH_IN_PROGRESS with official origins observed; none was authenticated. Nodus session actions and visible buttons stayed inside the window. Host heights were 297.5-417.5px according to available space, with no 48% cap and no unused space below the host. Zero renderer errors were observed. These are public-page layout tests, not provider account qualification, Windows OS scaling certification or provider styling control. Folder selection was fixture setup only; project/node/provider/navigation controls used the real UI. No fetch/response override or fabricated authentication state was used.

Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.

Source references: provider-surface-policy.ts, provider-focus-runtime.ts, provider-focus-ipc.ts, ProviderFocusControls.tsx and HybridConversation.tsx in the existing desktop implementation.
