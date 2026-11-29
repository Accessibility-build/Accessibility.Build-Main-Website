"""Aggregate site-scan results into a published dataset.

Usage:
  python3 -I aggregate.py --scan <scan.jsonl> [--retry <retry.jsonl>] --in <in.json> --group <field> --out <dataset.json> [--meta <meta.json>]

Only aggregates and the list of organisations tested are written. Per-organisation results stay in
research-data/ (gitignored), as for the other studies.

Definitions (per organisation; "pages" are the public pages listed for it in in.json):
- measurable: the home page loaded and passed the render gate (no bot wall, error or empty page)
- automated failures: axe-core violations with the WCAG 2.0, 2.1 and 2.2 A and AA tags
- focus hidden (2.4.11): at least one keyboard focus stop entirely covered by sticky or fixed author
  content other than a cookie or consent banner, measured with consent banners hidden by CSS
- banner hides focus: with the page as first loaded, at least one focus stop entirely covered by a
  cookie or consent banner
- paste blocked (3.3.8): pasting into a password or username field is cancelled by the page
- overlay: an overlay widget detected by network request, DOM or script global
"""
import argparse
import collections
import json
import re
import statistics
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--scan", required=True)
ap.add_argument("--retry")
ap.add_argument("--confirm", help="second keyboard run on every site flagged for hidden focus")
ap.add_argument("--in", dest="inp", required=True)
ap.add_argument("--group", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--meta")
a = ap.parse_args()

CONSENT_RE = re.compile(r"cookie|consent|gdpr|cmp|privacy|onetrust|didomi|cybot|usercentrics|axeptio|tarteaucitron|iubenda|truste|qc-cmp|sp_message", re.I)
NOT_OVERLAYS = {"ReadSpeaker"}
WCAG22_ONLY = {"target-size"}
# Covering layers whose names show a pop-up, prompt or backdrop rather than a sticky header, footer or button.
POPUP_HINT = re.compile(r"pop|layer|transparent|webpush|backdrop|mask|modal|overlay|lightbox|dialog", re.I)  # text-to-speech, not a remediation overlay


def load(path):
    rows = {}
    if path and Path(path).exists():
        for line in Path(path).read_text().splitlines():
            if line.strip():
                r = json.loads(line)
                rows[r["id"]] = r  # latest line wins
    return rows


scan = load(a.scan)
retry = load(a.retry)
confirm = load(a.confirm)
entities = json.loads(Path(a.inp).read_text())
meta = json.loads(Path(a.meta).read_text()) if a.meta else {}

# A retry run re-measures non-home pages that failed the old render gate; its pages replace those
# pages when they are now measurable.
for eid, r in retry.items():
    base = scan.get(eid)
    if not base:
        continue
    if not base.get("measurable") and r.get("measurable"):
        scan[eid] = r
        continue
    for rp in r.get("pages", []):
        for i, bp in enumerate(base.get("pages", [])):
            if bp["role"] == rp["role"] and bp.get("outcome") != "ok" and rp.get("outcome") == "ok":
                base["pages"][i] = rp


def stops_hidden_by_other(stops):
    n = 0
    for s in stops or []:
        if s.get("fullyByOther") and not any(CONSENT_RE.search(c) for c in s.get("coverers", [])) and not s.get("selfConsent"):
            n += 1
    return n


def stops_hidden_by_consent(stops):
    n = 0
    for s in stops or []:
        if s.get("selfConsent"):
            continue
        if s.get("fullyByConsent") or (s.get("fullyByOther") and any(CONSENT_RE.search(c) for c in s.get("coverers", []))):
            n += 1
    return n


def paste_blocked(p):
    for f in p.get("paste") or []:
        if not f.get("pasteBlocked"):
            continue
        name = (f.get("name") or "").lower()
        if f.get("type") == "password" or (p.get("hasPassword") and re.search(r"user|login|email|client|mobile|phone|id$", name + " " + (f.get("autocomplete") or ""))):
            return True
    return False


org = []
for e in entities:
    r = scan.get(e["id"])
    rec = {"id": e["id"], "name": e["name"], "group": e.get(a.group), "scanned": bool(r)}
    if not r:
        org.append(rec)
        continue
    pages = r.get("pages", [])
    home = pages[0] if pages else {}
    ok = [p for p in pages if p.get("outcome") == "ok"]
    rec.update({
        "homeOutcome": home.get("outcome", r.get("homeOutcome")),
        "measurable": home.get("outcome") == "ok",
        "pagesListed": len(pages),
        "pagesMeasured": len(ok),
        "roles": {p["role"]: p.get("outcome") for p in pages},
    })
    if rec["measurable"]:
        hv = home.get("axe", {}).get("violations", []) if "error" not in home.get("axe", {}) else None
        rec["homeAxeOk"] = hv is not None
        rec["homeRules"] = [v["id"] for v in hv] if hv is not None else []
        rec["homeViolationNodes"] = sum(v["nodes"] for v in hv) if hv is not None else None
        rec["anyPageRules"] = sorted({v["id"] for p in ok for v in (p.get("axe", {}).get("violations") or [])})
        kb_pages = [p for p in ok if p.get("keyboardNoConsent")]
        rec["keyboardMeasured"] = any(len(p.get("keyboardNoConsent") or []) >= 3 for p in ok)
        rec["focusHiddenStops"] = sum(stops_hidden_by_other(p.get("keyboardNoConsent")) for p in ok)
        rec["focusHidden"] = rec["focusHiddenStops"] > 0
        rec["focusHiddenBy"] = sorted({c for p in ok for s in (p.get("keyboardNoConsent") or []) if s.get("fullyByOther") for c in s.get("coverers", []) if not CONSENT_RE.search(c)})[:4]
        # A site counts as hiding focus only if a second run, with sticky content and open pop-ups told
        # apart, finds a stop fully covered again. Focus that wanders behind an open pop-up is counted apart.
        rec["focusFirstRun"] = rec["focusHidden"]
        rec["focusBehindPopup"] = False
        if a.confirm:
            c = confirm.get(e["id"])
            cpages = [p for p in (c or {}).get("pages", []) if p.get("outcome") == "ok"]
            stops = [s for p in cpages for s in (p.get("keyboardNoConsent") or []) if not s.get("selfConsent")]
            def popup_like(s):
                return s.get("fullyByPopup") or (s.get("fullyBySticky") and s.get("coverers") and all(POPUP_HINT.search(x) for x in s["coverers"]))
            stk = [s for s in stops if s.get("fullyBySticky") and not popup_like(s) and not any(CONSENT_RE.search(x) for x in s.get("coverers", []))]
            pop = [s for s in stops if popup_like(s)]
            rec["focusHidden"] = bool(rec["focusFirstRun"] and stk)
            rec["focusBehindPopup"] = bool(rec["focusFirstRun"] and pop)
            rec["focusHiddenBy"] = sorted({x for s in stk for x in s.get("coverers", [])})[:4]
            rec["focusConfirmMeasured"] = bool(cpages)
        rec["bannerHidesFocus"] = any(stops_hidden_by_consent(p.get("keyboard")) for p in ok)
        rec["targetSize"] = any(v["id"] == "target-size" for p in ok for v in (p.get("axe", {}).get("violations") or []))
        login_pages = [p for p in ok if p.get("hasPassword") or p["role"] == "login"]
        rec["loginMeasured"] = any(p.get("paste") for p in login_pages)
        rec["pasteBlocked"] = any(paste_blocked(p) for p in login_pages)
        rec["captcha"] = sorted({c for p in ok for c in (p.get("captcha") or [])})
        rec["overlays"] = sorted({o["vendor"] for p in ok for o in (p.get("overlay") or []) if o["vendor"] not in NOT_OVERLAYS})
        rec["a11yLink"] = bool(home.get("a11yLinks"))
        rec["lang"] = home.get("lang")
        rec["byRole"] = {p["role"]: [v["id"] for v in (p.get("axe", {}).get("violations") or [])] for p in ok if p.get("axe") and "error" not in p["axe"]}
    org.append(rec)


def pct(n, d):
    return round(100 * n / d, 1) if d else None


def summary(items):
    m = [x for x in items if x.get("measurable") and x.get("homeAxeOk")]
    kb = [x for x in m if x.get("keyboardMeasured")]
    lg = [x for x in m if x.get("loginMeasured")]
    rules_home = collections.Counter(rule for x in m for rule in x["homeRules"])
    return {
        "organisations": len(items),
        "measurable": len(m),
        "notMeasurable": collections.Counter(x.get("homeOutcome", "not scanned") for x in items if not (x.get("measurable") and x.get("homeAxeOk"))),
        "homeAnyFailure": pct(sum(1 for x in m if x["homeRules"]), len(m)),
        # WCAG 2.1 only: the same, ignoring target-size, the one WCAG 2.2 AA rule in axe-core 4.11
        "homeAnyFailure21": pct(sum(1 for x in m if set(x["homeRules"]) - WCAG22_ONLY), len(m)),
        "anyPageFailure21": pct(sum(1 for x in m if set(x["anyPageRules"]) - WCAG22_ONLY), len(m)),
        "anyPageFailure": pct(sum(1 for x in m if x["anyPageRules"]), len(m)),
        "medianHomeRules": statistics.median([len(x["homeRules"]) for x in m]) if m else None,
        "medianHomeNodes": statistics.median([x["homeViolationNodes"] for x in m]) if m else None,
        "contrast": pct(sum(1 for x in m if "color-contrast" in x["anyPageRules"]), len(m)),
        "targetSize": pct(sum(1 for x in m if x["targetSize"]), len(m)),
        "keyboardMeasured": len(kb),
        "focusHidden": pct(sum(1 for x in kb if x["focusHidden"]), len(kb)),
        "focusHiddenCount": sum(1 for x in kb if x["focusHidden"]),
        "focusBehindPopup": pct(sum(1 for x in kb if x.get("focusBehindPopup")), len(kb)),
        "focusBehindPopupCount": sum(1 for x in kb if x.get("focusBehindPopup")),
        "bannerHidesFocus": pct(sum(1 for x in kb if x["bannerHidesFocus"]), len(kb)),
        "loginMeasured": len(lg),
        "pasteBlocked": sum(1 for x in lg if x["pasteBlocked"]),
        "pasteBlockedPct": pct(sum(1 for x in lg if x["pasteBlocked"]), len(lg)),
        "captcha": sum(1 for x in m if x["captcha"]),
        "overlay": sum(1 for x in m if x["overlays"]),
        "overlayVendors": collections.Counter(v for x in m for v in x["overlays"]).most_common(),
        "a11yLink": pct(sum(1 for x in m if x["a11yLink"]), len(m)),
        "a11yLinkCount": sum(1 for x in m if x["a11yLink"]),
        "noLang": sum(1 for x in m if not x.get("lang")),
        "topHomeRules": [{"rule": k, "sites": c, "share": pct(c, len(m))} for k, c in rules_home.most_common(12)],
    }


def any_new(items):
    m = [x for x in items if x.get("measurable") and x.get("homeAxeOk")]
    n = sum(1 for x in m if x["targetSize"] or (x["keyboardMeasured"] and x["focusHidden"]) or x["pasteBlocked"])
    return {"count": n, "of": len(m), "share": pct(n, len(m))}


groups = collections.OrderedDict()
for x in org:
    groups.setdefault(x["group"], []).append(x)

roles = collections.defaultdict(list)
for x in org:
    for role, rules in (x.get("byRole") or {}).items():
        roles[role].append(rules)
by_role = {role: {"pages": len(v), "anyFailure": pct(sum(1 for r in v if r), len(v)), "targetSize": pct(sum(1 for r in v if "target-size" in r), len(v))} for role, v in roles.items()}

any_scan = next(iter(scan.values()), {})
out = {
    "_note": "Generated by scripts/research/site-scan/aggregate.py. Do not edit by hand.",
    **meta,
    "scanner": any_scan.get("scanner"),
    "axeVersion": any_scan.get("axeVersion"),
    "axeTags": any_scan.get("axeTags"),
    "chromeVersion": any_scan.get("chromeVersion"),
    "scanStarted": min((r.get("startedAt") for r in scan.values() if r.get("startedAt")), default=None),
    "scanFinished": max((r.get("finishedAt") for r in scan.values() if r.get("finishedAt")), default=None),
    "overall": summary(org),
    "byGroup": {g: summary(v) for g, v in groups.items()},
    "byRole": by_role,
    # Fails at least one of the three WCAG 2.2 criteria tested (2.5.8, 2.4.11, 3.3.8)
    "anyNewCriterion": any_new(org),
    "anyNewByGroup": {g: any_new(v) for g, v in groups.items()},
    "tested": [{"name": x["name"], "group": x["group"], "measurable": bool(x.get("measurable") and x.get("homeAxeOk"))} for x in org],
}
Path(a.out).write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
Path(a.out.replace(".json", ".private.json") if "research-data" in a.out else Path(a.scan).with_name("organisations.json")).write_text(json.dumps(org, indent=1, ensure_ascii=False))
print(json.dumps({k: out[k] for k in ("overall", "byRole")}, indent=1, ensure_ascii=False)[:5000])
