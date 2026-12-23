"""Filter the CourtListener dockets bulk CSV (read from stdin) down to the study frame.

Usage (streams the public file, never stores it):
  curl -s https://com-courtlistener-storage.s3-us-west-2.amazonaws.com/bulk-data/dockets-2026-09-30.csv.bz2 \
    | bzcat | python3 -I scripts/research/ada-complaints/frame.py research-data/ada-complaints

Keeps federal district court civil dockets with nature of suit 446 (Americans with Disabilities,
Other) filed 1 January to 30 September 2026. Writes frame.csv (gitignored folder) and
frame-stats.json. Case names stay in the gitignored output only.
"""

import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

START, END = "2026-01-01", "2026-09-30"
KEEP = ["id", "court_id", "pacer_case_id", "docket_number", "date_filed", "date_terminated",
        "case_name", "cause", "nature_of_suit", "jury_demand", "federal_dn_case_type"]
# District civil docket numbers look like 1:26-cv-01234 or 2:26-cv-00012.
CIVIL = re.compile(r"\b\d+:\d{2}-cv-\d+", re.I)


def main(out_dir: str) -> None:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    csv.field_size_limit(10**9)
    reader = csv.DictReader(sys.stdin)
    stats = Counter()
    by_court = Counter()
    with open(out / "frame.csv", "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=KEEP)
        writer.writeheader()
        for row in reader:
            stats["rows"] += 1
            if stats["rows"] % 5_000_000 == 0:
                print(f"{stats['rows']:,} rows read, {stats['kept']:,} kept", file=sys.stderr, flush=True)
            nos = (row.get("nature_of_suit") or "").strip()
            if not nos.startswith("446"):
                continue
            stats["nos446_any_date"] += 1
            filed = (row.get("date_filed") or "")[:10]
            if not (START <= filed <= END):
                continue
            stats["nos446_in_window"] += 1
            if not CIVIL.search(row.get("docket_number") or ""):
                stats["dropped_not_district_civil"] += 1
                continue
            if not (row.get("pacer_case_id") or "").strip():
                stats["dropped_no_pacer_case_id"] += 1
                continue
            writer.writerow({k: row.get(k, "") for k in KEEP})
            stats["kept"] += 1
            by_court[row.get("court_id", "")] += 1
    (out / "frame-stats.json").write_text(json.dumps({
        "source": "CourtListener bulk data, dockets-2026-09-30.csv.bz2",
        "window": [START, END],
        "counts": dict(stats),
        "by_court": dict(by_court.most_common()),
    }, indent=2))
    print(json.dumps(dict(stats)), file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "research-data/ada-complaints")
