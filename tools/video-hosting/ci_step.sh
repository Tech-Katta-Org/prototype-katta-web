#!/usr/bin/env bash
# CI helper (render-videos.yml): run a step's commands; if they fail, report the last lines of output as an error
# annotation, so the failure can be read without opening the log.   ci_step.sh "TITLE" "COMMANDS"
title="$1"; log=$(mktemp)
set -o pipefail
bash -eo pipefail -c "$2" 2>&1 | tee "$log"; rc=${PIPESTATUS[0]}
if [ "$rc" != 0 ]; then
  tail -n 25 "$log" | cut -c1-300 | sed 's/%/%25/g' | awk 'BEGIN{ORS="%0A"} {print}' > "$log.tail"
  echo "::error title=$title failed (exit $rc)::$(cat "$log.tail")"
fi
exit "$rc"
