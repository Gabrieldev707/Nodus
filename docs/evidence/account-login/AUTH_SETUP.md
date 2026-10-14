# Activate Nodus online accounts: prerequisites and next implementation

The current account screen is presentation only. Filling fields does not create an account.

## Recommended service

Use Supabase Auth for Google and passwordless email. Official references: [Auth overview](https://supabase.com/docs/guides/auth), [Google provider](https://supabase.com/docs/guides/auth/social-login/auth-google), [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless).

## Required human/provider setup

1. Create the Nodus project in the selected identity service. Choose ownership and plan deliberately; no provider account, project or purchase has been created by this pass. Keep the database password and privileged service keys private.
2. Register Nodus as a web OAuth client in Google Cloud for the Supabase-hosted Google callback. Configure the provider's exact callback URL in Google and configure the Google credentials only in the identity-service dashboard. Do not embed a Google web client secret in the desktop app.
3. Enable email confirmation through OTP. Configure the email template and sender with the identity service; verify real delivery, expiry, retries and rate limiting.
4. Supply only the public project URL and intended publishable client key to the app integration through local configuration. Never paste privileged service-role keys or private credentials into chat. No configuration file is consumed for this by the current build.

## Implementation before activating the UI

- Add a trusted main-process account service and IPC with narrow validated requests.
- Open the system browser for Google authorization, use PKCE/state, validate the loopback callback and retrieve the server-verified user. Google's [desktop authorization guidance](https://developers.google.com/identity/protocols/oauth2/native-app) describes the system-browser boundary; the selected backend must support the final redirect setup.
- Send and verify email OTP through the identity service. Preserve pending/rejected/expired/cancelled states; never mark a user signed in from a renderer claim or an unverified email.
- Store session credentials with protected native storage and handle refresh/sign-out. Keep tokens out of renderer state, logs and reports.
- Decide account-linked data ownership/migration separately. Login alone must not remap or erase the existing local workspace.
- Enable buttons only after real service configuration is present. Qualify Google and email end to end with human authentication, plus local-access regression.

The public Google identity icon is unmodified and documented in apps/desktop/public/brand/GOOGLE_SIGN_IN_PROVENANCE.json. Its [branding guidelines](https://developers.google.com/identity/branding-guidelines) inform the account button.
