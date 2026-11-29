// Portable Text helpers (runner injects _key on non-markDef nodes)
const span = (text, marks) => (marks ? { _type: 'span', text, marks } : { _type: 'span', text })
const block = (style, children) => ({ _type: 'block', style, children })
const p = (...children) => block('normal', children)
const h2 = (t) => block('h2', [span(t)])
const bullet = (children) => ({ _type: 'block', listItem: 'bullet', style: 'normal', children })
const plainBullet = (t) => bullet([span(t)])
const term = (label, rest) => bullet([span(label, ['strong']), span(rest)])
const linkBullet = (href, key, before, linkText, after) =>
  ({ _type: 'block', listItem: 'bullet', style: 'normal', markDefs: [{ _key: key, _type: 'link', href }],
    children: [span(before), span(linkText, [key]), span(after)] })
const sourceLink = (href, key, text) =>
  ({ _type: 'block', listItem: 'bullet', style: 'normal', markDefs: [{ _key: key, _type: 'link', href }],
    children: [span(text, [key])] })

export default {
  slug: 'eu-public-sector-accessibility-reports-cannot-be-compared',
  authorId: 'author-accessibility-build-team',
  title: 'Nobody Can Tell You How Accessible Europe’s Public Websites Are. Here Is Why.',
  excerpt:
    'We read every national monitoring report under the EU Web Accessibility Directive for 2022 to 2024. Twenty-eight countries reported. Their headline numbers cannot be added up or compared, and that is a problem worth fixing.',
  publishedAt: '2026-11-29T12:00:00Z',
  categoryTitles: ['Legal & Compliance', 'Opinion'],
  seo: {
    metaTitle: 'EU Public Sector Accessibility: Why Reports Cannot Be Compared',
    metaDescription:
      'Every 2022 to 2024 Web Accessibility Directive report, read in full: 28 countries, six incompatible kinds of headline, and eight with no fully conformant site.',
    keywords: [
      'Web Accessibility Directive monitoring',
      'EU public sector accessibility',
      'WAD monitoring reports',
      'EN 301 549 public sector',
      'accessibility statement EU',
      'Directive 2016/2102',
    ],
  },
  body: [
    p(
      span(
        'Since 2016, the Web Accessibility Directive has required every EU country to make its public-sector websites and apps accessible, to check a sample of them, and to report the results to the European Commission every three years. The second round of reports, covering 2022 to 2024, is now public. We read all of them, in their original languages: 25 member states on the Commission’s list, Spain and Romania from their national sites, and Norway. That is all 27 EU countries plus one.'
      )
    ),
    p(
      span(
        'The obvious question is how accessible Europe’s public websites are. After reading 28 reports, our honest answer is that nobody can say, and the reports themselves are the reason.'
      )
    ),

    h2('Six ways of saying the same thing'),
    p(
      span(
        'The implementing rules tell countries what to monitor and what to report, but not how to score it. So each country invented its own headline. We found six kinds:'
      )
    ),
    term('Status bands:', ' the share of sites that are fully, partially or not compliant, with each country drawing the lines differently. Denmark says 38% of sites in its simplified checks are fully compliant.'),
    term('Average scores:', ' Malta reports an average accessibility score of 72% for simplified checks, a figure that also counts the accessibility statement.'),
    term('Average failure rates:', ' Portugal reports the average share of requirements failed, 43%, unchanged from the first round.'),
    term('Self-declared figures:', ' France and Norway lead with numbers the public bodies reported about themselves.'),
    term('Counts only:', ' ten countries report numbers of issues found, with no rate at all.'),
    term('No results:', ' Spain’s report gives sample sizes and links elsewhere for the results.'),
    p(
      span(
        'Danish 38% fully compliant, Maltese 72% average and Portuguese 43% failure rate are not three points on one scale. They are three different measurements. Any league table built from them would be fiction.'
      )
    ),

    h2('What the reports do agree on'),
    p(span('Read side by side, the reports still tell one consistent story.')),
    term('Full conformance is rare:', ' Austria, Belgium, Bulgaria, Denmark, Finland, Germany, Latvia and Poland all say no website in their in-depth samples fully conformed. Hungary found 4 in 73 in-depth checks.'),
    term('The same failures everywhere:', ' of the 25 reports that list their most common failures, 17 include 4.1.2 Name, Role, Value, 16 include 1.3.1 Info and Relationships, and 15 include 1.4.3 Contrast (Minimum).'),
    term('Statements are missing or wrong:', ' in Greece, 90.69% of sites had no compliant accessibility statement in 2024. In Slovakia, 156 of 237 statements followed the required format, but only 2 matched what testing actually found.'),

    h2('Why this matters beyond Brussels'),
    p(
      span(
        'The European Accessibility Act now applies the same standard, EN 301 549, to shops, banks, transport and e-books, enforced by national market surveillance authorities. If public bodies, after years of monitoring and with a legal duty to report, still cannot describe their own accessibility in comparable terms, private companies should not expect consistent enforcement across borders either. A shop selling into five countries may meet five different interpretations of what "compliant" means.'
      )
    ),
    p(
      span(
        'There is a simple fix, and it does not need new law. A common scoring method, even a basic one such as the share of sites passing each EN 301 549 requirement in in-depth checks, would let countries compare themselves, let the Commission see progress, and let organisations see where effort pays off. The Commission’s last review of the Directive, in December 2022, drew on the first round of reports. We found no summary of the second round yet. It is a good moment to agree on one.'
      )
    ),

    h2('What to take from this if you run a public website'),
    plainBullet('Fix the three criteria every country finds: accessible names on controls, real structure in the markup, and contrast. They account for a large share of failures everywhere.'),
    plainBullet('Make your accessibility statement accurate, not just present. Several monitors now compare the statement with what testing finds.'),
    plainBullet('Do not read your country’s headline figure as a grade. Read the list of failures; that is the part that transfers.'),

    linkBullet('/research/wad-monitoring-2022-2024', 'l1', 'See every country’s figures, method and report link in our ', 'compilation of WAD monitoring reports', '.'),
    linkBullet('/research/european-accessibility-act', 'l2', 'Follow the private-sector rules in the ', 'European Accessibility Act tracker', '.'),
    linkBullet('/wcag/4-1-2', 'l3', 'Read the plain-language explanation of ', '4.1.2 Name, Role, Value', '.'),
    linkBullet('/checklists/en-301-549', 'l4', 'Check every requirement with the ', 'EN 301 549 checklist', '.'),

    h2('Sources'),
    sourceLink('https://digital-strategy.ec.europa.eu/en/news/web-accessibility-directive-monitoring-reports-2022-2024', 's1', 'European Commission: Web Accessibility Directive monitoring reports 2022 to 2024'),
    sourceLink('https://eur-lex.europa.eu/eli/dir/2016/2102/oj', 's2', 'EUR-Lex: Directive (EU) 2016/2102'),
    sourceLink('https://eur-lex.europa.eu/eli/dec_impl/2018/1524/oj', 's3', 'EUR-Lex: Implementing Decision (EU) 2018/1524, monitoring methodology'),
    sourceLink('https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=SWD:2022:410:FIN', 's4', 'EUR-Lex: Commission review of the Directive, SWD(2022) 410'),
    sourceLink('https://accessibility.build/research/wad-monitoring-2022-2024', 's5', 'Accessibility.build: What Europe’s public-sector accessibility reports really say (November 2026)'),
  ],
}
