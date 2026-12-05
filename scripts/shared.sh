#!/usr/bin/env bash
# Puts the parts this site shares with Tech-Katta-Org/tech-katta-api beside frontend/, where the code expects them:
#   packages/engine/  the judge and canvas model (the browser judges with the same code as the server)
#   content/          articles, problems and the lab catalogue (the build makes pages from it; tests read it)
#   backend/          the API (the build reads backend/src/services/content/public.js; the end-to-end tests start it)
# They are copies and are never committed (.gitignore): tech-katta-api is their home.
#
# Usage: scripts/shared.sh <path to a tech-katta-api checkout>
# The checkout must be at the commit in .api-ref. Set SHARED_ANY_COMMIT=1 to use another commit while working
# on both repos at once.
set -euo pipefail
src=${1:?usage: scripts/shared.sh <path to a tech-katta-api checkout>}
root=$(cd "$(dirname "$0")/.." && pwd)
want=$(tr -d '[:space:]' < "$root/.api-ref")
have=$(git -C "$src" rev-parse HEAD)
if [ "$have" != "$want" ]; then
  if [ "${SHARED_ANY_COMMIT:-}" = 1 ]; then
    echo "note: tech-katta-api is at $have, not the pinned $want (SHARED_ANY_COMMIT=1)"
  else
    echo "tech-katta-api is at $have, but .api-ref pins $want. Check out that commit, or set SHARED_ANY_COMMIT=1." >&2
    exit 1
  fi
fi
for part in packages/engine content backend/src backend/package.json; do
  [ -e "$src/$part" ] || { echo "$src has no $part: is it a tech-katta-api checkout?" >&2; exit 1; }
done
rm -rf "$root/packages" "$root/content" "$root/backend"
mkdir -p "$root/packages"
cp -R "$src/packages/engine" "$root/packages/engine"
cp -R "$src/content" "$root/content"
tar -C "$src" --exclude=node_modules -cf - backend | tar -C "$root" -xf -
echo "shared parts from tech-katta-api $have: packages/engine, content, backend"
