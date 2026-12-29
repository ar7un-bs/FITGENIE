# FitGenie on Android

## Preview edits on a phone

Use Node 24.3 or later in the 24.x series. From the repo root run START.cmd on Windows, or open FitGenie.code-workspace and run the Start FitGenie task. On a fresh clone this installs dependencies and creates mobile/.env.local from the public defaults. When dependencies change, run npm ci in mobile again.

Connect the Android phone and laptop to the same Wi-Fi. Use Expo Go for SDK 58 from https://expo.dev/go to scan the terminal QR code. Keep Metro running. Save a screen in VS Code to see Fast Refresh. Press R in the terminal to reload if needed. Only allow local development access on a trusted network.

## Update the installed Android preview

Install the ARM64 APK for com.gecidukki.fitnessai.sync once. If you also have an older FitGenie app, use the new installation and sign in again. Local demo data belongs to each installation.

1. Pull main with git pull --ff-only before editing. If an assistant pushed a change, pull it into your local copy as well.
2. Review changes in VS Code, stage the intended source files, commit, and push main. Never commit local .env files, signing keys or service credentials.
3. For mobile changes, check the fitgenie-android-sync deployment in Render. The build uses mobile/.env.example, runs the type check and tests, and exports Android assets. Check https://fitgenie-android-sync.onrender.com/commit.txt for the last successful mobile commit.
4. After deployment, open the installed app online and leave it open for the download. If the API was sleeping, allow it to wake. Close the app fully and open it again to load the downloaded update. You can keep using the embedded app or the last compatible update while offline.

## Compatibility and recovery

The app checks GET /api/v1/android-update on the existing FastAPI service. The endpoint checks Expo-Platform, Expo-Runtime-Version and Expo-Current-Update-ID. It serves an Expo protocol v1 manifest for a different compatible Android update, or HTTP 204 for no update. Public assets come from the pinned Render static site. Only mobile folder changes trigger its auto-deploy. Backend changes use the existing separate service. Database changes still require reviewed Supabase migrations.

Code and bundled assets can update over the air. This preview conservatively treats every change to mobile/app.json or to the package-lock packages as a new runtime. For native changes outside those files, bump the Android versionCode in app.json. Build and install a new APK after runtime changes. Keep your signing credentials private. A different signing key requires a separate install or uninstalling the original package, which removes its local data.

To roll back a JS change, revert its commit on main and let Render republish that code as a newer update. Restrict write access to main and to both Render services. They control code delivered to installed previews. The preview relies on HTTPS and asset integrity hashes. Set up Expo manifest code signing before distributing to a wider audience.
