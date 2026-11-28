"""Step 1: confirm each candidate government homepage loads, and record where it lands.

Usage: python3 -I verify_sites.py <work-dir>
Reads states.json and localgov.json from the work dir, writes sites-checked.json.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).parent))
from common import get, registrable, robots_allows, title_of  # noqa: E402

work = Path(sys.argv[1])
sites = json.loads((work / "states.json").read_text()) + json.loads((work / "localgov.json").read_text())


def check(s):
    rec = dict(s)
    try:
        if not robots_allows(s["url"]):
            rec.update(status="robots-disallowed")
            return rec
        r = get(s["url"])
        ctype = r.headers.get("content-type", "")
        rec.update(
            httpStatus=r.status_code,
            finalUrl=r.url,
            domain=registrable(urlparse(r.url).netloc),
            title=title_of(r.text) if "html" in ctype else "",
            status="ok" if r.status_code == 200 and "html" in ctype else "blocked-or-error",
        )
    except Exception as e:  # network errors are recorded, not retried aggressively
        rec.update(status="error", error=type(e).__name__)
    return rec


with ThreadPoolExecutor(max_workers=16) as pool:
    results = list(pool.map(check, sites))

(work / "sites-checked.json").write_text(json.dumps(results, indent=1))
from collections import Counter

print(Counter(r["status"] for r in results))
for r in results:
    if r["status"] != "ok":
        print(r["type"], r["name"], r["state"], r.get("httpStatus"), r.get("error"), r["url"])
