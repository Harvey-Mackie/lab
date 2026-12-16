# Mac mini gateway

Cloudflare Tunnel forwards requests for focuszone.harveymackie.com to Caddy on
127.0.0.1 port 18480. Caddy selects a service by HTTP host. Both layers return
404 for unrecognised hosts. The root domain and other DNS records stay separate.
No router port forwarding, Docker or Kubernetes is required.

## First installation

Use the Mac mini account that owns the site. Install Caddy, cloudflared, Node,
npm, Python 3 and Git. The launch agents expect Homebrew under /opt/homebrew.
Run these commands from the lab repository with the Workspace SSD mounted.

```sh
homelab/release-focuszone.sh
python3 homelab/install-agent.py gateway
python3 homelab/verify.py
cloudflared tunnel login
# Choose harveymackie.com in Cloudflare and authorize the CLI.
homelab/publish.sh
```

The publish script creates a dedicated tunnel, checks readiness and adds only
the FocusZone DNS record. It does not overwrite existing DNS records. Keep
the account certificate and tunnel credentials in ~/.cloudflared, outside Git.
The running tunnel needs only its own JSON credential. Launch agents start at
user login and stop on logout. After a restart the user must sign in.

## Releases and rollback

Run `homelab/release-focuszone.sh` to build the website repository's remote main
commit in SSD scratch space and switch to the new release. This leaves the
website working tree alone. The build uses root-relative assets and updates
social metadata for the public host. The waitlist uses the site's existing
email fallback until a form endpoint is configured.

Archives live under /Volumes/Workspace/Homelab/focuszone/releases. To roll
back, pass a previous archive directory to `homelab/activate.sh`. The active
copy under ~/services/homelab/focuszone stays available without the SSD.
Run `python3 homelab/verify.py` and, after DNS is live,
`python3 homelab/verify.py --public` to check the release.

## Routing

Add an explicit host matcher and handle block in Caddyfile for another
subdomain. Add its matching hostname to the ingress rules in publish.sh and
route the new DNS name to the same tunnel. For multiple services under one
hostname, put a `handle_path /prefix/*` block inside that hostname's handler
and use `reverse_proxy` to forward to the service. This strips the prefix.
Use `handle` when the upstream expects the prefix. DNS only selects a host.

Reinstall the gateway after Caddyfile edits. The active configuration is a
copy under ~/services/homelab. Logs are in ~/Library/Logs under
com.harveymackie.homelab.gateway.log and com.harveymackie.homelab.tunnel.log.
To stop public access immediately, unload the tunnel agent with
`launchctl bootout gui/$(id -u)/com.harveymackie.homelab.tunnel` and remove
its plist from ~/Library/LaunchAgents before the next login. Remove only the
corresponding DNS record in Cloudflare when retiring a hostname.
