# FitGenie for Android and VS Code

[Android installation, live preview and automatic updates](PHONE.md)

## Version 1.1

Open FitGenie.code-workspace for development. The separately distributed Android package targets ARM64 phones. Start with [email setup](EMAIL-SETUP.md) before sending to users outside the project team. Use Quick Demo from the welcome screen to test without sending email.

Diet opens the Kerala week. Use My plan to see the server plan or the original demo selection. Kerala meals use the profile calorie goal and supported exclusions. Logging a Kerala portion uses the catalogue record in project A. The Kerala view does not overwrite saved plans. The Train tab adds a warm-up, session time and cool-down to the selected day. See [catalogue sources and limits](nutrition/README.md).

## Start with the hosted backend

Open `FitGenie.code-workspace` in VS Code. On Windows, run `START.cmd` from the extracted folder. You can also open a terminal in `mobile`, run `npm ci`, then `npx expo start --clear`. Use a compatible Expo Go client or press W to preview the web version.

`mobile/.env.local` selects FastAPI on Render and Supabase authentication for project A. If you clone only tracked files, copy `mobile/.env.example` to `mobile/.env.local`. The mobile files contain public client configuration only. Keep database passwords, admin keys and Gemini keys on Render.

- Verify [the server](https://fitgenie-gdwe.onrender.com/health). Allow time for a sleeping server to start.
- Sign in with a test account to check cloud saving. Log water, reopen the app, then check the entry. Quick Demo uses local data.
- Run `npm run typecheck` and `npm run check:api` in `mobile` to check changes.
- To create a native Android development build, install Android Studio and a compatible JDK, then run `npm run android` in `mobile` with a phone or emulator connected. Expo generates the Android project during this step.

## Reference for other configurations

The sections below describe the alternative direct Supabase setup and local development. The hosted app is already configured. Skip database initialization, credential rotation and local backend setup when running this copy.

1. Extract this archive in a fresh directory. Stop the older Expo terminal with Ctrl+C. Use Node 24.3 or newer in the 24.x series.
2. On Windows double-click START.cmd. Keep your phone and laptop on the same Wi-Fi. Scan the terminal QR with the compatible Expo Go app, or press W for web. If port 3000 is busy, stop the old instance before starting. For a native development build use npm.cmd run android from mobile with Android Studio installed.
3. Select **Log in** and enter your email and password. Use **Create Account** for a new email. If the account has no fitness profile, complete onboarding and activate a plan.

## Try the new meal planner

**Quick Demo** works without a database update. Choose Quick Demo on the welcome screen, complete the profile, then open Diet. Choose a weekday and tap Ingredients for the quantities and source IDs. Demo uses a sample calorie goal. Real accounts use calculated profile targets.

### Enable saved plans on your existing Supabase project

1. In Supabase SQL Editor, run only [cloud/meal_upgrade.sql](cloud/meal_upgrade.sql) once on your existing FitGenie project. It inserts 60 versioned recipes and replaces the private planning function in one transaction. It keeps the existing tables, users, logs, access policies and saved plans. Do not rerun supabase.sql or cloud/mobile.sql on that project.
2. Start the updated app with START.cmd. Sign in, open **Menu → Goals & Biometrics** and check the profile. Enter individual ingredients separated by commas. Choose workout time and wake-up time. Saving a profile archives the previous plan. Choose **Save & Preview Plan** and **Activate Plan** to start the new week.
3. Check **Diet** for the daily estimates, ingredients and Log buttons. **Train** shows workouts and **Water & Sleep** shows the calculated schedule. With an older saved plan, the Diet tab labels the new menu as a local preview. Logged preview portions are saved as custom meals. After activation, the database uses recipe IDs to calculate the logged amounts.

For a fresh development database, provision the base schema and cloud functions first, then apply the upgrade. The original email authentication changes remain in this build.

### Enable Gemini and adaptive weekly reviews

The optional Supabase-only mode uses SQL planning and needs no AI key. Use FastAPI mode for Python calculations, scikit-learn, optional Gemini and weekly reviews. No paid service is required for the catalogue planner.

1. Use Python 3.11 or 3.12. Install `pip install -r web-requirements.txt` in a virtual environment inside backend. Configure backend/.env from the example using the existing scoped fit_api database connection, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Keep database credentials and keys on the server. Existing users with a configured backend can reuse their settings.
2. For optional Gemini selection, set GEMINI_API_KEY and GEMINI_MODEL=gemini-3.8-flash in backend/.env. Review the [model](https://aistudio.google.com/docs/models/gemini-3.8-flash), account availability and quota. Leave the key empty for local selection. Start the backend from backend with `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000` for local web tests. For a physical phone, host the API on a trusted HTTPS origin.
3. In mobile/.env.local set EXPO_PUBLIC_FITGENIE_CLOUD=0 and EXPO_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1 for web or the hosted HTTPS API ending in /api/v1 for a phone. Leave the Supabase client settings in place. Restart Expo. Enable **Allow Gemini to help select meals and exercises** on the final profile screen if desired. This consent is independent of the photo and video setting.
4. Generate a new plan. The preview identifies Gemini-assisted or catalogue selection. A missing key, refused consent, API error or invalid output keeps the local planner available. The server sends only the goal, level, schedule constraints, calculated targets, preference scores and compatible catalogue options. It requests stateless operation. Consider the provider's data terms before enabling this feature.
5. Log meals and completed or skipped exercises. In **Stats → Weekly Plan Review**, tap **Evaluate** after four logged days in a week. Review and accept or reject the proposed rotation. The system never increases intensity or lowers calories on the basis of missed logs.

The local model uses the latest 28 days. After four distinct days of confirmed recipe logs it ranks ingredient similarity with scikit-learn. Logistic regression ranks eligible exercises when at least eight exercise observations across four sessions include both completions and skips. Sets of one exercise in a session count once. These are preference estimates with no claim of clinical or predictive accuracy. No shared pre-trained user model is bundled.

Gemini selects IDs from filtered weekly options and a sleep habit. Pydantic validates the response and the assembled plan before saving. The server controls portions, totals, intensity, rest days and sleep timing. The existing BMI, Mifflin–St Jeor, activity, hydration and sleep rules produce general wellness estimates. These rules and the recipe yields have not been clinically validated. Workout time controls routine size rather than guaranteeing an exact duration. Users under 18, those selecting general tracking, and profiles without a calculated calorie target skip personalised planning. Use tracking only for medical concerns and consult a qualified professional.

See [data sources, limitations and rebuild instructions](nutrition/README.md) and the [sample seven-day JSON](nutrition/example-week.json).

## Set up email codes in Supabase

The mobile app uses Supabase email authentication. The ZIP does not change your hosted settings. For numeric codes, open your project in the [Supabase dashboard](https://supabase.com/dashboard) and check these settings before testing.

1. In **Authentication → Sign In / Providers**, enable Email, allow new signups and enable **Confirm email**. FitGenie expects verification before onboarding.
2. In **Authentication → Email → Templates**, open the two templates below. Open each bundled HTML file in a text editor, copy the complete HTML into the corresponding template body, and save. Keep the literal `{{ .Token }}` in each body. These templates send a number instead of a clickable link. They affect every app that uses the same Supabase project.
3. For addresses outside the project team, configure **custom SMTP** in Supabase or use a configured Send Email hook. Supabase’s default sender is restricted to team email addresses and has a low hourly quota. Keep provider credentials in Supabase. No SMTP password or service key belongs in the mobile app.
4. Test with a mailbox you control. Use the most recent email, including any leading zeros. Check spam and Supabase Auth logs if delivery fails. The app waits 60 seconds before resending. Project rate limits or a mail provider can require a longer wait.

| Supabase template | File | Suggested subject |
| --- | --- | --- |
| Confirm sign up | [confirm-signup.html](cloud/email-templates/confirm-signup.html) | Confirm your FitGenie account |
| Reset password | [reset-password.html](cloud/email-templates/reset-password.html) | Reset your FitGenie password |

Existing public Expo settings are in `mobile/.env.local`. The cloud database already contains the schema and function. The email setup needs no SQL changes. Saved recipe plans require the upgrade above.

## Check the account flows

- **Registration** — Enter a name, email and matching passwords of at least eight characters. Verify the emailed code. To resume verification, sign in using your password. Unconfirmed accounts are directed to verification. A registered user can sign in instead.
- **Password login** — Use **Show** and **Hide** to check the password. If confirmation is still pending, enter the original code or select **Resend code**.
- **Forgot password** — Request a reset code, verify it, then enter and confirm the new password. Sign in again. The recovery session is temporary.
- **Link emails** — If the project still sends links, select **Got a link instead?** and paste the original Supabase link without opening it. If you already opened a signup link, try password login. For an already opened recovery or sign-in link request a fresh email.
- **Profile retry** — If the profile fails to load after verification, use **Retry loading profile**. You don’t need to enter the same code twice.

See the Supabase guides for [email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [SMTP delivery](https://supabase.com/docs/guides/auth/auth-smtp).

## Architecture and tests

Optional direct cloud mode uses Supabase Auth and the HTTPS PostgREST endpoint /rest/v1/rpc/fitgenie_mobile. Functions in cloud/mobile.sql implement account sync, profiles, metrics, planning, foods, meal logs, workouts, habits and progress. Session identity is checked in the private schema. RLS scopes data to the caller. Only authenticated clients may invoke the public function. It never takes a user ID from the device. The food and exercise catalogues are seeded from the existing backend. Review dietary preferences before choosing any plan. General wellness only.

The optional Windows launcher in Legacy-Windows.md rotates dedicated database role passwords on first setup. Use the manual FastAPI setup above to reuse existing server credentials.

Run `npm run typecheck` and `npm run check:api` in mobile. In backend install pytest and pytest-asyncio alongside web-requirements.txt and run `python -m pytest -q`. For a disposable SQL integration test, install @electric-sql/pglite in a development environment under cloud, then run `node cloud/check.mjs` from the project root. The test uses a fresh in-memory database and checks the upgrade twice.
