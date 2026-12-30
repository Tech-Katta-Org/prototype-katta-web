#!/usr/bin/env bash
# Why: Cloudflare Workers Builds builds and deploys syscode and renovate with this (in place of the deploy workflows).
# No tests here: they run on our machines before the merge, and Cloudflare minutes are only for deploys.
# Stop at the first failure, so a half-built site is never uploaded.
set -euo pipefail

usage() { echo "usage: bash site-deploy.sh build|deploy syscode|renovate" >&2; exit 2; }
# strict arguments: a typo in Cloudflare's settings must not build or publish the wrong site
[ $# -eq 2 ] || usage
action=$1 site=$2
case $action in build | deploy) ;; *) usage ;; esac
# each site's folder, as in its old workflow
case $site in syscode) dir=syscode ;; renovate) dir=frontend ;; *) usage ;; esac

# taken out of the environment at once, so npm packages' scripts do not inherit the secret
token=${API_REPO_TOKEN:-}
unset API_REPO_TOKEN
# from the script's own path, because Cloudflare starts it inside the site folder
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
api=${root:?}/_api
# for local checks only (--dry-run); split into words so several flags can be given
read -ra wargs <<<"${WRANGLER_ARGS:-}"

# times every step, so slow ones can be found in the build log (build minutes are limited)
step() {
  local name=$1 start=$SECONDS
  shift
  "$@"
  echo "== $name: $((SECONDS - start))s"
}

# the token reaches git only through this subshell's environment: never argv, the remote URL, .git/config or the log
fetch_pinned() (
  # no password prompt: a build machine would hang on it
  export GIT_TERMINAL_PROMPT=0
  if [ -n "$token" ]; then
    # added after any config the machine already passes this way (e.g. a proxy's), not over it
    n=${GIT_CONFIG_COUNT:-0}
    export GIT_CONFIG_COUNT=$((n + 1)) "GIT_CONFIG_KEY_$n=http.https://github.com/.extraheader"
    export "GIT_CONFIG_VALUE_$n=Authorization: Basic $(printf 'x-access-token:%s' "$token" | base64 | tr -d '\n')"
  fi
  git -C "$api" fetch --quiet --depth 1 origin "$1"
)

# the API at the commit in .api-ref: the problems and judges come from it, so what is shown matches what the server judges
get_api() {
  local ref
  ref=$(tr -d '[:space:]' <"$root/.api-ref")
  # a full commit id only: a branch name or a short id could move
  [[ $ref =~ ^[0-9a-f]{40}$ ]] || { echo "error: .api-ref must hold a 40 character commit id" >&2; exit 1; }
  # fresh each time, so files of an older pin cannot slip into the build
  rm -rf -- "${root:?}/_api"
  git init --quiet "$api"
  git -C "$api" remote add origin https://github.com/yashbhoomkar/prototype-katta-api.git
  fetch_pinned "$ref" || { echo "error: could not fetch prototype-katta-api at $ref. If it is private, set API_REPO_TOKEN (read access to it)." >&2; exit 1; }
  git -C "$api" checkout --quiet --detach FETCH_HEAD
}

# exactly the lockfiles; side by side to save build minutes
install() {
  local pids=() pid failed=0
  # the judge reads YAML through the API's own node_modules
  (cd "$api/backend" && npm ci --omit=dev) &
  pids+=($!)
  # Cloudflare installs the site's packages itself before the build command
  if [ ! -d "$root/$dir/node_modules" ]; then
    (cd "$root/$dir" && npm ci) &
    pids+=($!)
  fi
  # each pid on its own: a bare `wait` would hide a failed install
  for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
  [ "$failed" -eq 0 ]
}

build_site() {
  export API_DIR=$api
  if [ "$site" = syscode ]; then
    # API address turns on sign-in and accounts (only while SIGN_IN in syscode/src/flags.js is true), CONTESTS shows the Contest tab (owner, 2026-12-26)
    VITE_API_URL=https://syscode-api.katta.cc VITE_CONTESTS=1 npm run build
  else
    # this script sets renovate's own path prefix and API address
    npm run build:renovate
  fi
}

# one upload of dist/ as the site's Worker; wrangler reads its credentials from the environment
upload() { npx --yes wrangler@4 deploy --config "hosting/$site.wrangler.jsonc" "${wargs[@]}"; }

# the log must say which commit went live, since a deploy can come from more than one place
echo "== $action $site at ${WORKERS_CI_COMMIT_SHA:-$(git -C "$root" rev-parse HEAD)}"
if [ "$action" = build ]; then
  step "fetch API" get_api
  step "install" install
  cd "$root/$dir"
  step "build" build_site
else
  cd "$root/$dir"
  if [ "$site" = renovate ]; then
    step "deploy" upload
  else
    # two uploads: a new index.html served before its new scripts left the page blank (dev/release.mjs)
    step "keep previous release" node dev/release.mjs prepare
    step "upload behind previous page" upload
    # a dry run uploads nothing, so waiting for the new files would only time out
    [[ " ${wargs[*]} " == *" --dry-run "* ]] || step "wait" node dev/release.mjs wait
    step "new page in place" node dev/release.mjs finish
    step "release new page" upload
  fi
fi
