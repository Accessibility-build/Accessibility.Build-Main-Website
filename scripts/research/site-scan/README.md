# Site scan (SEBI and EU retail studies)

Scripts behind `/research/sebi-digital-accessibility-2026` and `/research/wcag-2-2-eu-retail-2026`.
They need Node 22 with the repo's `node_modules` (puppeteer, axe-core) and Google Chrome.

Per-organisation results stay in `research-data/<study>/`, which is gitignored. Only aggregates
and the list of organisations tested are published in `lib/data/`.

| Step | Command | Output |
|---|---|---|
| 1 | Build `in.json`: `[{ id, name, <group field>, pages: [{ role, url }] }]`, home page first | input |
| 2 | `node scan.mjs --in=in.json --out=scan.jsonl --concurrency=4` | one JSON line per organisation, resumable |
| 3 | `node scan.mjs --in=retry-in.json --out=retry.jsonl` | re-run organisations that failed for scanner or network reasons |
| 4 | `node scan.mjs --in=confirm-in.json --out=confirm.jsonl` | second run on every site flagged for hidden focus |
| 5 | `python3 -I aggregate.py --scan scan.jsonl --retry retry.jsonl --confirm confirm.jsonl --in in.json --group <field> --meta meta.json --out lib/data/<dataset>.json` | published dataset |

`--shots=<dir>` on `scan.mjs` saves a screenshot at the first fully covered focus stop on each page,
for checking findings by eye.

What `scan.mjs` does on each page: render and bot-wall gate, axe-core with the WCAG 2.0 to 2.2 A and AA
tags, a keyboard pass (up to 60 Tab presses; a stop counts as hidden when a 3 by 3 grid of points
inside it all hit other sticky or fixed content), the same pass with consent banners hidden by CSS,
a paste check on credential fields (a synthetic paste event; nothing is typed or submitted),
CAPTCHA and overlay detection. It honours robots.txt, uses a plain desktop Chrome user agent, never
solves challenges and spaces requests per domain and per network.
