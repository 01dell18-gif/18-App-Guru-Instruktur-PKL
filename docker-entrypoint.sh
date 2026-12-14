#!/bin/sh
set -e

DATA_DIR="/app/data"
mkdir -p "$DATA_DIR"

# Default DATABASE_URL inside persistent Docker volume
if [ -z "$DATABASE_URL" ]; then
  export DATABASE_URL="file:${DATA_DIR}/dev.db"
fi

# Persist a cryptographic SESSION_SECRET in /app/data if none was supplied via environment
SECRET_FILE="${DATA_DIR}/.session_secret"
if [ -z "$SESSION_SECRET" ] || [ "${#SESSION_SECRET}" -lt 32 ]; then
  if [ -f "$SECRET_FILE" ]; then
    SESSION_SECRET="$(cat "$SECRET_FILE")"
  else
    SESSION_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"
    printf "%s" "$SESSION_SECRET" > "$SECRET_FILE"
    chmod 600 "$SECRET_FILE"
  fi
  export SESSION_SECRET
fi

echo "[SIM-Nilai PKL Docker] Menjalankan migrasi database..."
npx prisma migrate deploy

echo "[SIM-Nilai PKL Docker] Memeriksa akun administrator awal..."
node prisma/ensure-admin.mjs

echo "[SIM-Nilai PKL Docker] Menjalankan Next.js di port ${PORT:-3000}..."
exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"
