#!/bin/bash
# =====================================================================
# Eventra — Script Deploy / Update di EC2 (web-1 & web-2)
# Jalankan di dalam EC2: bash ~/Eventra/infra/deploy.sh
# =====================================================================
set -euo pipefail

APP_DIR="$HOME/Eventra"
cd "$APP_DIR"

echo "==> 1. Pull kode terbaru (jika git repo)"
if [ -d ".git" ]; then
  git pull --ff-only || true
fi

echo "==> 2. Build frontend React (client/dist)"
cd "$APP_DIR/client"
npm ci
npm run build

echo "==> 3. Install dependensi backend (server/)"
cd "$APP_DIR/server"
npm ci --omit=dev

echo "==> 4. Start / Reload Express via PM2"
if pm2 describe eventra > /dev/null 2>&1; then
  pm2 reload eventra --update-env
else
  pm2 start src/index.js --name eventra
fi

pm2 save
pm2 status

echo "==> 5. Verifikasi Health Check"
sleep 2
curl -i http://localhost:3000/api/health
