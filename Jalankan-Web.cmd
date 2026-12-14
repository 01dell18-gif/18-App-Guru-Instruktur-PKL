@echo off
setlocal enabledelayedexpansion
title SIM-Nilai PKL SMK - Server Produksi Lintas Perangkat
cd /d "%~dp0"

echo ============================================================
echo   SIM-Nilai PKL SMK (Panduan 2026) - Penyalaan Otomatis
echo ============================================================

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js belum terpasang di perangkat ini.
  echo         Unduh dan pasang Node.js 20 LTS atau 22 LTS dari https://nodejs.org
  pause
  exit /b 1
)

where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm.cmd tidak ditemukan di PATH.
  pause
  exit /b 1
)

if not exist ".env" (
  echo [1/6] Membuat file .env otomatis untuk perangkat baru...
  powershell -NoProfile -Command "$bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); $sec = ([System.BitConverter]::ToString($bytes) -replace '-','').ToLower(); $tpl = if (Test-Path '.env.example') { [System.IO.File]::ReadAllText((Resolve-Path '.env.example')) } else { '' }; if (-not $tpl) { $tpl = \"DATABASE_URL=`\"file:./dev.db`\"`r`nSESSION_SECRET=`\"__SEC__`\"`r`nCOOKIE_SECURE=`\"auto`\"`r`nNEXT_PUBLIC_SHOW_DEMO_HINTS=`\"false`\"`r`n\" }; $out = $tpl -replace 'ganti-dengan-random-hex-minimal-32-byte-di-produksi', $sec -replace 'ganti-dengan-random-hex', $sec -replace '__SEC__', $sec -replace 'COOKIE_SECURE=\"true\"', 'COOKIE_SECURE=\"auto\"'; [System.IO.File]::WriteAllText((Join-Path $PWD '.env'), $out, (New-Object System.Text.UTF8Encoding $false))"
  if errorlevel 1 (
    echo [ERROR] Gagal membuat file .env otomatis.
    pause
    exit /b 1
  )
) else (
  echo [1/6] File .env terdeteksi.
)

if not exist "node_modules\.bin\next.cmd" (
  echo [2/6] Memasang dependensi Node.js (npm install)...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] Gagal memasang dependensi. Pastikan koneksi internet aktif.
    pause
    exit /b 1
  )
) else (
  echo [2/6] Dependensi node_modules siap.
)

echo [3/6] Menyinkronkan Prisma Client dan migrasi database SQLite...
call npx.cmd prisma generate
if errorlevel 1 (
  echo [ERROR] Gagal prisma generate.
  pause
  exit /b 1
)
call npx.cmd prisma migrate deploy
if errorlevel 1 (
  echo [ERROR] Gagal prisma migrate deploy.
  pause
  exit /b 1
)

echo [4/6] Memeriksa akun administrator awal...
call node prisma\ensure-admin.mjs

if /I "%~1"=="rebuild" (
  echo [5/6] Membersihkan cache build lama (.next)...
  if exist ".next" rmdir /s /q ".next"
)

if not exist ".next\BUILD_ID" (
  echo [5/6] Membangun aplikasi Next.js mode produksi...
  call npm.cmd run build
  if errorlevel 1 (
    echo [ERROR] Build gagal. Periksa pesan galat di atas.
    pause
    exit /b 1
  )
) else (
  echo [5/6] Build produksi (.next) sudah siap. (Jalankan "Jalankan-Web.cmd rebuild" bila habis update kode)
)

set PORT_NUM=3000
if not "%PORT%"=="" set PORT_NUM=%PORT%

echo [6/6] Menjalankan server SIM-Nilai PKL SMK di port %PORT_NUM% ...
echo   - Akses perangkat ini : http://localhost:%PORT_NUM%
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -First 1 -ExpandProperty IPAddress)"`) do (
  echo   - Akses jaringan/HP   : http://%%i:%PORT_NUM%
)
echo   (Tekan Ctrl+C untuk menghentikan server)
echo.

call npx.cmd next start -H 0.0.0.0 -p %PORT_NUM%
