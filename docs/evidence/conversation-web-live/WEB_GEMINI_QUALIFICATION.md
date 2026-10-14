# Gemini WEB qualification

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

Primary status: BLOCKED_AWAITING_HUMAN_LOGIN. Authenticated chat: NOT_QUALIFIED.

The official Gemini public page loaded in all 12 UI layout cases in the corrected packaged application. Google authentication origins are excluded by the existing embedded allowlist and the product marks embedded Google authentication unsupported. This is implementation evidence, not a live policy response from Google. No human authenticated Gemini journey or real reply has been established.

WEB_UI_001 is FIXED_AND_PUBLIC_UI_VALIDATED following explicit human approval. Exactly two product files changed: apps/desktop/src/canvas/ProviderFocusControls.tsx and apps/desktop/src/conversation/hybrid-conversation.css. The WEB Focus container now uses the remaining height instead of the legacy 48% cap and fixed 340px host cap. Existing sign-in/block reporting, reconnect and disconnect actions are visible. Reset remains behind session options and its confirmation. Open browser is prominent at blocked/required login states; the embedded action explicitly says Try isolated sign-in inside Nodus. Browser/link notices are localized for PT/EN. No authentication allowlist, credential, partition, runtime or IPC behavior was changed.

Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.

Human login through a supported browser, harmless manual message/real response, navigation, restart, logout and reply capture/Handoff remain NOT_TESTED. Gemini WEB score: NOT_QUALIFIED. No result is inferred from another provider.
