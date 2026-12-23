"""Download the complaint (docket entry 1, main document) for each case in frame.csv, where the
RECAP archive holds it.

Usage:
  python3 -I scripts/research/ada-complaints/fetch_complaints.py research-data/ada-complaints

Public files only (storage.courtlistener.com), no account. One request per second. Every result
is appended to fetch-log.jsonl, so a re-run skips cases already tried; pass --retry-errors to try
network failures again. A 403 or 404 means the archive does not hold that complaint.
"""

import csv
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

UA = "AccessibilityBuildResearch/1.0 (ADA complaints study)"
BASE = "https://storage.courtlistener.com/recap"
DELAY = 1.0


def key(row):
    return f"{row['court_id']}.{row['pacer_case_id']}"


def url_for(row):
    k = f"gov.uscourts.{row['court_id']}.{row['pacer_case_id']}"
    return f"{BASE}/{k}/{k}.1.0.pdf"


def main(out_dir: str, retry_errors: bool) -> None:
    out = Path(out_dir)
    pdf_dir = out / "pdf"
    pdf_dir.mkdir(parents=True, exist_ok=True)
    log_path = out / "fetch-log.jsonl"
    done = {}
    if log_path.exists():
        for line in log_path.read_text().splitlines():
            rec = json.loads(line)
            done[rec["key"]] = rec
    rows = list(csv.DictReader(open(out / "frame.csv", encoding="utf-8")))
    todo = []
    for r in rows:
        prev = done.get(key(r))
        if prev is None or (retry_errors and prev["status"] not in (200, 403, 404)):
            todo.append(r)
    print(f"{len(rows)} cases in frame, {len(todo)} to fetch", flush=True)
    with open(log_path, "a") as log:
        for i, r in enumerate(todo, 1):
            k, url = key(r), url_for(r)
            target = pdf_dir / f"{k}.pdf"
            rec = {"key": k, "docket_id": r["id"], "url": url}
            started = time.time()
            try:
                req = urllib.request.Request(url, headers={"User-Agent": UA})
                with urllib.request.urlopen(req, timeout=60) as resp:
                    data = resp.read()
                    target.write_bytes(data)
                    rec.update(status=resp.status, bytes=len(data))
            except urllib.error.HTTPError as e:
                rec.update(status=e.code)
            except Exception as e:  # network failure, retried with --retry-errors
                rec.update(status="error", error=type(e).__name__)
            log.write(json.dumps(rec) + "\n")
            log.flush()
            if i % 100 == 0:
                print(f"{i}/{len(todo)}", flush=True)
            time.sleep(max(0.0, DELAY - (time.time() - started)))
    print("finished", flush=True)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    main(args[0] if args else "research-data/ada-complaints", "--retry-errors" in sys.argv)
