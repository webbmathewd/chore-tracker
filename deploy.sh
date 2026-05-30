#!/bin/bash
set -e

PI="mathew@piserver.local"
REMOTE="~/chore-tracker"

echo "→ Syncing files..."
rsync -av --exclude='node_modules' --exclude='*.db' --exclude='.env' \
  "$(dirname "$0")/" "$PI:$REMOTE/"

echo "→ Rebuilding and restarting..."
ssh "$PI" "cd $REMOTE && docker compose up --build -d"

echo "✓ Done"
