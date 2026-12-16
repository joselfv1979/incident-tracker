#!/usr/bin/env bash
# Prepares a fresh Ubuntu 24.04 server (an Oracle Cloud Ampere A1 instance) to run the demo:
# Docker, Compose, Git and the folder with the configuration.
#
# Run it once, as the default user (it uses sudo):
#   curl -fsSLO https://raw.githubusercontent.com/joselfv1979/incident-tracker/main/deploy/setup-server.sh
#   bash setup-server.sh
set -euo pipefail

REPO_URL="https://github.com/joselfv1979/incident-tracker.git"
APP_DIR="/opt/incident-tracker"

echo "==> Updating the system"
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get -y upgrade

echo "==> Installing Docker, Compose, Git and automatic security updates"
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y \
  docker.io docker-compose-v2 git unattended-upgrades
sudo systemctl enable --now docker
# Members of the docker group can control Docker, which is the same as being root:
# only this user belongs to it
sudo usermod -aG docker "$USER"

echo "==> Getting the project into $APP_DIR"
sudo mkdir -p "$APP_DIR"
sudo chown "$USER":"$USER" "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone "$REPO_URL" "$APP_DIR"
fi

ENV_FILE="$APP_DIR/deploy/.env"
if [ ! -f "$ENV_FILE" ]; then
  echo "==> Creating $ENV_FILE with random secrets"
  # Only the owner can read it
  (
    umask 177
    {
      echo "DOMAIN="
      echo "DB_PASSWORD=$(openssl rand -hex 24)"
      echo "JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')"
      echo "IMAGE_TAG=latest"
    } > "$ENV_FILE"
  )
else
  echo "==> $ENV_FILE already exists: it is left as it is"
fi

cat <<MESSAGE

Done. Next steps:
  1. Close this session and open it again, so the docker group applies.
  2. Edit $ENV_FILE and set DOMAIN to the host name that points to this server.
  3. Start the demo:  cd $APP_DIR/deploy && ./deploy.sh
MESSAGE
