"""Extract text from downloaded complaints and flag which ones are website or app claims.

Usage:
  python3 -I scripts/research/ada-complaints/extract.py research-data/ada-complaints

Needs pdftotext (poppler). Writes text/<key>.txt and documents.jsonl with page count, characters,
whether the text layer is usable, and the signals used to decide if the complaint is about a
website or app. Anything borderline is listed in eligibility-review.csv for a human read.
"""

import csv
import json
import re
import subprocess
import sys
from pathlib import Path

HEADER = re.compile(r"^\s*Case\s+\d+:\d{2}-cv-\d+.*?(Document|Doc\.?|Filed).*$", re.I | re.M)
PAGE_NO = re.compile(r"^\s*-?\s*\d{1,3}\s*-?\s*$", re.M)

WEB = re.compile(r"\b(web ?site|webpage|web page|online store|mobile app(lication)?|\bapp\b|internet)\b", re.I)
AT = re.compile(r"\b(screen[- ]?read(er|ing)|JAWS|NVDA|VoiceOver|TalkBack|Narrator|WCAG|Web Content Accessibility Guidelines|closed caption|captions?)\b", re.I)
PREMISES = re.compile(r"\b(parking|restroom|ramp|curb cut|door (pressure|hardware)|entrance|grab bars?|lavatory|counter height|accessible route)\b", re.I)


def pdf_pages(path: Path) -> int:
    info = subprocess.run(["pdfinfo", str(path)], capture_output=True, text=True).stdout
    m = re.search(r"^Pages:\s+(\d+)", info, re.M)
    return int(m.group(1)) if m else 0


def clean(text: str) -> str:
    text = HEADER.sub("", text)
    text = PAGE_NO.sub("", text)
    text = text.replace("\f", "\n")
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def main(out_dir: str) -> None:
    out = Path(out_dir)
    text_dir = out / "text"
    text_dir.mkdir(exist_ok=True)
    docs, review = [], []
    for pdf in sorted((out / "pdf").glob("*.pdf")):
        k = pdf.stem
        pages = pdf_pages(pdf)
        raw = subprocess.run(["pdftotext", "-enc", "UTF-8", str(pdf), "-"], capture_output=True, text=True).stdout
        text = clean(raw)
        usable = pages > 0 and len(text) / max(pages, 1) >= 500 / 3
        (text_dir / f"{k}.txt").write_text(text)
        web_hits = len(WEB.findall(text))
        at_hits = len(AT.findall(text))
        prem_hits = len(PREMISES.findall(text))
        if not usable:
            verdict = "needs_ocr"
        elif web_hits >= 5 and at_hits >= 2 and web_hits > prem_hits:
            verdict = "web"
        elif web_hits <= 2 and at_hits == 0:
            verdict = "not_web"
        else:
            verdict = "review"
        rec = {"key": k, "pages": pages, "chars": len(text), "usable": usable,
               "web_hits": web_hits, "at_hits": at_hits, "premises_hits": prem_hits, "verdict": verdict}
        docs.append(rec)
        if verdict == "review":
            review.append(rec)
    with open(out / "documents.jsonl", "w") as fh:
        for d in docs:
            fh.write(json.dumps(d) + "\n")
    with open(out / "eligibility-review.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(docs[0].keys()) + ["decision", "reason"] if docs else ["key"])
        w.writeheader()
        for d in review:
            w.writerow({**d, "decision": "", "reason": ""})
    counts = {}
    for d in docs:
        counts[d["verdict"]] = counts.get(d["verdict"], 0) + 1
    print(json.dumps({"documents": len(docs), **counts}))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "research-data/ada-complaints")
