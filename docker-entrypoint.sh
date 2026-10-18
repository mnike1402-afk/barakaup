#!/bin/sh
set -e

echo "[BARAKAUP] Starting BarakaUP / FoodGO Container..."

# 1. Wait for PostgreSQL to become available
if [ -n "$DATABASE_URL" ]; then
  echo "[BARAKAUP] Checking database connection..."
  # Simple retry loop
  RETRY_COUNT=0
  MAX_RETRIES=30
  until npx prisma migrate deploy > /dev/null 2>&1 || [ $RETRY_COUNT -eq $MAX_RETRIES ]; do
    echo "[BARAKAUP] Waiting for database to be ready and migrations applied... ($RETRY_COUNT/$MAX_RETRIES)"
    RETRY_COUNT=$((RETRY_COUNT+1))
    sleep 2
  done

  if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo "[BARAKAUP ERROR] Database connection or migration timed out. Exiting."
    exit 1
  fi

  echo "[BARAKAUP] Database is ready and migrations deployed successfully."
fi

echo "[BARAKAUP] Starting Next.js Standalone Server on port 3000..."
exec "$@"
