"""Step 4: sample up to PER_ENTITY PDFs per entity and pull them from Common Crawl.

Usage: python3 -I fetch_pdfs.py <work-dir>
Reads index/*.json, writes pdfs/<n>/<k>.pdf and sample.json (resumable).

Sampling: records flagged "truncated" (Common Crawl stores at most 1 MiB of a
response) are excluded because a cut-off PDF cannot be parsed; the share excluded
is reported. Remaining records are deduplicated by content digest and by URL
without its query string, then PER_ENTITY are drawn at random with a fixed seed
per entity so the sample can be rebuilt. Each file is read from
data.commoncrawl.org with an HTTP Range request for its WARC record only.
"""
import gzip
import json
import random
import re
import sys
import time
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

PER_ENTITY = 20
S = requests.Session()
S.headers["User-Agent"] = "document-accessibility-study/1.0 (research)"


def dechunk(body: bytes) -> bytes:
    out, i = bytearray(), 0
    while True:
        j = body.find(b"\r\n", i)
        if j < 0:
            break
        size = int(body[i:j].split(b";")[0] or b"0", 16)
        if size == 0:
            break
        out += body[j + 2 : j + 2 + size]
        i = j + 2 + size + 2
    return bytes(out)


def pdf_from_warc(raw: bytes) -> bytes | None:
    data = gzip.decompress(raw)
    _, _, rest = data.partition(b"\r\n\r\n")  # WARC headers
    http_head, _, body = rest.partition(b"\r\n\r\n")
    head = http_head.lower()
    # Common Crawl usually stores the payload already decoded while keeping the
    # original headers, so only decode when the body is not already a PDF.
    if not body.lstrip()[:5] == b"%PDF-":
        try:
            if b"transfer-encoding: chunked" in head:
                body = dechunk(body)
            if b"content-encoding: gzip" in head:
                body = zlib.decompress(body, 16 + zlib.MAX_WBITS)
        except (ValueError, zlib.error):
            return None
    start = body.find(b"%PDF-")
    if start < 0 or start > 1024:
        return None
    return body[start:]


def fetch(rec: dict) -> bytes | None:
    off, ln = int(rec["offset"]), int(rec["length"])
    url = "https://data.commoncrawl.org/" + rec["filename"]
    for attempt in range(5):
        try:
            r = S.get(url, headers={"Range": f"bytes={off}-{off + ln - 1}"}, timeout=120)
            if r.status_code in (200, 206):
                return pdf_from_warc(r.content)
        except (requests.RequestException, OSError, EOFError):
            pass
        time.sleep(3 * (attempt + 1))
    return None


work = Path(sys.argv[1])
(work / "pdfs").mkdir(exist_ok=True)
sample_path = work / "sample.json"
sample = json.loads(sample_path.read_text()) if sample_path.exists() else {}

jobs = []
for f in sorted((work / "index").glob("*.json")):
    n = f.stem
    if n in sample:
        continue
    d = json.loads(f.read_text())
    recs = d["records"]
    total = len({r["digest"] for r in recs})
    truncated = len({r["digest"] for r in recs if "truncated" in r})
    seen_d, seen_u, eligible = set(), set(), []
    for r in recs:
        if "truncated" in r:
            continue
        u = r["url"].split("?")[0].lower()
        if r["digest"] in seen_d or u in seen_u:
            continue
        seen_d.add(r["digest"])
        seen_u.add(u)
        eligible.append(r)
    rng = random.Random(f"title-ii-{d['entity']['name']}-{d['entity']['state']}")
    picked = rng.sample(eligible, min(PER_ENTITY, len(eligible)))
    sample[n] = {"entity": d["entity"], "uniquePdfRecords": total, "truncatedRecords": truncated, "eligible": len(eligible), "files": []}
    (work / "pdfs" / n).mkdir(exist_ok=True)
    for k, r in enumerate(picked):
        jobs.append((n, k, r))


def run(job):
    n, k, r = job
    pdf = fetch(r)
    # The raw CDX line keeps the capture time outside its JSON; the WARC file name carries it too.
    m = re.search(r"CC-MAIN-(\d{14})-", r["filename"])
    captured = r.get("timestamp") or (m.group(1) if m else "")
    entry = {"k": k, "url": r["url"], "captured": captured, "crawl": r["crawl"], "ok": pdf is not None}
    if pdf is not None:
        p = work / "pdfs" / n / f"{k:02d}.pdf"
        p.write_bytes(pdf)
        entry["bytes"] = len(pdf)
    return n, entry


with ThreadPoolExecutor(max_workers=4) as pool:
    for i, (n, entry) in enumerate(pool.map(run, jobs)):
        sample[n]["files"].append(entry)
        if i % 200 == 0:
            print(i, "of", len(jobs), flush=True)
            sample_path.write_text(json.dumps(sample, indent=1))

for v in sample.values():
    v["files"].sort(key=lambda e: e["k"])
sample_path.write_text(json.dumps(sample, indent=1))
ok = sum(e["ok"] for v in sample.values() for e in v["files"])
print("fetched", ok, "of", sum(len(v["files"]) for v in sample.values()))
