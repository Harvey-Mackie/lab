#!/usr/bin/env python3
"""Compare the deployed files against the local release, including JS and CSS."""
import http.client
import sys
from pathlib import Path

host = "focuszone.harveymackie.com"
public = "--public" in sys.argv
site = Path.home() / "services/homelab/focuszone/current"


def request(path, hostname=host):
    conn = (http.client.HTTPSConnection(host, timeout=12) if public else
            http.client.HTTPConnection("127.0.0.1", 18480, timeout=5))
    conn.request("GET", path, headers={"Host": hostname})
    response = conn.getresponse()
    data = response.read()
    conn.close()
    return response.status, response.getheader("Location"), data


count = 0
for f in site.rglob("*"):
    if f.is_file():
        path = "/" if f.name == "index.html" else "/" + f.relative_to(site).as_posix()
        status, _, body = request(path)
        if status != 200 or body != f.read_bytes():
            sys.exit(f"Unexpected response for {path} ({status})")
        count += 1
for name in ["privacy", "terms", "support", "waitlist"]:
    status, location, _ = request("/" + name)
    if status != 302 or location not in (f"/#/{name}", f"https://{host}/#/{name}"):
        sys.exit(f"Bad redirect for {name}: {status} {location}")
if not count or request("/missing.js")[0] != 404:
    sys.exit("Missing release or missing-file check failed")
if not public and request("/", "unknown.invalid")[0] != 404:
    sys.exit("Unknown host was not rejected")
print(f"Verified {count} files and all four page redirects ({'public' if public else 'local'}).")
