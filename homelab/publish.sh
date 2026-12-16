#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
base="$HOME/services/homelab"
cred="$HOME/.cloudflared/harveymackie-gateway.json"
host=focuszone.harveymackie.com
python3 verify.py
if ! test -s "$HOME/.cloudflared/cert.pem"; then
    echo "Authorize harveymackie.com with cloudflared tunnel login first." >&2
    exit 1
fi
if ! test -s "$cred"; then
    cloudflared tunnel create --credentials-file "$cred" harveymackie-gateway
fi
id=$(python3 -c 'import json,sys,uuid; print(uuid.UUID(json.load(open(sys.argv[1]))["TunnelID"]))' "$cred")
cat > "$base/tunnel.yml" <<YAML
tunnel: $id
credentials-file: $cred
metrics: 127.0.0.1:18481
ingress:
  - hostname: $host
    service: http://127.0.0.1:18480
  - service: http_status:404
YAML
python3 install-agent.py tunnel
curl --retry 15 --retry-delay 2 --retry-connrefused --max-time 3 -fsS http://127.0.0.1:18481/ready >/dev/null
cloudflared tunnel route dns "$id" "$host"
curl --retry 10 --retry-all-errors --retry-delay 3 --max-time 8 -fsS "https://$host/" >/dev/null
python3 verify.py --public
