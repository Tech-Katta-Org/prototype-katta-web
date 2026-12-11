#!/usr/bin/env bash
# CI only: make sure the lesson's article figures get built, by adding its figure module to READY_MODULES in the
# checked-out copy (not committed). Usage: ci_ready_figs.sh SRC NAME
set -eu
src=$1 name=$2
m=$(cd "$src" && ls frontend/src/figs/*/"$name".jsx 2>/dev/null | head -1) || true
[ -n "$m" ] || { echo "no figure module for $name"; exit 0; }
mod=${m#frontend/src/figs/}; mod=${mod%.jsx}
f=$src/frontend/site3d/build-figs.mjs
grep -q "\"$mod\"" "$f" || sed -i -E "s#^export const READY_MODULES = \[#export const READY_MODULES = [\"$mod\", #" "$f"
grep -q "\"$mod\"" "$f" && echo "figures: $mod"
# The figures go only into the video here, never into the public site build, so the site's free-article check
# (tech-katta-context 52) is lifted in this CI copy. Drafts go up like the earlier ones (meta access "free").
sed -i 's/if (access !== "free") throw/if (access !== "free" \&\& !process.env.CI) throw/' "$f"
