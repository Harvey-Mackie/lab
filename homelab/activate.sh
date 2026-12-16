#!/bin/bash
set -euo pipefail
release=${1:?Pass the path of a built FocusZone release}
test -s "$release/index.html"
site="$HOME/services/homelab/focuszone"
mkdir -p "$site"
stage=$(mktemp -d "$site/release.XXXXXXXX")
cp -R "$release/." "$stage/"
ln -s "$stage" "$stage.link"
mv -fh "$stage.link" "$site/current"
