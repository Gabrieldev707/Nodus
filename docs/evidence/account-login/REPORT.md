# Nodus account entry screen

Date: 2026-10-14. The human confirmed that no Nodus identity service exists yet.

## Delivered

An in-app Nodus account screen with the existing approved logo, Sign in/Create account choices, the official Google identity icon, email/name form, local-access and local-profile paths. It follows the existing light, graphite and true-black palettes. It is reachable from the sidebar, settings search/commands and the local profile editor. Existing projects and local profile persistence are preserved.

Method/intent switches retain the typed email and name for the open dialog. Closing discards those temporary account form fields. Escape closes the modal without leaking into Canvas actions. No password is collected or stored.

## Honest availability

Google authorization, email-code delivery, code verification, account persistence and account-linked synchronization are not implemented in this pass. Google and send-code controls are disabled and the screen reports that online login is in preparation. No success state, sent email, cloud account or OAuth connection is simulated. The existing Sign in with ChatGPT integration remains a separate provider connection.

Recommended next architecture: Google plus passwordless email OTP through Supabase Auth. Provider/backend configuration and actual integration are required before these controls can be activated. See AUTH_SETUP.md.

## Validation

Renderer typecheck and isolated production build passed. Lint and Git diff check passed. 14 existing navigation/avatar/profile persistence tests passed. All 498 frozen EV14 files retain their hashes. No dependency or manifest change.

Packaged Electron UI passed using a synthetic profile: honest unavailable status, no false sign-in or sent-code state, zero external requests, retained form fields across choices, unchanged local profile, single-modal transitions, local profile editor, three themes, 400px viewport and normal Escape/close.

The captures contain only synthetic data.

![Nodus sign-in](account-light.png)

![Account email form](account-create-email.png)

![Graphite theme](account-graphite.png)

## Delivery state

The screen is prepared locally for human review. Online authentication remains pending the identity service and integration. No new commit or push.
