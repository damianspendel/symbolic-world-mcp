#!/bin/bash
# One command for serving a release of the atlas.
#
#   npm run release -- v3.1.0            Prepare. Updates release.json, rebuilds the data
#                                        and runs the tests. Nothing leaves this folder.
#   npm run release -- v3.1.0 --deploy   The same, then deploys, checks the live address,
#                                        commits release.json and pushes. This needs
#                                        Damian's word each time.
#
# With the version release.json already names, the update step is skipped. That is
# the first release, or a deploy of changed code on the same data.
# Extra options pass through to the update step, such as --version-doi 10.5281/zenodo.NNN.
set -euo pipefail
cd "$(dirname "$0")/.."

version="${1:-}"
if [[ ! "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Usage: npm run release -- v3.1.0 [--deploy] [--version-doi 10.5281/zenodo.NNN]" >&2
  exit 2
fi
shift
deploy=no
update_args=()
for arg in "$@"; do
  if [[ "$arg" == "--deploy" ]]; then deploy=yes; else update_args+=("$arg"); fi
done

current="$(node -p "require('./release.json').version")"
step() { printf '\n== %s\n' "$1"; }

if [[ "$version" == "$current" ]]; then
  step "release.json already names $version. Building the data."
  npm run -s build:data
else
  step "Updating release.json from $current to $version"
  npm run -s release:update -- "$version" ${update_args[@]+"${update_args[@]}"}
  step "Building the data for $version"
  npm run -s build:data -- --accept-changed
fi

step "Tests and type check"
npm test
npm run -s typecheck

if [[ "$deploy" != "yes" ]]; then
  step "Prepared, not deployed."
  echo "release.json and build/ now hold $version. To go live: npm run release -- $version --deploy"
  exit 0
fi

step "Deploying to Cloudflare"
npx wrangler deploy

step "Checking the live address"
ok=no
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if npm run -s check:live; then ok=yes; break; fi
  echo "Attempt $attempt did not pass. A new domain or certificate can take a few minutes. Waiting 30 seconds."
  sleep 30
done
if [[ "$ok" != "yes" ]]; then
  echo "The live check did not pass after the deploy. Nothing was committed or pushed." >&2
  exit 1
fi

step "Recording the release in git"
if ! git diff --quiet -- release.json; then
  git add release.json
  git commit -q -m "Serve release $version of the atlas"
  echo "Committed release.json for $version."
else
  echo "release.json is unchanged."
fi
if git remote get-url origin >/dev/null 2>&1; then
  git push origin HEAD
else
  echo "No remote named origin. Nothing pushed."
fi

step "Live: https://mcp.symbolicworld.observer/mcp serves $version."
echo "The listing texts name the size of the graph and its volumes. Check docs/listing/ against this release."
