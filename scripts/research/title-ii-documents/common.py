"""Shared helpers for the Title II documents study.

The crawl is deliberately polite: it obeys robots.txt, sends at most one request
per second to any host, identifies itself with a generic research user agent and
never submits forms or follows login links. Nothing is posted anywhere.
"""
import re
import threading
import time
import urllib.robotparser
from urllib.parse import urljoin, urlparse

import requests

USER_AGENT = "Mozilla/5.0 (compatible; document-accessibility-study/1.0; read-only research crawl)"
TIMEOUT = 25
MIN_INTERVAL = 1.0  # seconds between requests to the same host

_session = requests.Session()
_session.headers.update({"User-Agent": USER_AGENT, "Accept-Language": "en-US,en;q=0.8"})
_last_hit: dict[str, float] = {}
_lock = threading.Lock()
_robots: dict[str, urllib.robotparser.RobotFileParser | None] = {}

# Second-level labels that make a three-label registrable domain (ci.foo.ca.us, state.tx.us).
_US_LOCALITY = re.compile(r"\.(?:[a-z]{2})\.us$")


def registrable(host: str) -> str:
    host = host.lower().split(":")[0]
    if host.startswith("www."):
        host = host[4:]
    parts = host.split(".")
    if _US_LOCALITY.search(host) and len(parts) >= 4:
        return ".".join(parts[-4:])
    return ".".join(parts[-2:])


def _throttle(host: str) -> None:
    while True:
        with _lock:
            now = time.monotonic()
            wait = _last_hit.get(host, 0) + MIN_INTERVAL - now
            if wait <= 0:
                _last_hit[host] = now
                return
        time.sleep(wait)


def robots_allows(url: str) -> bool:
    p = urlparse(url)
    base = f"{p.scheme}://{p.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            _throttle(p.netloc)
            r = _session.get(base + "/robots.txt", timeout=TIMEOUT)
            if r.status_code >= 400:
                rp = None  # no robots.txt: everything allowed
            else:
                rp.parse(r.text.splitlines())
        except requests.RequestException:
            rp = None
        _robots[base] = rp
    rp = _robots[base]
    return True if rp is None else rp.can_fetch(USER_AGENT, url)


def get(url: str, stream: bool = False, **kw) -> requests.Response:
    host = urlparse(url).netloc
    _throttle(host)
    return _session.get(url, timeout=TIMEOUT, allow_redirects=True, stream=stream, **kw)


HREF = re.compile(r"""<a\b[^>]*?\bhref\s*=\s*["']([^"'#]+)""", re.I)
TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.I | re.S)


def links(html: str, base: str) -> list[str]:
    out = []
    for h in HREF.findall(html):
        h = h.strip()
        if h.lower().startswith(("mailto:", "tel:", "javascript:")):
            continue
        out.append(urljoin(base, h))
    return out


def title_of(html: str) -> str:
    m = TITLE.search(html)
    return re.sub(r"\s+", " ", m.group(1)).strip()[:200] if m else ""
