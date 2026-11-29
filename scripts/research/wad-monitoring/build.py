"""Build lib/data/wad-monitoring-2022-2024.json from source.json.

source.json is the field-by-field extraction of every national monitoring report for the
Web Accessibility Directive's second reporting period (2022 to 2024), with quotes and page
locators. This script adds the derived totals and the editorial classification used on
/research/wad-monitoring-2022-2024 (the CLASSIFY table below), so every number on the page
traces back to a quote in source.json.

Usage: python3 -I scripts/research/wad-monitoring/build.py
"""
import collections
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
src = json.loads((Path(__file__).parent / "source.json").read_text())

# metric: what the country's own headline measures.
#   bands    share or count of sites in status bands (fully / partially / not conformant, or score bands)
#   score    average score or share of criteria passed per site
#   rate     average non-conformance rate
#   self     figures declared by the public bodies themselves, not measured by the monitor
#   counts   counts of failures or issues only, no rate
#   none     no results in the report
# zeroFull: True when the report says no website in the in-depth sample fully conformed.
# lead: the report's own headline, shortened, in English (from headlineResults in source.json).
CLASSIFY = {
    "AT": ("bands", True, "No website in the in-depth sample met every WCAG criterion; sites meeting under half fell from 39% (2022) to 9% (2024)."),
    "BE": ("bands", True, "72% of sites in simplified audits were non-compliant, down from 76% in 2021; no in-depth audit found a fully compliant site."),
    "BG": ("counts", True, "None of the 45 sites checked in depth met the standard; errors were found on 98.8% of home pages checked."),
    "CY": ("counts", False, "8,983 violations on 111 websites in simplified checks; monitoring ran in 2024 only."),
    "CZ": ("bands", False, "Entities matching their own accessibility statement: 25.8% (2022), 15.7% (2023), 56.6% (2024)."),
    "DE": ("counts", True, "No website and no app met every tested requirement; statements present on 47.75% of sites in 2024."),
    "DK": ("bands", True, "38% of sites in simplified checks were fully compliant by Denmark's score bands; none of the 66 in-depth sites were."),
    "EE": ("rate", False, "Average share of failed requirements in in-depth checks fell from 18.9% to 12.44% over three years."),
    "EL": ("counts", False, "17,717 violations on 29 in-depth sites in 2024; 90.69% of sites had no compliant statement."),
    "ES": ("none", False, "The report gives sample sizes only and links out to annual reports for results."),
    "FI": ("counts", True, "Only 6% of sites had no deficiency in 668 simplified checks; every in-depth site deviated from EN 301 549."),
    "FR": ("self", False, "Average RGAA conformance of essential online procedures reached 59%, as declared by the bodies themselves."),
    "HR": ("score", False, "No website met more than half of all monitored requirements (highest 47.22%)."),
    "HU": ("counts", False, "4 of 73 in-depth website checks and 2 of 48 app checks fully met the requirements; 28% of checks found a statement."),
    "IE": ("score", False, "Pages with no automated errors rose from 22.8% (Oct 2023) to 58.9% (Oct 2024)."),
    "IT": ("counts", False, "681,937 pages and PDFs examined, with failures reported as each criterion's share of the total."),
    "LT": ("bands", False, "27.6% of sites met the checked criteria in 2024, rising to 56.2% after a re-check."),
    "LU": ("score", False, "Average in-depth website score rose from 44% (first campaign) to 61% in 2024; 1 fully conformant site in 2024."),
    "LV": ("counts", True, "None of the websites or apps examined in 2024 fully met the requirements."),
    "MT": ("score", False, "Average accessibility score: 72% for simplified checks, 50% for in-depth websites, 60% for apps."),
    "NL": ("counts", False, "5.2% of automatically tested sites had no errors at all; none of the 24 apps fully met the standard."),
    "NO": ("self", False, "Monitoring had not started; bodies' own statements claim 82% of criteria met, and a 255-site pilot scored 91 of 100."),
    "PL": ("bands", True, "None of the 200 websites or 89 apps checked in depth was fully compliant."),
    "PT": ("rate", False, "Average non-conformance across clauses stayed at 43%, unchanged from the first period."),
    "RO": ("bands", False, "In 2024, 113 of 843 sites were rated accessible by an automated tool (a score band, not WCAG conformance)."),
    "SE": ("bands", False, "2% of in-depth sites fell in the good accessibility band; 66% were very hard or impossible to use for many people."),
    "SI": ("counts", False, "982 non-conformities in 394 simplified inspections, an average of 2.49 per body."),
    "SK": ("score", False, "Average rating of 51% in simplified checks and 50% in depth, both in Slovakia's most serious band."),
}
# Accessibility statements, where the report measured them on its sample (from accessibilityStatements
# in source.json). Measures differ, so each row says what was counted.
STATEMENTS = [
    ("DE", "Statement present on 47.75% of checked websites in 2024 (36.13% in 2020/2021); only 13.42% met every requirement of the model statement."),
    ("AT", "55% (2022), 51% (2023) and 57% (2024) of monitored websites and apps had a statement."),
    ("HU", "A statement was found in 316 of 1,123 checks (28%)."),
    ("MT", "56% of websites in simplified checks had no statement and 37% a non-compliant one; no app had one."),
    ("EL", "380 of 419 websites (90.69%) had no statement or a non-compliant one in 2024."),
    ("IE", "66.7% of websites and all mobile apps monitored had no statement in line with the requirements (2024)."),
    ("SI", "In 2024, 50 of 164 bodies (30.49%) had a compliant statement and 45 (27.44%) had none."),
    ("FI", "The statement was missing on 17% (2022), 16% (2023) and 11% (2024) of websites in simplified checks."),
    ("PL", "89 of 100 in-depth websites had a statement in 2024, but only 1 was correct."),
    ("SK", "In 2024, 156 of 237 websites had a statement in the required format, but only 2 were accurate when compared with the test findings."),
]

