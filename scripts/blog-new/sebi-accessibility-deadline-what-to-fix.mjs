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
  slug: 'sebi-accessibility-deadline-what-to-fix',
  authorId: 'author-accessibility-build-team',
  title: 'SEBI’s 31 January Accessibility Deadline: What Brokers and Fund Houses Still Need to Fix',
  excerpt:
    'Two months before SEBI’s audit and remediation deadline, we tested the public pages of 106 regulated firms. Most of what fails is quick to fix. Here is where to start, and what an IAAP audit will look for.',
  publishedAt: '2026-11-29T10:00:00Z',
  categoryTitles: ['Legal & Compliance', 'Industry News'],
  seo: {
    metaTitle: 'SEBI Digital Accessibility Deadline 2027: What to Fix First',
    metaDescription:
      'SEBI-regulated entities must finish accessibility audits and fixes by 31 January 2027. We tested 106 firms: 84% of home pages fail WCAG 2.1 checks. Where to start.',
    keywords: [
      'SEBI digital accessibility',
      'SEBI accessibility circular',
      'SEBI accessibility deadline January 2027',
      'RPwD Act website compliance',
      'IAAP accessibility audit India',
      'mutual fund website accessibility',
      'broker website accessibility',
    ],
  },
  body: [
    p(
      span(
        'In July 2025 SEBI told every regulated entity, from stock brokers and mutual funds to registrars, exchanges and depositories, that its websites, apps, documents and digital KYC must be accessible under the Rights of Persons with Disabilities Act, 2016. The circular names WCAG 2.1 or later, India’s GIGW guidelines and IS 17802, and requires an audit by IAAP-certified professionals that includes testing by persons with disabilities. After three extensions, the current deadline to appoint the auditor, finish the audit and fix what it finds is 31 January 2027.'
      )
    ),
    p(
      span(
        'We wanted to know how close the industry is, so we tested the public pages of 106 regulated firms in November 2026: every AMC in AMFI’s member list, the 30 largest brokers by active clients, the market infrastructure institutions and four large registrars. We measured 98 of them. 84% of their home pages still fail at least one automated WCAG 2.1 check.'
      )
    ),

    h2('The failures are mostly the easy kind'),
    p(
      span(
        'That figure sounds alarming, and it should, but the detail is more encouraging. The median home page fails just two different automated rules. The most common problems are the ones any audit finds in its first hour:'
      )
    ),
    term('Low contrast text:', ' 56% of home pages. Grey disclaimers and light text on brand colours are the usual source, and regulated sites carry a lot of small print.'),
    term('Links with no accessible name:', ' 28%. Icon links to social media, app stores and search, with nothing for a screen reader to announce.'),
    term('Hidden content that still takes keyboard focus:', ' 19%. Closed menus and off-screen carousels that a keyboard user tabs into without seeing.'),
    term('Images with no text alternative:', ' 15%.'),
    p(
      span(
        'These are fixes a developer can make in days, not months. If your site still shows them in December, the audit has probably not reached the code yet.'
      )
    ),

    h2('Three things automated tools will not tell you'),
    p(span('We added three checks of our own, each tied to something a SEBI auditor will test by hand.')),
    term('Keyboard focus hidden behind sticky bars:', ' on 15% of sites, a focused link or button was completely covered by a sticky header, footer or chat button, in two separate runs. A keyboard user loses track of where they are. On 10 sites, focus wandered behind an open pop-up instead of staying in it.'),
    term('Login pages that block pasting:', ' 5 of the 29 login pages we could test stop you pasting into the password or user ID field. That breaks password managers, which many disabled people rely on. WCAG 2.2 makes it a Level AA failure, and SEBI asks for WCAG 2.1 "or later".'),
    term('Nowhere to report a barrier:', ' SEBI requires an accessibility-specific grievance channel, and investors can now raise accessibility complaints on SCORES. Yet only 9 of 98 home pages link to anything about accessibility. If a disabled investor cannot find your channel, the complaint goes to SEBI instead.'),

    h2('Login and account opening pages are where it counts'),
    p(
      span(
        'Home pages get the attention, but the circular was prompted by the Supreme Court’s April 2025 ruling that digital KYC must be accessible. In our scan, 73% of login pages and 70% of account opening or KYC pages had at least one automated failure. These pages are also where CAPTCHAs, OTP timers and document uploads live, none of which an automated scan can judge. They need the manual testing with disabled users that SEBI’s audit requirement calls for.'
      )
    ),

    h2('A practical order of work for the next eight weeks'),
    plainBullet('Appoint the IAAP-certified auditor now if you have not; it is part of the 31 January requirement, not a step after it.'),
    plainBullet('Fix contrast, link names and image alternatives sitewide through your design system and templates, before the audit, so the auditor spends time on the hard problems.'),
    plainBullet('Put an accessibility page and grievance contact in your footer, and make sure the team behind it knows how to respond.'),
    plainBullet('Test the full journeys a customer depends on: sign up, KYC, login, placing an order, redeeming units. Use a keyboard alone, then a screen reader.'),
    plainBullet('Remove paste blocking and give people more time on OTP screens.'),
    plainBullet('Check your PDFs. Factsheets, statements and circulars are in scope. The SEBI circular that set the January deadline was itself published as an untagged PDF made with Microsoft Print to PDF, which shows how easy this one is to miss.'),

    linkBullet('/research/sebi-digital-accessibility-2026', 'l1', 'See the full results by type of entity in our ', 'SEBI digital accessibility study', '.'),
    linkBullet('/compliance/india', 'l2', 'Understand the wider legal picture in the ', 'India accessibility compliance guide', '.'),
    linkBullet('/tools/url-accessibility-auditor', 'l3', 'Run axe-core plus keyboard and reflow checks on your own pages with the ', 'URL accessibility auditor', '.'),
    linkBullet('/checklists/wcag-2-2', 'l4', 'Work through every criterion with the ', 'WCAG 2.2 checklist', '.'),

    h2('Sources'),
    sourceLink('https://www.sebi.gov.in/legal/circulars/jul-2025/rights-of-persons-with-disabilities-act-2016-and-rules-made-thereunder-mandatory-compliance-by-all-regulated-entities_95745.html', 's1', 'SEBI: Circular of 31 July 2025, mandatory compliance by all Regulated Entities'),
    sourceLink('https://www.sebi.gov.in/legal/circulars/oct-2026/extension-of-timeline-with-respect-to-compliance-of-digital-accessibility-circulars_105523.html', 's2', 'SEBI: Circular of 30 October 2026, extension to 31 January 2027'),
    sourceLink('https://www.sebi.gov.in/legal/circulars/dec-2025/clarification-on-the-digital-accessibility-circulars-of-sebi_98238.html', 's3', 'SEBI: Clarification of 8 December 2025, SCORES complaints'),
    sourceLink('https://accessibility.build/research/sebi-digital-accessibility-2026', 's4', 'Accessibility.build: Are India’s brokers and fund houses ready for SEBI’s deadline? (November 2026)'),
    sourceLink('https://www.w3.org/TR/WCAG21/', 's5', 'W3C: Web Content Accessibility Guidelines (WCAG) 2.1'),
  ],
}
