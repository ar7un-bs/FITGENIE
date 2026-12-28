# FitGenie email delivery

Project A uses password sign-in. Registration and password recovery each require an explicit address review before sending. The address can be corrected before the request. The app checks common syntax mistakes and suspected domain typos. Only a successful Supabase verification demonstrates access to an inbox.

## Before sending to real users

1. Choose a transactional mail provider that supports SMTP and a sender address you control. Verify the sender or domain with that provider and follow its DNS instructions for SPF, DKIM and DMARC. Use a separate test environment or a provider sandbox for development.
2. In [project A](https://supabase.com/dashboard/project/ugofuedsjbujidilcsla/auth/smtp), open Authentication → Email → SMTP Settings. Enable custom SMTP and enter the verified sender, sender name FitGenie, SMTP host, port, username and password from the provider. Keep credentials in Supabase only. Save and check Authentication → Rate Limits. Disable link tracking for authentication messages.
3. Keep email confirmation enabled. Under Authentication → Email → Templates, use the HTML in cloud/email-templates/confirm-signup.html for confirmation and reset-password.html for recovery. Keep the {{ .Token }} placeholder. Without those templates, a project may send links. Use the app's link option only with the original, unopened link for that operation.
4. Use one inbox you own and have permission to test. Confirm receipt, enter the latest code, then sign in. Test recovery separately. Check Supabase Auth logs and your provider's delivery, complaint and bounce dashboard. Stop sending to bouncing addresses. Correct the address with the user's confirmation before trying again.
5. The in-app cooldown lasts 60 seconds during the app session. Enforce limits on the server too. Restarting the app resets in-memory state. A 429 response means you should wait.

## Development

Use Quick Demo on the welcome screen. No account or real email is needed. Automated tests use mocked mail calls. In Expo development mode, sending is disabled unless EXPO_PUBLIC_ALLOW_TEST_EMAIL=1 is explicitly configured and Expo restarted. Only enable this against a test project with a suitable delivery sandbox. Delete the flag when finished. Release builds use the configured project. Do not use arbitrary recipients.

[Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Rate limits](https://supabase.com/docs/guides/auth/rate-limits)
