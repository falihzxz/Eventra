#!/bin/bash
# =====================================================================
# Eventra — EC2 User Data Bootstrap (Ubuntu 22.04 / 24.04 LTS)
# Ubah SERVER_NAME ke "web-1" (AZ-a) atau "web-2" (AZ-b) sebelum launch
# =====================================================================
set -euo pipefail

SERVER_NAME="web-1"

hostnamectl set-hostname "$SERVER_NAME"

apt-get update -y
apt-get install -y curl git build-essential

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Install PM2 secara global & aktifkan auto-start saat reboot
npm install -g pm2
env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu

echo "Bootstrap EC2 $SERVER_NAME selesai: Node $(node -v), PM2 $(pm2 -v)"
