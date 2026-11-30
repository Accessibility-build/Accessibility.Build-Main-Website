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
  slug: 'alt-text-checker-every-image-decides-if-alt-needed',
  authorId: 'author-accessibility-build-team',
  title: 'Our Alt Text Checker Now Reviews Every Image, and Tells You When Not to Write Alt Text',
  excerpt:
    'Paste a URL and the Alt Text Checker now judges every image on the page in context: what it does, whether it needs alt text at all, and the exact fix, with long descriptions for charts and a fix pack you can hand to a developer.',
  publishedAt: '2026-11-30T09:00:00Z',
  categoryTitles: ['Testing Tools', 'AI & Accessibility'],
  seo: {
    metaTitle: 'Alt Text Checker: Review Every Image on a Page in Context',
    metaDescription:
      'Our Alt Text Checker now reviews every image on a page, decides whether each needs alt text, writes long descriptions for charts and exports a fix pack.',
    keywords: [
      'alt text checker',
      'alt text generator',
      'decorative images alt',
      'check alt text on a page',
      'AI alt text',
      'long description chart',
      'WCAG 1.1.1',
    ],
  },
  body: [
    p(
      span(
        'Most alt text tools answer one question: what is in this picture? That is rarely the hard part. The hard part is deciding what the picture is doing on the page. The same photo can need a full sentence in a news article, two words as the only content of a link, and nothing at all when it sits beside a headline that already says what it shows. Write alt text for an image that does not need it and screen reader users hear the same thing twice. Leave it off an image that matters and they miss the point.'
      )
    ),
    p(
      span(
        'So we rebuilt the AI review in our Alt Text Checker around that decision. You paste a page address, we load the page in a real browser, and every image is judged in its context, not in isolation.'
      )
    ),

    h2('What changed'),
    term('Every image, not a sample:', ' the AI review used to look at up to eight images per page. It now reviews up to 64, in batches of eight that run in parallel. On a busy news home page, 38 images took about 40 seconds.'),
    term('Context for each image:', ' the model sees a screenshot of the image as it renders, its current alt, the link or button it sits in and where that goes, its caption, the nearest heading, nearby text and any existing description linked with aria-describedby.'),
    term('A decision before the description:', ' each image is classed as informative, a link or button, decorative, an image of text, or a chart or diagram. Images already marked alt="" are reviewed too, so an informative image hidden by mistake gets caught.'),
    term('Long descriptions for charts:', ' a chart gets a short alt that states its point, plus a longer description with the actual values to put in the page text, unless the page already gives them.'),
    term('A stronger vision model:', ' the review now runs on Claude Sonnet, which reads text inside logos, banners and charts far more reliably than the smaller model it replaced.'),

    h2('When the right answer is no alt text'),
    p(
      span(
        'The most useful thing the review does is say "leave this empty". Some examples from testing on real pages:'
      )
    ),
    plainBullet('A thin gradient line between two sections of a blog post: decorative, use alt="".'),
    plainBullet('A news photo inside a link whose headline already names the person shown: the alt repeats the headline, so alt="" is better, and the link reads cleanly.'),
    plainBullet('A logo that is the only content of a home page link: never empty. Its alt names the link, so it should say the organisation’s name, not describe the logo.'),
    p(
      span(
        'That last rule is enforced in code, not left to the model: an image that is the only content of a link or button can never be marked decorative, because it would leave the control with no name at all.'
      )
    ),

    h2('A fix pack instead of a report'),
    p(
      span(
        'Findings are only useful if someone can act on them. Every reviewed image now comes with an action (add alt, replace it, make it decorative, add a long description, or leave it), a CSS selector to find it in dev tools, the recommended text and an HTML snippet with the change applied. You can copy each snippet from its card, or download the whole fix pack as CSV for a spreadsheet, Markdown for a ticket or pull request, or JSON for your own scripts.'
      )
    ),
    p(
      span(
        'Check more pages in the same session and the fix pack covers all of them. Images you have already reviewed, such as a logo or icons that repeat on every page, are recognised and reused rather than sent and charged again.'
      )
    ),

    h2('The single-image generator got the same brain'),
    p(
      span(
        'Our Alt Text Generator now uses the same engine. Upload an image or paste its address, add the text around it and say whether it is the only content of a link, and it will tell you whether the image needs alt text before writing any. Language, style and length options still work. For a chart, you get a short alt and a long description listing the values.'
      )
    ),

    h2('What it costs, and what it cannot do'),
    p(
      span(
        'The rule checks, such as missing alt attributes, file names used as alt and image links with no name, are free on every page. The AI review costs 2 credits per batch of eight images, charged only for batches that complete, so a page with 64 images costs at most 16 credits. Without an account you get two free reviews a day of up to eight images.'
      )
    ),
    p(
      span(
        'It is a second opinion, not an audit. The model works from a screenshot and the text around the image, so it can misjudge what an image is for, and it cannot know facts the page does not show, such as who an unnamed person is. Check each suggestion against what the image is meant to do before you change it. And images set as CSS backgrounds are counted but not reviewed, because they have no alt attribute to fix.'
      )
    ),

    linkBullet('/tools/alt-text-checker', 'l1', 'Try it on your own page with the ', 'Alt Text Checker', '.'),
    linkBullet('/tools/alt-text-generator', 'l2', 'Write alt text for one image with the ', 'Alt Text Generator', '.'),
    linkBullet('/guides/how-to-write-alt-text', 'l3', 'Learn the decisions behind good alt text in our ', 'guide to writing alt text', '.'),
    linkBullet('/wcag/1-1-1', 'l4', 'Read the requirement itself: ', 'WCAG 1.1.1 Non-text Content', '.'),

    h2('Sources'),
    sourceLink('https://www.w3.org/WAI/tutorials/images/decision-tree/', 's1', 'W3C WAI: An alt decision tree'),
    sourceLink('https://www.w3.org/WAI/tutorials/images/functional/', 's2', 'W3C WAI: Functional images'),
    sourceLink('https://www.w3.org/WAI/tutorials/images/complex/', 's3', 'W3C WAI: Complex images'),
    sourceLink('https://www.w3.org/TR/WCAG22/#non-text-content', 's4', 'W3C: WCAG 2.2, Success Criterion 1.1.1 Non-text Content'),
  ],
}
