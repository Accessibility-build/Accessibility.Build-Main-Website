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
  slug: 'wcag-2-2-failures-online-shops',
  authorId: 'author-accessibility-build-team',
  title: 'The WCAG 2.2 Failures Most Online Shops Have, and How to Fix Them',
  excerpt:
    'We tested 195 online shops in five EU countries on the new WCAG 2.2 criteria. More than half fail at least one, and the most common failure is also the cheapest to fix.',
  publishedAt: '2026-11-29T11:00:00Z',
  categoryTitles: ['WCAG Guidelines', 'Development'],
  seo: {
    metaTitle: 'WCAG 2.2 Failures on Online Shops: Target Size, Focus, Login',
    metaDescription:
      'Of 195 EU online shops, 55% fail a new WCAG 2.2 criterion: 48% have small targets and 11% hide keyboard focus. What to fix before EN 301 549 V4.1.1 is cited.',
    keywords: [
      'WCAG 2.2 ecommerce',
      'target size 2.5.8',
      'focus not obscured 2.4.11',
      'accessible authentication 3.3.8',
      'European Accessibility Act online shop',
      'EN 301 549 V4.1.1',
      'cookie banner accessibility',
    ],
  },
  body: [
    p(
      span(
        'The European Accessibility Act has applied to online shops since 28 June 2025. The harmonised standard behind it, EN 301 549, published a new edition in September 2026 that moves from WCAG 2.1 to WCAG 2.2. It has not been cited in the Official Journal yet, so it does not give a presumption of conformity today. But when it is, six newer success criteria join the list, and shops that audited against 2.1 will have a gap.'
      )
    ),
    p(
      span(
        'We wanted to know how big that gap is. In November 2026 we tested 195 of the most-visited online shops in Germany, France, the Netherlands, Ireland and Spain on the three new criteria a machine can check. 55% failed at least one. Here are the three, from most to least common, and what to do about each.'
      )
    ),

    h2('1. Targets that are too small (2.5.8), on 48% of shops'),
    p(
      span(
        'WCAG 2.5.8 Target Size (Minimum) asks for click and tap targets of at least 24 by 24 CSS pixels, or enough space around smaller ones that they do not crowd each other. It was the most common new failure by a wide margin, and it was worse on product listing pages (48%) than on home pages (39%).'
      )
    ),
    p(span('The usual offenders are easy to spot once you look for them:')),
    plainBullet('Footer link lists with tight line spacing.'),
    plainBullet('Carousel dots and small arrow buttons.'),
    plainBullet('Colour and size swatches on product cards.'),
    plainBullet('Filter checkboxes and "x" buttons that remove an active filter.'),
    p(
      span(
        'The fix is usually CSS, not redesign: add padding to the clickable area, give swatches a minimum size, or increase the gap between items. The 24 pixel minimum is far smaller than the 44 pixel target most mobile guidelines already recommend, so a design system that follows its own mobile guidance will mostly pass.'
      )
    ),

    h2('2. Focus hidden behind sticky content (2.4.11), on 11% of shops'),
    p(
      span(
        'WCAG 2.4.11 Focus Not Obscured (Minimum) says a control that receives keyboard focus must not be completely hidden by other content. We pressed Tab through every page and counted a shop only if a focused link or button was entirely covered by a sticky header, footer or chat button in two separate runs. That happened on 11% of the shops we could test.'
      )
    ),
    p(
      span(
        'Two related problems were more common. On 13% of shops, focus wandered behind an open pop-up, such as a newsletter sign-up, instead of staying inside it. And on 25%, the cookie banner covered focused controls on the page as it first loaded. A consent banner that sits over the page while a keyboard user tabs behind it fails 2.4.11 unless the user can dismiss it without moving focus.'
      )
    ),
    p(span('The fixes are well known:')),
    plainBullet('Use CSS scroll-padding-top equal to the height of your sticky header, so focused elements scroll into view below it.'),
    plainBullet('Move focus into a pop-up when it opens, keep it there, and return it when the pop-up closes.'),
    plainBullet('Put the cookie banner first in the focus order, or make it a proper dialog that takes focus until the visitor chooses.'),

    h2('3. Login pages that block pasting (3.3.8), on none of the shops'),
    p(
      span(
        'WCAG 3.3.8 Accessible Authentication (Minimum) says logging in must not depend on remembering or transcribing something, and in practice that means pasting a password, or using a password manager, must work. Of the 49 login pages we could test, none blocked paste. Shops are already getting this one right, which makes it the easiest criterion to keep passing: do not add paste blocking, and make sure any one-time codes can be pasted too.'
      )
    ),

    h2('The other three need a person'),
    p(
      span(
        'WCAG 2.2 adds three more Level A and AA criteria that no scanner can check. They are worth a manual pass on every checkout:'
      )
    ),
    term('2.5.7 Dragging Movements:', ' a price range slider needs a way to set the range without dragging, such as two input fields or buttons.'),
    term('3.2.6 Consistent Help:', ' if you offer chat, a phone number or a help link, keep it in the same place on every page.'),
    term('3.3.7 Redundant Entry:', ' do not ask for the delivery address twice; offer "billing address same as delivery" or fill it in.'),
    p(
      span(
        'And do not forget the WCAG 2.1 baseline. 83% of the home pages we tested failed at least one automated WCAG 2.1 check, led by low contrast text (51%) and links with no accessible name (44%). WCAG 2.2 adds to that list; it does not replace it. One more thing: 16 of the shops used an accessibility overlay widget, which does not fix any of the problems above.'
      )
    ),

    linkBullet('/research/wcag-2-2-eu-retail-2026', 'l1', 'See the results by country in our ', 'WCAG 2.2 EU retail study', '.'),
    linkBullet('/tools/target-size-checker', 'l2', 'Measure your buttons and links with the ', 'target size checker', '.'),
    linkBullet('/wcag/2-4-11', 'l3', 'Read the plain-language explanation of ', '2.4.11 Focus Not Obscured (Minimum)', '.'),
    linkBullet('/wcag/2-5-8', 'l4', 'Read the plain-language explanation of ', '2.5.8 Target Size (Minimum)', '.'),
    linkBullet('/compliance/en-301-549-v4', 'l5', 'Understand the new edition and its citation status in our ', 'EN 301 549 V4.1.1 guide', '.'),

    h2('Sources'),
    sourceLink('https://www.w3.org/TR/WCAG22/', 's1', 'W3C: Web Content Accessibility Guidelines (WCAG) 2.2'),
    sourceLink('https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/', 's2', 'W3C WAI: What is new in WCAG 2.2'),
    sourceLink('https://www.etsi.org/deliver/etsi_en/301500_301599/301549/04.01.01_60/en_301549v040101p.pdf', 's3', 'ETSI: EN 301 549 V4.1.1, September 2026'),
    sourceLink('https://eur-lex.europa.eu/eli/dir/2019/882/oj', 's4', 'EUR-Lex: European Accessibility Act, Directive (EU) 2019/882'),
    sourceLink('https://accessibility.build/research/wcag-2-2-eu-retail-2026', 's5', 'Accessibility.build: Are Europe’s online shops ready for WCAG 2.2? (November 2026)'),
  ],
}
