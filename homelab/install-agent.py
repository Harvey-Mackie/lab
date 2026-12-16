#!/usr/bin/env python3
"""Install one per-user launchd job. Run after updating its configuration."""
import plistlib
import subprocess
import os
import sys
import time
from pathlib import Path

home = Path.home()
base = home / "services" / "homelab"
base.mkdir(parents=True, exist_ok=True)
name = sys.argv[1]
if name == "gateway":
    config = base / "Caddyfile"
    source = Path(__file__).with_name("Caddyfile")
    subprocess.run(["/opt/homebrew/bin/caddy", "validate", "--config", source], check=True)
    config.write_bytes(source.read_bytes())
    args = ["/opt/homebrew/bin/caddy", "run", "--config", str(config)]
elif name == "tunnel":
    config = base / "tunnel.yml"
    args = ["/opt/homebrew/bin/cloudflared", "tunnel", "--config", str(config)]
    subprocess.run(args + ["ingress", "validate"], check=True)
    args += ["--no-autoupdate", "run"]
else:
    sys.exit("Choose gateway or tunnel")
label = "com.harveymackie.homelab." + name
path = home / "Library" / "LaunchAgents" / (label + ".plist")
log = str(home / "Library" / "Logs" / (label + ".log"))
job = dict(Label=label, ProgramArguments=args, RunAtLoad=True, KeepAlive=True,
           ThrottleInterval=15, StandardOutPath=log, StandardErrorPath=log)
path.parent.mkdir(parents=True, exist_ok=True)
path.write_bytes(plistlib.dumps(job))
domain = f"gui/{os.getuid()}"
subprocess.run(["launchctl", "bootout", f"{domain}/{label}"], stderr=subprocess.DEVNULL)
for attempt in range(10):
    result = subprocess.run(["launchctl", "bootstrap", domain, path], capture_output=True)
    if not result.returncode:
        break
    if attempt == 9:
        sys.exit(result.stderr.decode())
    time.sleep(0.5)
if name == "gateway":
    subprocess.run(["curl", "--retry", "5", "--retry-connrefused", "--retry-delay", "1",
                    "--max-time", "3", "-fsS", "-o", "/dev/null",
                    "-H", "Host: focuszone.harveymackie.com", "http://127.0.0.1:18480/"],
                   check=True)
