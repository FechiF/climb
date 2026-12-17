#!/bin/sh
set -euo pipefail

# =====================================
# Required environment variables
# =====================================
: "${DATABASE_PASSWORD:?DATABASE_PASSWORD is required}"
: "${PAYLOAD_SECRET:?PAYLOAD_SECRET is required}"

# =====================================
# Defaults (safe fallbacks)
# =====================================
export DATABASE_HOST="${DATABASE_HOST:-postgis}"
export DATABASE_PORT="${DATABASE_PORT:-5432}"
export DATABASE_NAME="${DATABASE_NAME:-postgis}"
export DATABASE_USER="${DATABASE_USER:-postgis}"
export DATABASE_OPTIONS="${DATABASE_OPTIONS:--c search_path=public}"

# =====================================
# Build DATABASE_URL safely
# =====================================

# URL encode password safely (important for @ / # / :)
ENCODED_PASSWORD=$(printf '%s' "$DATABASE_PASSWORD" | sed 's/:/%3A/g; s/@/%40/g; s/#/%23/g; s/\//%2F/g')

export DATABASE_URL="postgres://${DATABASE_USER}:${ENCODED_PASSWORD}@${DATABASE_HOST}:${DATABASE_PORT}/${DATABASE_NAME}?options=$(printf %s "$DATABASE_OPTIONS" | sed 's/ /%20/g')"

# =====================================
# Run application
# =====================================
exec "$@"