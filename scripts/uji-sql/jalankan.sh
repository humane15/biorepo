#!/usr/bin/env bash
# Menguji semua migrasi di Postgres sementara (Docker). Tidak menyentuh database Supabase.
set -euo pipefail
cd "$(dirname "$0")/../.."

NAMA=sigap-uji-sql
docker rm -f "$NAMA" >/dev/null 2>&1 || true
docker run -d --rm --name "$NAMA" -e POSTGRES_PASSWORD=uji postgres:17-alpine >/dev/null
trap 'docker stop "$NAMA" >/dev/null' EXIT

for i in $(seq 30); do
  docker exec "$NAMA" pg_isready -q -U postgres -h 127.0.0.1 && break
  [ "$i" = 30 ] && { echo "Postgres tidak siap"; exit 1; }
  sleep 1
done

jalankan() {
  docker exec -i "$NAMA" psql -h 127.0.0.1 -U postgres -q -X -v ON_ERROR_STOP=1 -o /dev/null "$@"
}

# -1: satu file = satu transaksi, sama seperti SQL Editor Supabase.
for f in scripts/uji-sql/persiapan.sql docs/schema_biorepo.sql supabase/migrations/*.sql; do
  echo "migrasi  $f"
  jalankan -1 < "$f"
done
# File uji membuka transaksi sendiri dan membatalkannya di akhir.
for f in scripts/uji-sql/uji-*.sql; do
  echo "uji      $f"
  jalankan < "$f"
done
echo "Semua uji SQL lolos."
