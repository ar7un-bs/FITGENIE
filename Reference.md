# FitGenie | Supabase edition

This release changes both the Expo app and the FastAPI backend. Use them together. The previous Render API uses a different token format. The ZIP contains no live credentials or existing user database. Keep your previous project and data as a backup. This release uses a fresh schema. It does not import old password hashes, logins or fitness records.

## Preview on Windows

Install Node.js 24.3 or later in the 24.x series. Extract the ZIP. Open the mobile folder and double-click start-web.cmd. Choose Create Account → Quick Demo. Demo data stays in memory. To use PowerShell instead, open it inside mobile and run these commands.

```powershell
npm.cmd ci
npm.cmd run web
```

## Configure real accounts

1. Create a fresh Supabase project. Enable the Email provider and **Confirm email**. Disable anonymous login. Set a minimum password length of at least eight characters. Configure SMTP for delivery to external testers. Set your Auth Site URL to a trusted web address for email change confirmations.
2. In Authentication → Email Templates, replace the body of **Confirm signup** and **Reset password** with their respective HTML below. Keep the default email change confirmation links. The app expects a code for signup and recovery.

```html
<p>Enter this code in FitGenie to verify your email: <strong>{{ .Token }}</strong></p>
```

```html
<p>Enter this code in FitGenie to reset your password: <strong>{{ .Token }}</strong></p>
```

3. Run supabase.sql once in the SQL Editor of the empty project. It creates the fitness tables, policies and two restricted roles. Set distinct random database passwords privately for the roles. Replace both placeholders before executing the following statements. Do not commit credentials.

```sql
ALTER ROLE fit_api PASSWORD 'REPLACE_API_PASSWORD';
ALTER ROLE fit_worker PASSWORD 'REPLACE_WORKER_PASSWORD';
```

4. Create a **private** Storage bucket named fitness-media. Keep public access disabled. Generate S3 access credentials in Storage settings and copy the S3 endpoint and region. The legacy R2_ environment variable names in this project hold Supabase S3 values. These keys bypass Storage RLS and must stay on trusted servers. The API checks the authenticated owner and consent before issuing a short-lived signed PUT for a generated user path. The worker downloads into a temporary folder and processes queued jobs. The cleanup loop targets raw uploads after 24 hours. Keep the worker running. Profile avatars remain device-local.
5. From the extracted project-one-main folder, copy the templates once.

```powershell
Copy-Item mobile/.env.example mobile/.env
Copy-Item backend/.env.example backend/.env
Copy-Item backend/.env.worker.example backend/.env.worker
```

6. Edit mobile/.env with the project URL, publishable key and your FastAPI address ending in /api/v1. For local web use localhost. For an Android emulator use 10.0.2.2 instead of localhost if local HTTP is allowed. For a phone use a reachable HTTPS API. Never put database passwords, secret keys or S3 credentials in Expo.
7. Edit both backend environment files. Set the project reference, S3 settings and PostgreSQL connection URLs. Use the fit_api role for the API and fit_worker for the worker. URL-encode passwords. Use the direct connection or session pooler on port 5432 with the project-specific username, for example fit_api.PROJECT_REF for the session pooler. Keep the postgresql+asyncpg prefix. Use TLS and configure certificate verification for production. Only the API needs the Supabase URL and publishable key. Add an sb_secret_ key to the API only if enabling permanent account deletion. The Gemini key is optional for explanations and required for live food estimates.
8. Start Docker Desktop. From project-one-main run the command below. Wait for http://localhost:8000/health to respond. Restart Expo after editing mobile/.env.

```powershell
docker compose up --build
```

For Android with Android Studio and an emulator or USB-connected phone, run npm.cmd ci then npm.cmd run android from mobile. Rebuild any older Expo client. The Android export check produces JavaScript bytecode, not an APK.

## Changes by layer

**Frontend** — mobile/src/screens/AuthScreen.tsx contains distinct login, registration, verification, forgot-password and reset forms. Registration collects full name, email, password and confirmation. A separate screen collects fitness inputs. The loader checks for an existing session. Login with Remember me off keeps the session in memory. Native persistence uses Expo SecureStore and web persistence uses browser local storage. Use a trusted browser. Account name and email are editable under Menu. Fitness editing stays separate. The dashboard adds a BMI/BMR shortcut alongside diet, training, hydration and progress. Users who opt out may see unavailable estimates.

**Backend** — Supabase Auth owns credentials, verification, recovery and refresh. The previous FastAPI password, token issuance and session routes were removed. The API asks Supabase Auth for the bearer token's user, requires confirmed email and links by UUID. The users table mirrors ID, name, email and status. Fitness details live in user_profiles and related rows. The app checks for a saved profile to decide whether to resume onboarding. Plan activation follows profile saving. A user who closes the app between those steps can reopen fitness editing to generate and activate a plan.

**PostgreSQL and storage** — the API sets a transaction-local verified user ID for RLS, including transactions opened after a commit. The worker has separate access to jobs and media. Direct anon and authenticated table grants are revoked. Never give mobile clients SQL role credentials. Catalogues are shared. Storage authorization uses FastAPI and signed uploads. Supabase administrator keys and S3 credentials are privileged. Deleting a user directly in the Supabase console does not clean up app rows. Use the app deletion flow and check for partial failures across services.

## Technology review for the project presentation

| Area | What the code supports |
| --- | --- |
| App | React Native, TypeScript, Expo SDK 58, Android and web |
| Server | Python FastAPI, Uvicorn, Pydantic v2, SQLAlchemy and asyncpg |
| Identity | Supabase Auth, email codes, bearer access tokens and PostgreSQL RLS. Remove PyJWT and app-managed Argon2/bcrypt from this slide. |
| Database and files | Supabase PostgreSQL and private Supabase Storage via S3. Neon and Cloudflare R2 are alternatives. |
| Metrics | Standard BMI and Mifflin–St Jeor BMR, activity-adjusted TDEE, calorie and macro targets |
| Planning | Rule-based recommendations and weekly review. No trained TensorFlow or scikit-learn recommender found. |
| Food | Gemini image analysis with optional key, curated foods and manual logging. No MobileNet, YOLO, USDA or IFCT integration verified. |
| Posture | MediaPipe landmarks, OpenCV, FFmpeg fallback and rule-based squat/push-up analysis. No Gemini posture feedback or YOLOv8 implementation found. |
| Deployment | Docker Compose and Render configuration. GitHub is source hosting. No live deployment or Hugging Face integration verified. |

## Verification checklist

Run npm.cmd run typecheck and npm.cmd run check:api in mobile. Run python -m pytest -q in backend with dependencies installed. The API tests substitute a simulated Supabase identity and SQLite. In a staging project use two confirmed accounts. Check that B cannot see A's metrics, logs or media, test expired codes and email changes, and check that closing the app with Remember me disabled requires sign-in. Test real SMTP, uploads, deletion, worker results and physical-device behavior before deployment.

References: [Auth email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [React Native](https://supabase.com/docs/guides/auth/quickstarts/react-native), [PostgreSQL RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage S3](https://supabase.com/docs/guides/storage/s3/authentication).
