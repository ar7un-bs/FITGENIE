# FitGenie • Windows web startup

The database and access policies are already installed in your Frankfurt project. Do not rerun supabase.sql. The mobile app includes the public client settings for this project. No database password or privileged key is bundled.

1. Install Node 24.3+ and Python 3.11 or 3.12 on Windows. Extract the ZIP to a new folder and double-click START.cmd inside project-one-main.
2. In the Supabase dashboard select Connect and Session pooler. Copy just the Host value (aws-…-eu-central-1.pooler.supabase.com). Enter it in the launcher, then type your project database password privately in that same console. The password is hidden. This is different from your FitGenie login.
3. Choose Log in with the already-confirmed account. Keep the terminal open. Use this same folder on every run.

The launcher installs dependencies, uses the database password once to set new passwords on the two dedicated fit_api and fit_worker roles and stores only their separate settings in backend/.env and backend/.env.worker. Protect these files. Starting from another fresh copy will rotate these role passwords, disconnecting prior copies. The API binds to laptop localhost only. This starts the web app, not a deployed phone API.

The normal signup flow now accepts the link from the Supabase email. Return to the app and sign in after confirmation. Optional codes and the password recovery code form require appropriate email templates. The built-in mail service restricts recipients and delivery rate. Cloud media storage, external SMTP, deletion credentials and the analysis worker are not configured by this web launcher. Photo storage defaults to the laptop. Use Reference.md only for alternative deployment or development, not for first-time setup of this existing project.
