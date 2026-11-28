"""Step 2: turn the checked candidate list into the study's entities and their domains.

Usage: python3 -I build_entities.py <work-dir>
Reads sites-checked.json, writes entities.json.

Each entity gets the registrable domain its listed website uses, plus the domain
its homepage redirects to when that is a migration to a new official domain (a
government's older PDFs often stay on the old domain). Redirects to a bot-check
service or to another government are ignored. Entities whose domains overlap an
entity already taken (an independent city that appears in both the city and the
county list, for example) are skipped, so no government is counted twice.
"""
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).parent))
from common import registrable  # noqa: E402

work = Path(sys.argv[1])
checked = json.loads((work / "sites-checked.json").read_text())

IGNORE_REDIRECT = {"perfdrive.com", "in.gov"}  # Radware CAPTCHA host; Fort Wayne bounced to the state portal
STATE_DOMAIN_OVERRIDE = {"Hawaii": ["hawaii.gov"], "Connecticut": ["ct.gov"], "Florida": ["myflorida.com", "myflorida.gov"]}
PER_TYPE = {"state": 50, "city": 100, "county": 100}
# Wikidata's "official website" for these points at a tourism bureau or chamber of
# commerce. Replaced with the government's own domain, confirmed from the pages
# Common Crawl captured on it (departments, council agendas, ordinances).
DOMAIN_OVERRIDE = {
    ("Chicago city", "Illinois"): ["chicago.gov"],
    ("Atlanta city", "Georgia"): ["atlantaga.gov"],
    ("Bakersfield city", "California"): ["bakersfieldcity.us"],
    ("Cincinnati city", "Ohio"): ["cincinnati-oh.gov"],
    ("St. Louis city", "Missouri"): ["stlouis-mo.gov"],
    ("Irving city", "Texas"): ["cityofirving.org"],
    ("Laredo city", "Texas"): ["cityoflaredo.com"],
}

entities, taken = [], set()
counts = {"state": 0, "city": 0, "county": 0}
for c in checked:
    t = c["type"]
    if counts[t] >= PER_TYPE[t]:
        continue
    if (c["name"], c["state"]) in DOMAIN_OVERRIDE:
        domains = DOMAIN_OVERRIDE[(c["name"], c["state"])]
    elif t == "state" and c["name"] in STATE_DOMAIN_OVERRIDE:
        domains = STATE_DOMAIN_OVERRIDE[c["name"]]
    else:
        domains = [registrable(urlparse(c["url"]).netloc)]
        final = c.get("domain")
        if final and final not in domains and final not in IGNORE_REDIRECT:
            domains.append(final)
    if taken.intersection(domains):
        continue
    taken.update(domains)
    counts[t] += 1
    entities.append(
        {
            "type": t,
            "name": c["name"],
            "state": c["state"],
            "pop2020": c.get("pop2020"),
            "geoid": c.get("geoid"),
            "homepage": c["url"],
            "domains": domains,
            "homepageCheck": c["status"],
        }
    )

(work / "entities.json").write_text(json.dumps(entities, indent=1))
print(counts, "total", len(entities))
