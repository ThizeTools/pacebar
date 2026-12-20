# Run inside the Store package so ChatGPT receives both profile paths.
$ErrorActionPreference = 'Stop'
$pkg = Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
if (!$pkg) { throw 'Install ChatGPT from the Microsoft Store first.' }
$exe = Join-Path $pkg.InstallLocation 'app\ChatGPT.exe'
if (!(Test-Path -LiteralPath $exe)) { $exe = Join-Path $pkg.InstallLocation 'app\Codex.exe' }
if (!(Test-Path -LiteralPath $exe)) { throw 'ChatGPT executable not found.' }

# Encode the inner command to preserve spaces and Unicode in user paths.
$script = {
    if ($root) {
        $env:CODEX_HOME = Join-Path $root 'home'
        $env:CODEX_ELECTRON_USER_DATA_PATH = Join-Path $root 'profile'
        Start-Process -FilePath $exe -ArgumentList ('--user-data-dir="' + $env:CODEX_ELECTRON_USER_DATA_PATH + '"')
    } else {
        Start-Process -FilePath $exe
    }
}
$prefix = '$root = ''' + ([string]$env:PACEBAR_PROFILE).Replace("'", "''") + '''; $exe = ''' + $exe.Replace("'", "''") + ''';'
$encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($prefix + $script.ToString()))
Invoke-CommandInDesktopPackage -PackageFamilyName $pkg.PackageFamilyName -AppId App -PreventBreakaway -Command (Join-Path $PSHOME 'powershell.exe') -Args "-NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand $encoded"
