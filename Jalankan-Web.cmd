@echo off
title SIM-Nilai PKL SMK - Server Produksi
cd /d "%~dp0"
if not exist ".next\BUILD_ID" (
  echo [SIM-Nilai PKL] Membangun aplikasi Next.js pertama kali...
  call npm.cmd run build
  if errorlevel 1 (
    echo [ERROR] Build gagal. Periksa log di atas.
    pause
    exit /b 1
  )
)
echo [SIM-Nilai PKL] Menjalankan server produksi di http://localhost:3000 ...
call npm.cmd run start
