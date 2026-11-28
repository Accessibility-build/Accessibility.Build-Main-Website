# Government PDF accessibility study (2026)

Scripts behind `/research/government-pdf-accessibility-2026`. They need Python 3.12+
with `requests`, Node 20+ (for the pdf.js cross-check, using the repo's `pdfjs-dist`),
and the command-line tools Poppler (`pdfinfo`, `pdftotext`), `qpdf` and veraPDF.

Pass one empty work directory to every step. Downloaded PDFs stay in it and are
never committed.

| Step | Script | Output in the work directory |
|---|---|---|
| 0 | (by hand) `states.json` and `localgov.json`: the 50 state portals, and the 100 largest cities and counties from the Census Bureau's `sub-est2024.csv` and `co-est2024-alldata.csv` (April 2020 base), with official websites from Wikidata | input lists |
| 1 | `verify_sites.py` | `sites-checked.json`: where each homepage lands (one polite request per site) |
| 2 | `build_entities.py` | `entities.json`: domains per government, with the corrections listed in the script. The list used for the published study is committed here as `entities.json`, so you can start at step 3 by copying it into your work directory |
| 3 | `cc_index.py` | `index/*.json`: every PDF Common Crawl captured on those domains, August to November 2026 |
| 4 | `fetch_pdfs.py` | `pdfs/`, `sample.json`: up to 20 random complete PDFs per government, read from Common Crawl |
| 5 | `analyze.py` | `results.json`, `vera-rules.json`: machine checks and veraPDF PDF/UA-1 |
| 6 | `node crosscheck.mjs <work> 150` | `crosscheck.json`: a second reading with pdf.js |
| 7 | `aggregate.py <work> lib/data/government-pdf-accessibility-2026.json` | the published dataset |

Steps 3 and 4 read only from `data.commoncrawl.org`; no government server is
contacted. Keep them slow: heavier access patterns get a client temporarily
rate-limited by Common Crawl's CDN.
