#!/bin/sh
# Writes today's backup in backups/, then deletes those older than two weeks. See docs/hosting.md.
set -eu
umask 077
cd "$(dirname "$0")/.."
mkdir -p backups
file="backups/stadium-$(date +%F).dump"
# An interrupted backup never takes the name of a good one.
trap 'rm -f "$file.part"' EXIT
docker compose exec -T db pg_dump -U stadium -d stadium -Fc >"$file.part"
mv "$file.part" "$file"
find backups -name 'stadium-*.dump' -mtime +13 -delete
