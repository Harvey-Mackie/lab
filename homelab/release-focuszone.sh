#!/bin/bash
set -euo pipefail
script="$(cd "$(dirname "$0")" && pwd)/release-focuszone.sh"
repo="${1:-$HOME/Documents/repos/zenzone/FocusZone-Website}"
volume=/Volumes/Workspace
mount | grep -Fq " on $volume (" || { echo 'Workspace SSD is missing' >&2; exit 1; }
site="$volume/Homelab/focuszone"
mkdir -p "$site/releases" "$volume/Scratch"
git -C "$repo" fetch origin refs/heads/main:refs/remotes/origin/main
revision=$(git -C "$repo" rev-parse refs/remotes/origin/main)
work=$(mktemp -d "$volume/Scratch/focuszone.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
git -C "$repo" archive "$revision" | tar -x -C "$work"
cd "$work"
sed -i '' 's|https://harvey-mackie.github.io/FocusZone-Website/|https://focuszone.harveymackie.com/|g' public/index.html
npm ci --no-audit --no-fund --prefer-offline
CI=true npm test -- --watchAll=false --runInBand
PUBLIC_URL=/ GENERATE_SOURCEMAP=false npm run build
test -s build/index.html
grep -q 'src="/static/js/' build/index.html
! grep -q 'github.io/FocusZone-Website' build/index.html || exit 1
rm -f build/404.html
release="$site/releases/$(date -u +%Y%m%dT%H%M%SZ)-$revision"
mv build "$release"
"$(dirname "$script")/activate.sh" "$release"
echo "Released $release"
