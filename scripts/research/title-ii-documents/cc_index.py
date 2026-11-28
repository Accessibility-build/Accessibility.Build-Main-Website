"""Step 3: list the PDFs Common Crawl captured on each entity's domains.

Usage: python3 -I cc_index.py <work-dir>
Reads entities.json, writes index/<n>.json per entity (resumable).

Nothing here touches a government server. Common Crawl's crawler (CCBot) obeys
robots.txt; we read its public CDX index directly from data.commoncrawl.org the
way its own index server does: cluster.idx lists the first SURT key of every
compressed block in the cdx-*.gz shards, so for each domain we fetch only the
block(s) whose key range covers it, with one HTTP Range request each. That is a
handful of requests per domain instead of a scan, which matters: heavier access
patterns got this client rate-limited on 29 November 2026.

Four monthly crawls (August to November 2026) are pooled because Common Crawl
samples links and often captures a government's HTML pages but few of its PDFs.
"""
import bisect
import gzip
import json
import sys
import time
from pathlib import Path

import requests

CRAWLS = ["CC-MAIN-2026-47", "CC-MAIN-2026-43", "CC-MAIN-2026-39", "CC-MAIN-2026-34"]
BASE = "https://data.commoncrawl.org"
S = requests.Session()
S.headers["User-Agent"] = "document-accessibility-study/1.0 (research)"
PAUSE = 0.5
MAX_BLOCKS = 40


def get(url, headers=None, stream=False):
    for attempt in range(8):
        try:
            r = S.get(url, headers=headers or {}, timeout=300, stream=stream)
            if r.status_code in (200, 206):
                time.sleep(PAUSE)
                return r
            if r.status_code in (403, 429, 503):
                time.sleep(120 * (attempt + 1))  # rate-limited: back off hard
                continue
        except requests.RequestException:
            pass
        time.sleep(10 * (attempt + 1))
    raise RuntimeError(f"failed: {url}")


def load_cluster(work: Path, crawl: str):
    cache = work / f"cluster-{crawl}.idx"
    if not cache.exists():
        r = get(f"{BASE}/cc-index/collections/{crawl}/indexes/cluster.idx")
        cache.write_bytes(r.content)
    keys, blocks = [], []
    for line in cache.read_text().splitlines():
        key, rest = line.split("\t", 1)
        shard, off, ln, _ = rest.split("\t")
        keys.append(key.split(" ")[0])
        blocks.append((shard, int(off), int(ln)))
    return keys, blocks


def surt_prefix(domain: str) -> str:
    return ",".join(reversed(domain.lower().split(".")))


def records_for(domain, crawl, keys, blocks):
    p = surt_prefix(domain)
    lo, hi = p + ")", p + "-"
    i = max(bisect.bisect_left(keys, lo) - 1, 0)
    j = bisect.bisect_left(keys, hi)
    span = list(range(i, j + 1))
    if len(span) > MAX_BLOCKS:  # very large domains: an even spread of blocks, not the first few
        step = len(span) / MAX_BLOCKS
        span = [span[int(k * step)] for k in range(MAX_BLOCKS)]
    out = []
    for shard, off, ln in (blocks[k] for k in span):
        r = get(f"{BASE}/cc-index/collections/{crawl}/indexes/{shard}", headers={"Range": f"bytes={off}-{off + ln - 1}"})
        for line in gzip.decompress(r.content).decode("utf-8", "replace").splitlines():
            surt, _, rest = line.partition(" ")
            if not (lo <= surt < hi):
                continue
            try:
                rec = json.loads(rest.split(" ", 1)[1])
            except (ValueError, IndexError):
                continue
            if rec.get("mime-detected") != "application/pdf" or rec.get("status") != "200":
                continue
            rec["crawl"] = crawl
            out.append(rec)
    return out, len(span)


work = Path(sys.argv[1])
entities = json.loads((work / "entities.json").read_text())
(work / "index").mkdir(exist_ok=True)
clusters = {c: load_cluster(work, c) for c in CRAWLS}
for n, e in enumerate(entities):
    dest = work / "index" / f"{n:03d}.json"
    if dest.exists():
        continue
    recs, meta = [], []
    for crawl in CRAWLS:
        keys, blocks = clusters[crawl]
        for d in e["domains"]:
            got, nblocks = records_for(d, crawl, keys, blocks)
            recs.extend(got)
            meta.append({"crawl": crawl, "domain": d, "blocks": nblocks, "records": len(got)})
    dest.write_text(json.dumps({"entity": e, "meta": meta, "records": recs}))
    uniq = len({r["digest"] for r in recs})
    trunc = len({r["digest"] for r in recs if "truncated" in r})
    print(f"{n:03d} {e['type']:6} {e['name'][:34]:34} uniquePdfs={uniq:6} truncated={trunc:5}", flush=True)
