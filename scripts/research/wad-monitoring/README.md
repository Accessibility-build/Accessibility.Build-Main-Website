# Web Accessibility Directive monitoring reports, 2022 to 2024

Data behind `/research/wad-monitoring-2022-2024`.

- `source.json` is the field-by-field extraction of every national monitoring report for the second
  reporting period (2022 to 2024): sample sizes by method, standard, headline results quoted in the
  original language with an English translation and a page or section locator, accessibility
  statement findings, enforcement, most common failures and caveats. Reports were found through the
  Commission's list at
  https://digital-strategy.ec.europa.eu/en/news/web-accessibility-directive-monitoring-reports-2022-2024,
  plus Spain's and Romania's national sites.
- `build.py` adds derived totals and the editorial classification (kind of headline measure, the
  one-line lead, statement findings) and writes `lib/data/wad-monitoring-2022-2024.json`.

Run `python3 -I scripts/research/wad-monitoring/build.py` after editing either file. Never edit the
generated JSON by hand. Totals marked as sums are our arithmetic, not figures stated in a report.
