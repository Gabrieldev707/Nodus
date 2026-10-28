# WEB provider issues

Date: 2026-10-13. Baseline: c880c5db2f35113346f51e92da2279ee21c25472. Branch: codex/nodus-brand-integration.

| Issue | Status | Evidence / limit |
| --- | --- | --- |
| WEB_UI_001: clipped host and hidden session actions | FIXED_AND_PUBLIC_UI_VALIDATED | Two approved frontend files; 36/36 packaged public UI cases |
| ChatGPT human Google login failed | BLOCKED embedded journey | Existing navigation allowlist excludes Google; no bypass |
| ChatGPT email/code and browser connection failure | USER_REPORTED; CAUSE_UNDETERMINED | Code did not arrive/flow did not progress; exact provider error unavailable |
| External browser fallback | PAGE_OPEN_OBSERVED; CHAT_UNVERIFIED | Official browser page appeared; session remains separate |
| Authenticated restart/same-chat/logout | NOT_TESTED | Real account/reply gate missing |
| Claude/Gemini accounts | AWAITING_HUMAN_LOGIN | Public layout validated independently; no inherited account PASS |
| Test initially expected disconnected host removal | HARNESS_CORRECTED | Real product hides the host; corrected visibility assertion, no product behavior change |

WEB_UI_001 is FIXED_AND_PUBLIC_UI_VALIDATED following explicit human approval. Exactly two product files changed: apps/desktop/src/canvas/ProviderFocusControls.tsx and apps/desktop/src/conversation/hybrid-conversation.css. The WEB Focus container now uses the remaining height instead of the legacy 48% cap and fixed 340px host cap. Existing sign-in/block reporting, reconnect and disconnect actions are visible. Reset remains behind session options and its confirmation. Open browser is prominent at blocked/required login states; the embedded action explicitly says Try isolated sign-in inside Nodus. Browser/link notices are localized for PT/EN. No authentication allowlist, credential, partition, runtime or IPC behavior was changed.

The patch fixes the confirmed viewport/control defect. It does not claim to repair email delivery, Google authentication compatibility, account selection or embedded/external session transfer. No unrelated product change was made. Authentication, real chat responses, logout, authenticated return to the same chat and authenticated restart persistence remain unqualified. No provider DOM, cookies, tokens, passwords or private account history were extracted. Public webpage loading is not authenticated integration. The browser session is separate from Nodus. No API, CLI or Builder credentials were reused.
