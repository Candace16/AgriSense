$ErrorActionPreference = 'Stop'
$adb = (Get-Command adb.exe -ErrorAction SilentlyContinue).Source
if (!$adb) { $adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" }
if (!(Test-Path $adb)) { $adb = 'C:\platform-tools\platform-tools\adb.exe' }
$apk = Join-Path $PSScriptRoot 'app\build\outputs\apk\debug\app-debug.apk'
if (!(Test-Path $apk)) { throw 'Build the debug APK first.' }
& $adb get-state
if ($LASTEXITCODE) { throw 'Connect one Android phone via USB, enable USB debugging, and approve the prompt on the phone.' }
& $adb reverse tcp:4184 tcp:4184
if ($LASTEXITCODE) { throw 'USB port forwarding failed.' }
& $adb install -r $apk
if ($LASTEXITCODE) { throw 'Android could not install the APK.' }
& $adb shell am start -n com.agrisense.app/.MainActivity
