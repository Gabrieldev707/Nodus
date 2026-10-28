# ChatGPT WEB qualification

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

Primary status: BLOCKED_BY_ENVIRONMENT. Authenticated chat: NOT_QUALIFIED.

The human attempted Google and email/password login and reported failure. The current local Nodus unsupported-navigation fallback was observed. The human subsequently clarified that Chrome opened but connection was not completed, and that the email attempt did not deliver the code or advance recognizably. No exact provider error/code was supplied. The delivery/login cause remains UNDETERMINED; no provider-policy diagnosis is invented. Google authentication is outside the existing embedded origin allowlist.

The existing Open browser action was exercised and the official ChatGPT browser page appeared. This proves launch/page visibility; the desired account's successful authenticated response remains unverified. PASS_EXTERNAL_BROWSER_ONLY and PASS_EMBEDDED_AUTHENTICATED are not justified.

WEB_UI_001 is FIXED_AND_PUBLIC_UI_VALIDATED following explicit human approval. Exactly two product files changed: apps/desktop/src/canvas/ProviderFocusControls.tsx and apps/desktop/src/conversation/hybrid-conversation.css. The WEB Focus container now uses the remaining height instead of the legacy 48% cap and fixed 340px host cap. Existing sign-in/block reporting, reconnect and disconnect actions are visible. Reset remains behind session options and its confirmation. Open browser is prominent at blocked/required login states; the embedded action explicitly says Try isolated sign-in inside Nodus. Browser/link notices are localized for PT/EN. No authentication allowlist, credential, partition, runtime or IPC behavior was changed.

ChatGPT passed 12/12 public UI layout cases in the approved patch matrix. Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.

Score for the authenticated ChatGPT WEB experience: NOT_QUALIFIED. The layout defect is resolved separately from the failed login journey. Navigation/restart/logout and a real chosen reply -> Source -> approved Handoff remain NOT_TESTED.
