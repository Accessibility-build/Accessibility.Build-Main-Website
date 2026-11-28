"""Step 7: turn per-file results into the published dataset.

Usage: python3 -I aggregate.py <work-dir> <out-json>
Reads entities.json, sample.json, index/, results.json, vera-rules.json and
crosscheck.json; writes lib/data/government-pdf-accessibility-2026.json.

Inclusion: a government is in the analysis when Common Crawl holds at least
MIN_ELIGIBLE complete (not truncated) PDFs on its domains. Governments below that
are listed as excluded, not replaced, so "the 100 largest cities" stays true.
Rates are reported two ways: pooled across all sampled documents, and as the
median of each government's own rate, so a few large samples cannot dominate.
"""
import json
import re
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

MIN_ELIGIBLE = 10
work = Path(sys.argv[1])
out_path = Path(sys.argv[2])

entities = json.loads((work / "entities.json").read_text())
sample = json.loads((work / "sample.json").read_text())
rows = json.loads((work / "results.json").read_text())
rules = json.loads((work / "vera-rules.json").read_text())
cross = json.loads((work / "crosscheck.json").read_text()) if (work / "crosscheck.json").exists() else []


def has_text(r):
    return (r.get("textChars") or 0) >= 20


def all_four(r):
    return r["tagged"] and bool(r["lang"]) and r["titleOk"] and has_text(r)


def ua_beyond_id(r):
    return bool(r.get("uaCompliant") or r.get("uaOnlyMissingId"))


def year(r):
    m = re.match(r"(\d{4})-", r.get("created") or "")
    y = int(m.group(1)) if m else None
    return y if y and 1993 <= y <= 2026 else None


SCANNER = re.compile(r"scan|ricoh|xerox|canon|konica|sharp|kyocera|brother|toshiba|epson|lexmark|paper capture|hp digital sending|clearscan|fujifilm|kofax|ocr", re.I)


def producer_family(r):
    t = f"{r.get('creator', '')} {r.get('producer', '')}"
    if SCANNER.search(t):
        return "Scanner or OCR"
    if re.search(r"word|pdfmaker.*word", t, re.I):
        return "Microsoft Word"
    if re.search(r"excel", t, re.I):
        return "Microsoft Excel"
    if re.search(r"powerpoint", t, re.I):
        return "Microsoft PowerPoint"
    if re.search(r"indesign", t, re.I):
        return "Adobe InDesign"
    if re.search(r"crystal|report|ssrs|jasper|tableau|cognos", t, re.I):
        return "Reporting software"
    if re.search(r"chrome|skia|chromium|wkhtmltopdf|headless", t, re.I):
        return "Browser print"
    if re.search(r"google docs|google", t, re.I):
        return "Google Docs"
    if re.search(r"acrobat|distiller|adobe pdf library", t, re.I):
        return "Adobe Acrobat (other)"
    if not t.strip():
        return "Unknown"
    return "Other"


def rate(items, fn):
    items = list(items)
    return round(100 * sum(1 for r in items if fn(r)) / len(items), 1) if items else None


readable_by_entity = defaultdict(list)
unreadable = Counter()
for r in rows:
    if r.get("readable"):
        readable_by_entity[r["entity"]].append(r)
    else:
        unreadable["password" if r.get("passwordRequired") else "damaged"] += 1

included, excluded = [], []
for n, e in enumerate(entities):
    key = f"{n:03d}"
    s = sample.get(key, {})
    docs = readable_by_entity.get(key, [])
    base = {
        "name": re.sub(r" (city|town|municipality|urban county|metropolitan government \(balance\)|metro government \(balance\))$", "", e["name"]).replace("Louisville/Jefferson County", "Louisville"),
        "censusName": e["name"],
        "type": e["type"],
        "state": e["state"],
        "pop2020": e.get("pop2020"),
        "domains": e["domains"],
        "pdfsInArchive": s.get("uniquePdfRecords", 0),
        "truncatedInArchive": s.get("truncatedRecords", 0),
    }
    if s.get("eligible", 0) < MIN_ELIGIBLE or len(docs) < MIN_ELIGIBLE // 2:
        excluded.append({**base, "eligible": s.get("eligible", 0)})
        continue
    included.append(
        {
            **base,
            "sampled": len(docs),
            "tagged": rate(docs, lambda r: r["tagged"]),
            "language": rate(docs, lambda r: bool(r["lang"])),
            "title": rate(docs, lambda r: r["titleOk"]),
            "textLayer": rate(docs, has_text),
            "allFour": rate(docs, all_four),
            "uaBeyondId": rate([r for r in docs if "uaCompliant" in r], ua_beyond_id),
        }
    )

