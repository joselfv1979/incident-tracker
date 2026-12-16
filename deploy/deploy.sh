#!/usr/bin/env bash
# Updates the demo to the latest images (or to the ones in IMAGE_TAG) and restarts what changed.
#
#   ./deploy.sh
#   IMAGE_TAG=sha-1a2b3c4 ./deploy.sh     # go back to a previous version
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "deploy/.env does not exist: run setup-server.sh first" >&2
  exit 1
fi

# The compose file and these scripts come from the repository
git -C .. pull --ff-only

docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --remove-orphans
docker image prune -f > /dev/null
docker compose -f docker-compose.prod.yml ps
