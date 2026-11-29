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
  slug: 'government-pdfs-fail-before-anyone-reads-them',
  authorId: 'author-accessibility-build-team',
  title: 'Half of Government PDFs Fail Before Anyone Reads Them. The Export Button Is Why.',
  excerpt:
    'We checked 3,348 PDFs from US state, city and county websites. The biggest predictor of whether a document was accessible was not the department or the year it was made. It was the button someone pressed to save it.',
  publishedAt: '2026-11-29T09:00:00Z',
  categoryTitles: ['Legal & Compliance', 'Development'],
  seo: {
    metaTitle: 'Why Government PDFs Fail Accessibility, and the Export Fix',
    metaDescription:
      'Of 3,348 US government PDFs, half were untagged and 19.1% passed four basic checks. Word exports were 89% tagged; Print to PDF was 5%. How to fix the source.',
    keywords: [
      'government PDF accessibility',
      'ADA Title II PDF',
      'tagged PDF',
      'Print to PDF accessibility',
      'accessible Word export',
      'PDF document title',
      'Title II documents',
    ],
  },
  body: [
    p(
      span(
        'State and local governments in the US with 50,000 people or more have until 26 April 2027 to make their web content meet WCAG 2.1 Level AA under the Justice Department’s Title II rule, and documents count as web content. So we went and looked at the documents. Our new study checked 3,348 PDFs taken from the websites of 169 state, city and county governments, and the headline is blunt: 50.5% are not tagged at all, and only 19.1% pass four basic machine checks that any accessible PDF should pass.'
      )
    ),
    p(
      span(
        'The number that matters more for anyone who has to fix this is a different one. When we grouped the files by the software that made them, the gap between the best and the worst was enormous, and it had nothing to do with effort. It came down to how the PDF was saved.'
      )
    ),

    h2('Same department, different button, opposite result'),
    p(
      span(
        'Every PDF records the application that created it. That let us compare documents by their origin:'
      )
    ),
    term('Microsoft Word exports:', ' 89% tagged.'),
    term('Microsoft PowerPoint exports:', ' 95% tagged, and 75% pass all four basic checks, the best of any group.'),
    term('Scanned or OCR documents:', ' 8% tagged.'),
    term('Microsoft Print to PDF:', ' 5% tagged.'),
    term('Report generators:', ' 1% tagged.'),
    p(
      span(
        'A Word document saved with "Save as PDF" keeps its headings, lists and tables as tags that a screen reader can navigate. The same document sent through "Print to PDF" becomes a flat picture of text with no structure. Nobody in the office sees the difference, because both files look identical on screen. That is why this problem survives every visual review.'
      )
    ),

    h2('The missing title is the quiet failure'),
    p(
      span(
        'Tagging is not the whole story. Word exports were 89% tagged, but only about a third of them passed all four checks. The usual culprit is the document title. Only 33.5% of all the PDFs we checked had a meaningful title; the rest were blank, "Untitled" or a file name such as Agenda_final_v3.docx. Word takes the PDF title from the document properties, a box almost nobody fills in.'
      )
    ),
    p(
      span(
        'A screen reader announces that title when the file opens and uses it in the list of open windows. When it reads "Microsoft Word, Document1", the user has to start reading the body to find out what they opened. WCAG 2.4.2 Page Titled covers this, and it is a thirty-second fix per template.'
      )
    ),

    h2('New documents are better, but not ready'),
    p(
      span(
        'It is tempting to assume the problem is old files. Documents created in 2025 or 2026 are tagged 58% of the time, against 26% for files made before 2015, so things are improving. But only 23% of the newest files pass all four basic checks. The exception in the rule for preexisting documents does not help here: anything posted after the compliance date has to conform, and so does any form people use to apply for a service, whenever it was posted. Fillable forms in our sample were 69% tagged, but only 29% passed all four checks.'
      )
    ),

    h2('What to change this week'),
    p(span('Remediating a backlog of thousands of PDFs is slow and expensive. Changing how new ones are made is cheap and stops the backlog growing.')),
    plainBullet('Ban Print to PDF for anything that goes on the website. Use Save as PDF or Export, with the option for document structure tags switched on.'),
    plainBullet('Fill in the title in document properties in every template, and set the document language.'),
    plainBullet('Replace scanned forms with real fillable forms or, better, HTML forms. A scan of a form is an image; nobody using a screen reader can fill it in.'),
    plainBullet('Check report generators and finance or permitting systems that produce PDFs automatically. They were the worst group in the study, and one setting can fix thousands of files.'),
    plainBullet('Spot-check every new file before it goes up. Passing basic checks is a floor, not proof, but failing them is proof of a problem.'),
    p(
      span(
        'None of this replaces a proper review of reading order, alternative text and table headers. But a government that only changed its export habits would move most of its new documents from failing to passing the basics, before anyone opened a remediation tool.'
      )
    ),

    linkBullet('/research/government-pdf-accessibility-2026', 'l1', 'Read the full method and every government’s result in the ', 'government PDF accessibility study', '.'),
    linkBullet('/tools/pdf-accessibility-checker', 'l2', 'Check your own files for tags, title and language with the ', 'PDF accessibility checker', '.'),
    linkBullet('/guides/accessible-word-documents', 'l3', 'Set up Word templates that export cleanly with the ', 'accessible Word documents guide', '.'),
    linkBullet('/compliance/title-ii', 'l4', 'See what the April 2027 deadline covers in our ', 'Title II guide for state and local governments', '.'),

    h2('Sources'),
    sourceLink('https://accessibility.build/research/government-pdf-accessibility-2026', 's1', 'Accessibility.build: How accessible are US government PDFs? (November 2026)'),
    sourceLink('https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H', 's2', 'eCFR: 28 CFR part 35, subpart H, web and mobile accessibility'),
    sourceLink('https://www.w3.org/TR/WCAG21/', 's3', 'W3C: Web Content Accessibility Guidelines (WCAG) 2.1'),
    sourceLink('https://www.w3.org/WAI/WCAG21/Techniques/pdf/PDF18', 's4', 'W3C: PDF18, specifying the document title using the Title entry'),
  ],
}