inc_keys = {f"{n:03d}" for n, e in enumerate(entities) if any(i["censusName"] == e["name"] and i["state"] == e["state"] for i in included)}
docs = [r for k in inc_keys for r in readable_by_entity[k]]
vera_docs = [r for r in docs if "uaCompliant" in r]


def block(items):
    v = [r for r in items if "uaCompliant" in r]
    return {
        "documents": len(items),
        "tagged": rate(items, lambda r: r["tagged"]),
        "language": rate(items, lambda r: bool(r["lang"])),
        "title": rate(items, lambda r: r["titleOk"]),
        "textLayer": rate(items, has_text),
        "allFour": rate(items, all_four),
        "uaCompliant": rate(v, lambda r: r.get("uaCompliant")),
        "uaBeyondId": rate(v, ua_beyond_id),
    }


def median_of(field, group):
    vals = [i[field] for i in group if i[field] is not None]
    return round(statistics.median(vals), 1) if vals else None


by_type = {}
for t in ("state", "city", "county"):
    keys = {f"{n:03d}" for n, e in enumerate(entities) if e["type"] == t} & inc_keys
    items = [r for k in keys for r in readable_by_entity[k]]
    grp = [i for i in included if i["type"] == t]
    by_type[t] = {**block(items), "governments": len(grp), "medianTagged": median_of("tagged", grp), "medianAllFour": median_of("allFour", grp)}

buckets = [("Before 2015", None, 2014), ("2015 to 2019", 2015, 2019), ("2020 to 2022", 2020, 2022), ("2023 to 2024", 2023, 2024), ("2025 to 2026", 2025, 2026)]
by_year = []
for label, lo, hi in buckets:
    items = [r for r in docs if year(r) and (lo is None or year(r) >= lo) and year(r) <= hi]
    by_year.append({"label": label, **block(items)})
no_date = [r for r in docs if not year(r)]

fam = defaultdict(list)
for r in docs:
    fam[producer_family(r)].append(r)
by_producer = sorted(({"family": f, **block(items)} for f, items in fam.items()), key=lambda x: -x["documents"])

forms = [r for r in docs if (r.get("formFields") or 0) > 0]
print_to_pdf = [r for r in docs if "print to pdf" in f"{r.get('creator', '')} {r.get('producer', '')}".lower()]
rule_counts = Counter(rule for r in vera_docs for rule in set(r.get("uaFailedRules", [])) if rule != "5-1")
top_rules = [
    {"rule": k, "clause": rules.get(k, {}).get("clause"), "description": rules.get(k, {}).get("description", ""), "documents": c, "share": round(100 * c / len(vera_docs), 1)}
    for k, c in rule_counts.most_common(12)
]

agree = {}
ok = [c for c in cross if "error" not in c]
for f in ("tagged", "lang", "title"):
    agree[f] = {"checked": len(ok), "agree": sum(1 for c in ok if c[f][0] == c[f][1])}

langs = Counter((r["lang"] or "").lower().split("-")[0] for r in docs if r["lang"])
out = {
    "_note": "Generated by scripts/research/title-ii-documents/aggregate.py. Do not edit by hand; re-run the pipeline.",
    "measuredOn": "2026-11-29",
    "crawls": ["CC-MAIN-2026-34", "CC-MAIN-2026-39", "CC-MAIN-2026-43", "CC-MAIN-2026-47"],
    "verapdfVersion": "1.30.2",
    "minEligible": MIN_ELIGIBLE,
    "perGovernmentSample": 20,
    "archive": {
        "uniquePdfs": sum(s.get("uniquePdfRecords", 0) for s in sample.values()),
        "truncatedPdfs": sum(s.get("truncatedRecords", 0) for s in sample.values()),
    },
    "governments": {"candidates": len(entities), "included": len(included), "excluded": len(excluded)},
    "unreadable": dict(unreadable),
    "overall": {**block(docs), "medianTagged": median_of("tagged", included), "medianAllFour": median_of("allFour", included)},
    "byType": by_type,
    "byYear": by_year,
    "undatedDocuments": len(no_date),
    "byProducer": by_producer,
    "forms": {**block(forms), "share": rate(docs, lambda r: (r.get("formFields") or 0) > 0)},
    "printToPdf": block(print_to_pdf),
    "topUaFailures": top_rules,
    "languages": langs.most_common(6),
    "crosscheck": agree,
    "governmentsIncluded": sorted(included, key=lambda i: ({"state": 0, "city": 1, "county": 2}[i["type"]], -(i["pop2020"] or 10**9))),
    "governmentsExcluded": excluded,
}
out_path.write_text(json.dumps(out, indent=1) + "\n")
print(json.dumps({k: out[k] for k in ("governments", "overall", "byType", "forms")}, indent=1))