METRIC_LABEL = {
    "bands": "Sites in status bands",
    "score": "Average score",
    "rate": "Average failure rate",
    "self": "Self-declared by bodies",
    "counts": "Counts of issues only",
    "none": "No results in report",
}


def total(x):
    if x is None:
        return None, None
    if isinstance(x, (int, float)):
        return int(x), "stated"
    if isinstance(x, dict):
        if isinstance(x.get("total"), int):
            return x["total"], "stated"
        years = {k: v for k, v in x.items() if re.fullmatch(r"20\d\d", k) and isinstance(v, int)}
        if years:
            return sum(years.values()), "sum of yearly figures" if len(years) > 1 else f"{next(iter(years))} only"
    return None, None


def failure_scs(c):
    out = []
    for f in (c.get("commonFailures") or [])[:3]:
        sc = str(f.get("sc") if isinstance(f, dict) else f)
        head = sc.split("(")[0]
        for m in re.findall(r"\b[1-4]\.\d{1,2}\.\d{1,2}\b", head):
            if m not in out:
                out.append(m)
    return out


countries, missing = [], []
tally = collections.Counter()
for c in src["countries"]:
    code = c["countryCode"]
    if code not in CLASSIFY:
        missing.append({"country": c["country"], "code": code, "status": c.get("status"), "note": (c.get("caveats") or [""])[0] if isinstance(c.get("caveats"), list) else c.get("caveats")})
        continue
    metric, zero_full, lead = CLASSIFY[code]
    s, s_how = total(c.get("websitesSimplified"))
    d, d_how = total(c.get("websitesInDepth"))
    a, a_how = total(c.get("mobileAppsInDepth"))
    scs = failure_scs(c)
    tally.update(scs)
    std = c.get("standard") or {}
    countries.append({
        "country": c["country"].replace(" (including Åland)", ""),
        "code": code,
        "status": c.get("status"),
        "body": c.get("publishingBody"),
        "reportUrl": c.get("reportUrl"),
        "language": c.get("language"),
        "simplified": s, "simplifiedHow": s_how,
        "inDepth": d, "inDepthHow": d_how,
        "apps": a, "appsHow": a_how,
        "en301549": std.get("en301549Version"),
        "metric": metric,
        "metricLabel": METRIC_LABEL[metric],
        "zeroFullyConformantInDepth": zero_full,
        "lead": lead,
        "headlines": c.get("headlineResults") or [],
        "statements": (c.get("accessibilityStatements") or {}).get("value") if isinstance(c.get("accessibilityStatements"), dict) else c.get("accessibilityStatements"),
        "topFailures": scs,
        "confidence": c.get("confidence"),
        "caveats": c.get("caveats"),
    })

countries.sort(key=lambda r: r["country"])
derived = src["crossCountry"]["derivedTotals"]
with_fail = sum(1 for r in countries if r["topFailures"])
out = {
    "_note": "Generated by scripts/research/wad-monitoring/build.py from source.json. Do not edit by hand.",
    "compiledOn": src["compiledOn"],
    "commissionIndexUrl": src["commissionIndexUrl"],
    "firstRoundUrl": src["firstRound2020to2021"]["url"],
    "commissionSynthesis": src["commissionSynthesis"],
    "reportsFound": len(countries),
    "onCommissionPage": len([r for r in countries if r["code"] not in ("ES", "RO")]),
    "partial": [r["code"] for r in countries if r["status"] == "partial"],
    "missing": missing,
    "metricCounts": dict(collections.Counter(r["metric"] for r in countries)),
    "metricLabels": METRIC_LABEL,
    "zeroFullyConformant": [r["country"] for r in countries if r["zeroFullyConformantInDepth"]],
    "failureTally": [{"sc": k, "countries": v} for k, v in tally.most_common(8)],
    "countriesListingFailures": with_fail,
    "totals": {
        "simplifiedChecks": derived["simplifiedWebsiteChecks"],
        "simplifiedExcludingPoland": derived["simplifiedExcludingPoland"],
        "polandSimplified": derived["polandSimplified"],
        "inDepthWebsiteChecksExcludingFrance": derived["inDepthWebsiteChecksExcludingFrance"],
        "inDepthAppChecks": derived["inDepthAppChecks"],
        "caveat": derived["caveat"],
    },
    "statements": [{"code": c, "country": next(r["country"] for r in countries if r["code"] == c), "finding": f} for c, f in STATEMENTS],
    "countries": countries,
}
dest = ROOT / "lib/data/wad-monitoring-2022-2024.json"
dest.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(json.dumps({k: out[k] for k in ("reportsFound", "onCommissionPage", "partial", "metricCounts", "zeroFullyConformant", "failureTally", "countriesListingFailures")}, indent=1, ensure_ascii=False))
print("missing:", [m["code"] for m in missing])
