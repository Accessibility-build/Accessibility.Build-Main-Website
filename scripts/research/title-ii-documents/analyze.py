"""Step 5: machine checks on every sampled PDF.

Usage: python3 -I analyze.py <work-dir>
Reads sample.json and pdfs/, writes results.json (one row per file).

Tools (all local binaries, run on files from Common Crawl, nothing executed from
the files themselves): pdfinfo and pdftotext (Poppler), qpdf for the document
catalog, veraPDF 1.30 with the PDF/UA-1 profile. These are machine checks of
structure. Passing them does not make a document accessible: reading order, alt
text quality and table structure still need a person.
"""
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

work = Path(sys.argv[1])
sample = json.loads((work / "sample.json").read_text())

FILENAME_TITLE = re.compile(r"\.(docx?|pdf|pptx?|xlsx?|rtf|indd|txt)\s*$|^microsoft (word|powerpoint|excel) - |^untitled", re.I)


def run(cmd, timeout=90):
    try:
        p = subprocess.run(cmd, capture_output=True, timeout=timeout)
        return p.returncode, p.stdout.decode("utf-8", "replace")
    except subprocess.TimeoutExpired:
        return -1, ""


def pdfinfo(path):
    _, out = run(["pdfinfo", "-isodates", str(path)])
    info = {}
    for line in out.splitlines():
        k, _, v = line.partition(":")
        info[k.strip()] = v.strip()
    return info


XMP_TITLE_BLOCK = re.compile(r"<dc:title>(.*?)</dc:title>", re.S)
XMP_LI = re.compile(r"<rdf:li\b[^>]*?(?<!/)>(.*?)</rdf:li>", re.S)


def xmp_title(path):
    """dc:title from the XMP packet, which PDF/UA prefers over the Info dictionary.

    Only the dc:title block is read, and a self-closing <rdf:li/> counts as empty;
    an earlier version ran past an empty title into dc:creator.
    """
    _, out = run(["pdfinfo", "-meta", str(path)])
    block = XMP_TITLE_BLOCK.search(out)
    if not block:
        return ""
    li = XMP_LI.search(block.group(1))
    return re.sub(r"\s+", " ", li.group(1)).strip() if li else ""


def catalog(path):
    code, out = run(["qpdf", "--json=2", "--json-key=qpdf", str(path)], timeout=120)
    if code not in (0, 3) or not out:
        return None
    try:
        objs = json.loads(out)["qpdf"][1]
    except (ValueError, KeyError, IndexError):
        return None

    def deref(v):
        for _ in range(5):
            if isinstance(v, str) and v.endswith(" R"):
                v = objs.get(f"obj:{v}", {}).get("value")
            else:
                break
        return v

    root = deref(objs.get("trailer", {}).get("value", {}).get("/Root"))
    if not isinstance(root, dict):
        return None
    mark = deref(root.get("/MarkInfo")) or {}
    acro = deref(root.get("/AcroForm")) or {}
    fields = deref(acro.get("/Fields")) if isinstance(acro, dict) else None
    prefs = deref(root.get("/ViewerPreferences")) or {}
    lang = deref(root.get("/Lang"))
    lang = lang[2:] if isinstance(lang, str) and lang[:2] in ("u:", "b:") else lang
    return {
        "marked": bool(isinstance(mark, dict) and mark.get("/Marked") is True),
        "structTree": "/StructTreeRoot" in root,
        "lang": (lang or "").strip() if isinstance(lang, str) else "",
        "formFields": len(fields) if isinstance(fields, list) else 0,
        "xfa": isinstance(acro, dict) and "/XFA" in acro,
        "displayDocTitle": isinstance(prefs, dict) and prefs.get("/DisplayDocTitle") is True,
    }


def text_chars(path, pages):
    _, out = run(["pdftotext", "-q", "-l", "3", str(path), "-"])
    return len(re.sub(r"\s", "", out))


def check(job):
    n, f = job
    path = work / "pdfs" / n / f"{f['k']:02d}.pdf"
    row = {"entity": n, "k": f["k"], "url": f["url"], "crawl": f["crawl"], "bytes": f.get("bytes")}
    info = pdfinfo(path)
    if not info.get("Pages"):
        row["readable"] = False
        enc_code, _ = run(["qpdf", "--requires-password", str(path)])
        row["passwordRequired"] = enc_code == 0
        return row
    cat = catalog(path) or {}
    title = info.get("Title", "").strip() or xmp_title(path)
    pages = int(info.get("Pages", "0") or 0)
    row.update(
        readable=True,
        pages=pages,
        pdfVersion=info.get("PDF version"),
        producer=info.get("Producer", ""),
        creator=info.get("Creator", ""),
        created=info.get("CreationDate", ""),
        tagged=bool(cat.get("marked") and cat.get("structTree")),
        markedFlag=cat.get("marked", False),
        structTree=cat.get("structTree", False),
        lang=cat.get("lang", ""),
        title=title[:200],
        titleOk=bool(title.strip()) and not FILENAME_TITLE.search(title.strip()),
        displayDocTitle=cat.get("displayDocTitle", False),
        formFields=cat.get("formFields", 0),
        xfa=cat.get("xfa", False),
        textChars=text_chars(path, pages),
        encrypted=info.get("Encrypted", "no").startswith("yes"),
    )
    return row


jobs = [(n, f) for n, v in sample.items() for f in v["files"] if f["ok"]]
with ThreadPoolExecutor(max_workers=8) as pool:
    rows = list(pool.map(check, jobs))

# veraPDF, PDF/UA-1 profile, in batches.
by_path = {str(work / "pdfs" / r["entity"] / f"{r['k']:02d}.pdf"): r for r in rows if r.get("readable")}
paths = list(by_path)


def vera(batch):
    _, out = run(["verapdf", "-f", "ua1", "--format", "json", "--maxfailuresdisplayed", "1", *batch], timeout=1800)
    try:
        return json.loads(out[out.find("{") :])["report"]["jobs"]
    except (ValueError, KeyError):
        return []


rule_text: dict[str, dict] = {}
batches = [paths[i : i + 40] for i in range(0, len(paths), 40)]
with ThreadPoolExecutor(max_workers=4) as pool:
    for jobs_out in pool.map(vera, batches):
        for j in jobs_out:
            name = j.get("itemDetails", {}).get("name")
            r = by_path.get(name)
            vr = j.get("validationResult")
            vr = vr[0] if isinstance(vr, list) and vr else vr
            if not r or not isinstance(vr, dict) or "details" not in vr:
                continue
            summaries = [s for s in vr["details"]["ruleSummaries"] if s.get("ruleStatus") == "FAILED"]
            failed = [f"{s['clause']}-{s['testNumber']}" for s in summaries]
            for s in summaries:
                rule_text.setdefault(f"{s['clause']}-{s['testNumber']}", {"clause": s["clause"], "test": s["testNumber"], "description": s.get("description", ""), "tags": s.get("tags", [])})
            r["uaCompliant"] = bool(vr.get("compliant"))
            r["uaFailedRules"] = failed
            r["uaOnlyMissingId"] = set(failed) <= {"5-1"} and not r["uaCompliant"]

(work / "results.json").write_text(json.dumps(rows, indent=1))
(work / "vera-rules.json").write_text(json.dumps(rule_text, indent=1))
print("rows", len(rows), "readable", sum(1 for r in rows if r.get("readable")), "vera", sum(1 for r in rows if "uaCompliant" in r))
