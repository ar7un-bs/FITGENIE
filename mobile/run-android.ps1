$ErrorActionPreference = "Stop"

$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$adb = "$sdk\platform-tools\adb.exe"
$emulator = "$sdk\emulator\emulator.exe"
$apk = Join-Path $PSScriptRoot "android\app\build\outputs\apk\debug\app-debug.apk"

$env:ANDROID_HOME = $sdk
$env:Path = "C:\Program Files\nodejs;$sdk\platform-tools;$sdk\emulator;$env:Path"

# 1. Start emulator if no device is connected
$devices = & $adb devices | Select-String "\bdevice$"
if (-not $devices) {
    $avd = (& $emulator -list-avds | Select-Object -First 1)
    if (-not $avd) {
        throw "No Android Virtual Device (AVD) found. Create one in Android Studio Device Manager."
    }
    Write-Host "Starting Android emulator: $avd ..."
    Start-Process -FilePath $emulator -ArgumentList "-avd", $avd
    & $adb wait-for-device
    while ((& $adb shell getprop sys.boot_completed).Trim() -ne "1") {
        Start-Sleep -Seconds 2
    }
}

# 2. Reverse ports so emulator can reach Metro (8081) and FastAPI (8000) via localhost/10.0.2.2
& $adb reverse tcp:8081 tcp:8081 | Out-Null
& $adb reverse tcp:8000 tcp:8000 | Out-Null

# 3. Install debug APK if present and launch app
if (Test-Path $apk) {
    Write-Host "Installing debug APK onto emulator..."
    & $adb install -r $apk
}

Write-Host "Launching FitGenie (com.gecidukki.fitnessai)..."
& $adb shell am start -n "com.gecidukki.fitnessai/.MainActivity"

Write-Host "Starting Expo Dev Client Metro bundler on port 8081..."
npx.cmd expo start --dev-client --port 8081
