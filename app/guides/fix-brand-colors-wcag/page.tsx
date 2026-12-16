import Link from "next/link"
import { BrandColorFixesDemo } from "@/components/guides/demos/brand-color-fixes-demo"
import type { GuideGlance } from "@/components/guides/guide-page"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"

// Researched 2 December 2026. Sources are listed at the end of the page. Facts to recheck
// when this page is next reviewed: ratios computed with the WCAG 2.2 formula and truncated to two decimals.

const route = "/guides/fix-brand-colors-wcag"
const title = "Brand Colours That Fail WCAG: Fix Them Without a Rebrand"
const description =
  "Your brand orange or teal fails contrast with white text? Keep the colour and change where it goes. Worked WCAG ratios, text-safe shades and usage rules."
const datePublished = "2026-12-02"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "brand colors fail wcag",
    "brand color accessibility",
    "make brand colors accessible",
    "brand color contrast white text",
    "orange fails contrast",
    "accessible version of brand color",
    "brand colour contrast",
    "text safe brand colour"
  ],
})

const faqs: FaqItem[] = [
  {
    "question": "Is my logo exempt from WCAG contrast rules?",
    "answer": "Yes. SC 1.4.3 says text that is part of a logo or brand name has no contrast requirement, and logos are also exempt under 1.4.11. The exemption covers the logo only. Other text in brand colours must still meet 4.5:1, or 3:1 if it is large."
  },
  {
    "question": "Can brand guidelines justify low contrast text?",
    "answer": "No. The W3C Understanding document for 1.4.3 states that text with insufficient contrast due to corporate identity or brand guidelines is not exempt, beyond logos and logotypes."
  },
  {
    "question": "My brand colour scores 4.49:1. Is that close enough?",
    "answer": "No. WCAG contrast ratios are thresholds, and the Understanding document says not to round. 4.499:1 fails 4.5:1. Aim for some headroom, such as 5:1, so the colour still passes on off-white and tinted backgrounds."
  },
  {
    "question": "Does a brand-coloured button need 3:1 against the page?",
    "answer": "Not if its text label identifies it. The Understanding document for 1.4.11 says such a button does not need a contrasting boundary. The label still needs 4.5:1 against the button fill, and the focus indicator needs 3:1."
  },
  {
    "question": "Why does my dark text colour fail in dark mode?",
    "answer": "A shade darkened to pass on white is too dark to pass on a near-black background. In our examples the ink shades score about 3.7:1 on #121212. Define separate text colours for each theme. The original bright brand colour often works well as the dark-mode text colour."
  },
  {
    "question": "Should I use APCA instead of the WCAG ratio?",
    "answer": "For conformance with WCAG 2.2, the 2.x contrast ratio is the measure that counts. APCA was developed for WCAG 3, but WCAG 3 is still a draft, and its September 2026 version has not chosen a contrast method and does not name APCA. Our APCA vs WCAG contrast guide explains the differences."
  }
]

const sections = [
  { id: "what-wcag-actually-asks-for", title: "What WCAG asks for" },
  { id: "try-it", title: "Try it: live demo" },
  { id: "five-brand-colours-that-fail-with-white-text", title: "Five colours that fail" },
  { id: "fix-1-put-dark-text-on-the-brand-colour", title: "Fix 1: Dark text on the colour" },
  { id: "fix-2-add-a-darker-ink-shade-for-text-and-links", title: "Fix 2: A darker ink shade" },
  { id: "fix-3-use-tints-for-large-surfaces", title: "Fix 3: Tints for surfaces" },
  { id: "fix-4-know-where-31-is-enough", title: "Fix 4: Where 3:1 is enough" },
  { id: "fix-5-give-dark-mode-its-own-variants", title: "Fix 5: Dark mode variants" },
  { id: "write-it-down-brand-colour-usage-rules", title: "Write down the usage rules" },
  { id: "how-to-explain-this-to-stakeholders", title: "Explaining it to stakeholders" },
  { id: "check-your-own-colours", title: "Check your own colours" },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What stays the same",
      items: [
        "The logo, which is exempt from contrast rules",
        "Large fills, illustrations and decoration at full strength",
        "The orange button, with a dark label instead of a white one",
        "The hue: each ink shade is the same colour, deeper",
      ],
    },
    {
      kind: "todo",
      title: "What you need to add",
      items: [
        "A darker ink shade for links and small text, at 5:1 on white",
        "Separate text colours for dark mode",
        "Focus rings and input borders that reach 3:1",
        "A usage table that says where each colour may go, and where never",
      ],
    },
  ],
}

export default function FixBrandColorsPage() {
  return (
    <GuideShell
      route={route}
      crumb="Fix brand colours"
      badge="Colour and contrast"
      title={title}
      h1="Brand colours that fail WCAG: how to fix them without a rebrand"
      description={description}
      datePublished={datePublished}
      sections={sections}
      glance={glance}
      demo
      faqs={faqs}
      relatedContent="color contrast brand colours 1.4.3 1.4.11 contrast checker palette generator dark mode contrast oklch apca accessible color palettes"
      intro={
        <>
<p>Bright brand colours are popular for good reasons. An orange, a sunny yellow, a fresh teal or a sky blue stands out on a shelf and in an app store. The problem starts when someone puts white text on that colour, or uses it for links on a white page. Run the pair through a contrast checker and it fails.</p>
<p className="mt-4">The good news is that you almost never need a new brand. You need rules. In most cases the fix is this: <strong>we keep the colour, and we change where it goes.</strong></p>
<p className="mt-4">This guide shows the rules with real numbers. Every ratio below was computed with the WCAG formula, and you can open each pair in our <Link href="/tools/contrast-checker">contrast checker</Link> to see it yourself.</p>
        </>
      }
    >
<h2 id="what-wcag-actually-asks-for">What WCAG actually asks for</h2>
<p>Three success criteria in WCAG 2.2 decide how a brand colour can be used.</p>
<p><strong>1.4.3 Contrast (Minimum), Level AA.</strong> Text needs a contrast ratio of at least 4.5:1 against its background. Large text needs 3:1. Large means at least 18 point, or 14 point bold. The Understanding document converts that to about 24px, or about 18.5px bold.</p>
<p><strong>1.4.11 Non-text Contrast, Level AA.</strong> The parts of a control you need to see to identify it, and its states, need 3:1 against the adjacent colours. So do the parts of a graphic needed to understand it. This covers input borders, focus indicators, icons that carry meaning and chart elements.</p>
<p><strong>1.4.1 Use of Color, Level A.</strong> Colour cannot be the only visual way to convey information. A brand-coloured link in a paragraph needs something more than colour to set it apart, such as an underline. Our guide to <Link href="/guides/color-blind-friendly-design">colour-blind friendly design</Link> covers this in depth.</p>
<h3 id="the-logo-exception-and-where-it-stops">The logo exception, and where it stops</h3>
<p>Your logo is exempt. SC 1.4.3 says text that is part of a logo or brand name has no contrast requirement, and the Understanding document for 1.4.11 exempts logos too.</p>
<p>That exemption is narrow. The Understanding document for 1.4.3 says it plainly: beyond logos and logotypes, &quot;text that has insufficient contrast due to corporate identity or brand guidelines is not exempted&quot;. Your brand book cannot excuse a failing button label, link or heading.</p>
<h3 id="do-not-round">Do not round</h3>
<p>The ratios are thresholds. The Understanding document says computed values should not be rounded, so 4.499:1 does not meet 4.5:1. In this guide every ratio is truncated to two decimals. A colour that computes to 4.4999 is shown as 4.49, a fail.</p>
<div id="live-demo" className="not-prose my-12"><BrandColorFixesDemo /></div>
<h2 id="five-brand-colours-that-fail-with-white-text">Five brand colours that fail with white text</h2>
<p>Here are five made-up brand colours, typical of the bright shades that fail. We tested each one against white (#FFFFFF) and against a near-black text colour (#1A1A1A).</p>
<GuideTable caption="White and dark text on common brand colours">
<thead><tr>
<th scope="col">Brand colour</th>
<th scope="col">White text on it</th>
<th scope="col">#1A1A1A text on it</th>
<th scope="col">Verdict</th>
</tr></thead><tbody>
<tr><td>Orange #FF7A1A</td><td><Link href="/tools/contrast-checker?fg=ffffff&bg=ff7a1a">2.60:1</Link></td><td><Link href="/tools/contrast-checker?fg=1a1a1a&bg=ff7a1a">6.67:1</Link></td><td>Fails with white, even for large text. Passes with dark text.</td></tr>
<tr><td>Yellow #FFC400</td><td><Link href="/tools/contrast-checker?fg=ffffff&bg=ffc400">1.59:1</Link></td><td><Link href="/tools/contrast-checker?fg=1a1a1a&bg=ffc400">10.89:1</Link></td><td>Fails badly with white. Passes AAA with dark text.</td></tr>
<tr><td>Teal #1AB5A8</td><td><Link href="/tools/contrast-checker?fg=ffffff&bg=1ab5a8">2.55:1</Link></td><td><Link href="/tools/contrast-checker?fg=1a1a1a&bg=1ab5a8">6.81:1</Link></td><td>Fails with white. Passes with dark text.</td></tr>
<tr><td>Sky blue #3FA9F5</td><td><Link href="/tools/contrast-checker?fg=ffffff&bg=3fa9f5">2.55:1</Link></td><td><Link href="/tools/contrast-checker?fg=1a1a1a&bg=3fa9f5">6.80:1</Link></td><td>Fails with white. Passes with dark text.</td></tr>
<tr><td>Light green #6CC24A</td><td><Link href="/tools/contrast-checker?fg=ffffff&bg=6cc24a">2.22:1</Link></td><td><Link href="/tools/contrast-checker?fg=1a1a1a&bg=6cc24a">7.83:1</Link></td><td>Fails with white. Passes AAA with dark text.</td></tr>
</tbody></GuideTable>
<p>Notice the pattern. None of these colours reaches even 3:1 with white, so white text fails at every size. Yet every one passes 4.5:1 with dark text, and two pass the 7:1 AAA level.</p>
<p>These are mid-light colours. They sit too close to white to carry white text, and far enough from black to carry dark text. That single fact unlocks most of the fixes below.</p>
<h2 id="fix-1-put-dark-text-on-the-brand-colour">Fix 1: Put dark text on the brand colour</h2>
<p>The quickest fix is to flip the text. Keep the orange button. Make its label #1A1A1A instead of white.</p>
<p>This keeps the brand colour at full strength on the largest, most visible surface. It is also the change stakeholders resist least, because the button still looks orange from across the room.</p>
<p>Some teams feel dark text on orange looks heavy. Try it at real size before deciding. A bold dark label on a bright fill often reads as confident rather than heavy, and it is far easier to read in sunlight.</p>
<p>If the brand truly needs white labels, move to Fix 2.</p>
<h2 id="fix-2-add-a-darker-ink-shade-for-text-and-links">Fix 2: Add a darker &quot;ink&quot; shade for text and links</h2>
<p>Most brand colours need a sibling: a darker shade of the same hue, used wherever the colour has to work as text on a light background. We call this the ink shade.</p>
<p>We made each ink shade by keeping the hue fixed in OKLCH and lowering lightness until the colour reached 5:1 on white. Where the darker colour fell outside the sRGB range, we reduced chroma just enough to bring it back in. (Our <Link href="/guides/oklch-apca-color-systems">OKLCH and APCA colour systems guide</Link> explains why OKLCH is a good space for this.)</p>
<p>We aimed for 5:1 rather than 4.5:1 on purpose. The shade that just scrapes 4.5:1 on white drops to about 4.2:1 on a light grey #F7F7F7 panel. A little headroom lets the ink survive off-white cards and pale tints.</p>
<GuideTable caption="Ink shades of brand colours on white and near-white">
<thead><tr>
<th scope="col">Brand colour</th>
<th scope="col">Ink shade</th>
<th scope="col">Ink on white</th>
<th scope="col">Ink on #F7F7F7</th>
<th scope="col">White text on ink</th>
</tr></thead><tbody>
<tr><td>Orange #FF7A1A</td><td>#B65200</td><td><Link href="/tools/contrast-checker?fg=b65200&bg=ffffff">5.00:1</Link></td><td>4.67:1</td><td>5.00:1</td></tr>
<tr><td>Yellow #FFC400</td><td>#8C6A00</td><td><Link href="/tools/contrast-checker?fg=8c6a00&bg=ffffff">5.02:1</Link></td><td>4.69:1</td><td>5.02:1</td></tr>
<tr><td>Teal #1AB5A8</td><td>#007D74</td><td><Link href="/tools/contrast-checker?fg=007d74&bg=ffffff">5.01:1</Link></td><td>4.68:1</td><td>5.01:1</td></tr>
<tr><td>Sky blue #3FA9F5</td><td>#0074B5</td><td><Link href="/tools/contrast-checker?fg=0074b5&bg=ffffff">5.04:1</Link></td><td>4.70:1</td><td>5.04:1</td></tr>
<tr><td>Light green #6CC24A</td><td>#327F00</td><td><Link href="/tools/contrast-checker?fg=327f00&bg=ffffff">5.03:1</Link></td><td>4.69:1</td><td>5.03:1</td></tr>
</tbody></GuideTable>
<p>(White text on the ink is the same ratio as ink on white, because contrast works both ways.)</p>
<p>The ink shade does two jobs:</p>
<ul><li><strong>Text on light backgrounds.</strong> Links, small headings, price labels and inline highlights.</li><li><strong>A button fill with white text.</strong> If your brand team insists on white labels, the button uses the ink shade. Hover and pressed states can go darker still.</li></ul>
<p>Yellow needs one honest note. A dark yellow is a mustard or olive. #8C6A00 is still recognisably the same hue, but it reads as gold rather than sunshine. Many yellow brands handle this by never using yellow as text at all. They pair the yellow with black or a deep neutral for every text role, and keep yellow for fills.</p>
<h2 id="fix-3-use-tints-for-large-surfaces">Fix 3: Use tints for large surfaces</h2>
<p>Bright colours at full strength can be tiring across a whole section. A very light tint of the brand hue gives a branded feel and makes text easy.</p>
<p>We built tints at OKLCH lightness 0.97 with a quarter of the brand&rsquo;s chroma, or less where sRGB cannot show that much. Dark text is not an issue on them. #1A1A1A on every tint scores above 15:1.</p>
<p>The ink shade also needs checking on the tint, because the tint is darker than white. All five inks still pass:</p>
<GuideTable caption="Ink shades on tinted backgrounds">
<thead><tr>
<th scope="col">Tint</th>
<th scope="col">Ink on the tint</th>
</tr></thead><tbody>
<tr><td>Orange tint #FFF2EC</td><td>#B65200, 4.56:1</td></tr>
<tr><td>Yellow tint #FFF4DC</td><td>#8C6A00, 4.60:1</td></tr>
<tr><td>Teal tint #E0FCF8</td><td>#007D74, 4.64:1</td></tr>
<tr><td>Sky blue tint #EDF7FF</td><td>#0074B5, 4.64:1</td></tr>
<tr><td>Green tint #E7FDE0</td><td>#327F00, 4.68:1</td></tr>
</tbody></GuideTable>
<p>These margins are thin. Had we used the 4.5:1 ink, every pairing here would fail. Test tints and inks together, never one at a time.</p>
<h2 id="fix-4-know-where-31-is-enough">Fix 4: Know where 3:1 is enough</h2>
<p>Not every use needs 4.5:1. Here is where 3:1 applies, and what it means for a bright brand colour on a white page.</p>
<p><strong>Large text.</strong> A 32px bold headline only needs 3:1. Our raw brand colours still fail this on white (1.59 to 2.60). But a mid shade gets there with less darkening than the ink. For orange, #F06F00 reaches 3.00:1 on white. That shade can carry large display text on white while staying closer to the original colour. It has no headroom: on the orange tint it drops to 2.74:1.</p>
<p><strong>Buttons.</strong> The Understanding document for 1.4.11 says a button whose text identifies it does not need a contrasting boundary. So an orange button with a dark label on a white page passes 1.4.11, even though the orange fill against white is only 2.60:1. The label carries the meaning. Do give the label the 4.5:1 it needs against the fill.</p>
<p><strong>Input borders.</strong> If a text field shows its shape with a border, that border needs 3:1 against the background. A brand-coloured border at 2.55:1 fails. Use the ink shade or a dark neutral.</p>
<p><strong>Focus rings.</strong> The focus indicator must have 3:1 against the adjacent background. A sky blue #3FA9F5 ring on white is 2.55:1, so it fails. Use the ink shade for the ring, or a two-colour ring that works on any background.</p>
<p><strong>Icons and charts.</strong> An icon that carries meaning on its own, without a text label, needs 3:1. A decorative icon beside a text label does not.</p>
<p><strong>Decoration.</strong> Stripes, blobs, illustrations and background shapes that convey no information have no contrast requirement. This is where the bright brand colour can be at its brightest.</p>
<h2 id="fix-5-give-dark-mode-its-own-variants">Fix 5: Give dark mode its own variants</h2>
<p>Dark mode turns the problem around. Against a dark background of #121212, the raw brand colours do well:</p>
<GuideTable caption="Brand colours and ink shades on a dark background">
<thead><tr>
<th scope="col">Brand colour</th>
<th scope="col">On #121212</th>
<th scope="col">Ink shade on #121212</th>
</tr></thead><tbody>
<tr><td>Orange #FF7A1A</td><td>7.18:1</td><td>3.74:1</td></tr>
<tr><td>Yellow #FFC400</td><td>11.72:1</td><td>3.72:1</td></tr>
<tr><td>Teal #1AB5A8</td><td>7.33:1</td><td>3.73:1</td></tr>
<tr><td>Sky blue #3FA9F5</td><td>7.31:1</td><td>3.71:1</td></tr>
<tr><td>Light green #6CC24A</td><td>8.43:1</td><td>3.72:1</td></tr>
</tbody></GuideTable>
<p>The ink shades that fixed light mode fail in dark mode. If your design tokens simply carry the light-mode ink across, every link in dark mode drops below 4.5:1.</p>
<p>So define the text colour per theme. In light mode, links use the ink. In dark mode, links use the original brand colour, which passes. Check each pair with the <Link href="/tools/dark-mode-contrast-checker">dark mode contrast checker</Link>, which tests both themes side by side.</p>
<h2 id="write-it-down-brand-colour-usage-rules">Write it down: brand colour usage rules</h2>
<p>The fixes only last if they are written into the brand guidelines and the design tokens. A table like this, one per brand colour, removes the guesswork. Here it is for the example orange.</p>
<GuideTable caption="Colour roles in light and dark mode">
<thead><tr>
<th scope="col">Role</th>
<th scope="col">Light mode</th>
<th scope="col">Dark mode (#121212)</th>
<th scope="col">Requirement</th>
</tr></thead><tbody>
<tr><td>Logo</td><td>#FF7A1A</td><td>#FF7A1A</td><td>Exempt</td></tr>
<tr><td>Large decorative fills, illustrations</td><td>#FF7A1A</td><td>#FF7A1A</td><td>None if decorative</td></tr>
<tr><td>Primary button, dark label</td><td>Fill #FF7A1A, label #1A1A1A (6.67:1)</td><td>Fill #FF7A1A, label #1A1A1A (6.67:1)</td><td>4.5:1 label</td></tr>
<tr><td>Primary button, white label</td><td>Fill #B65200, label #FFFFFF (5.00:1)</td><td>Use dark-label version</td><td>4.5:1 label</td></tr>
<tr><td>Body links and small text</td><td>#B65200 (5.00:1)</td><td>#FF7A1A (7.18:1)</td><td>4.5:1, plus underline</td></tr>
<tr><td>Large display text</td><td>#F06F00 on white (3.00:1) or darker</td><td>#FF7A1A</td><td>3:1</td></tr>
<tr><td>Section background</td><td>Tint #FFF2EC with #1A1A1A text</td><td>Not used</td><td>4.5:1 text</td></tr>
<tr><td>Focus ring, input borders</td><td>#B65200</td><td>#FF7A1A</td><td>3:1</td></tr>
<tr><td>White text on #FF7A1A</td><td>Never (2.60:1)</td><td>Never</td><td>Fails at all sizes</td></tr>
</tbody></GuideTable>
<p>The last row matters as much as the others. Writing &quot;never&quot; into the guidelines stops the failing pair from coming back in the next campaign.</p>
<p>If you are building the palette from scratch, our <Link href="/tools/color-palette-generator">accessible colour palette generator</Link> builds tested shades around a brand colour. Our <Link href="/accessible-color-palettes">accessible colour palettes</Link> page has ready-made light and dark sets you can study.</p>
<h2 id="how-to-explain-this-to-stakeholders">How to explain this to stakeholders</h2>
<p>Brand owners worry that accessibility means losing the colour they paid for. Lead with what stays the same.</p>
<ul><li><strong>&quot;We keep the colour. We change where it goes.&quot;</strong> The logo, the hero fills and the illustrations stay exactly as they are.</li><li><strong>&quot;We add one shade, not a new brand.&quot;</strong> The ink is the same hue, deeper. Side by side, the two read as one family.</li><li><strong>&quot;The rules protect the brand.&quot;</strong> Failing text is hard to read for people with low vision, and for everyone on a phone in sunlight. A colour nobody can read does nothing for the brand.</li><li><strong>&quot;It is a written rule, not a judgement call.&quot;</strong> The usage table means nobody has to argue about each new page.</li></ul>
<p>Show the before and after side by side at real size. A well-built ink shade is often less controversial than people expect.</p>
<h2 id="check-your-own-colours">Check your own colours</h2>
<p>Start with your primary brand colour. Put it in the <Link href="/tools/contrast-checker">contrast checker</Link> against white and against your text colour. Copy the share link into your brand guidelines so anyone can re-run the check. If it fails with white, work through the fixes above in order.</p>
<p>If you prefer to check colours anywhere on screen, our free <Link href="/desktop">Mac app</Link> has a contrast picker that checks colours anywhere on screen, including design files and live sites.</p>
<h2 id="sources">Sources</h2>
<ol><li>W3C. Web Content Accessibility Guidelines (WCAG) 2.2, Success Criteria 1.4.1, 1.4.3, 1.4.11, and the glossary definitions of relative luminance, contrast ratio and large scale text. <a href="https://www.w3.org/TR/WCAG22/" rel="noopener" className="break-all">https://www.w3.org/TR/WCAG22/</a></li><li>W3C WAI. Understanding Success Criterion 1.4.3: Contrast (Minimum). Logo exemption, brand guidelines statement, no rounding (&quot;4.499:1 would not meet the 4.5:1 threshold&quot;), point to pixel conversion. <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html" rel="noopener" className="break-all">https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html</a></li><li>W3C WAI. Understanding Success Criterion 1.4.11: Non-text Contrast. Buttons with text do not need a contrasting boundary; focus indicators and input borders need 3:1; logos exempt. <a href="https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html" rel="noopener" className="break-all">https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html</a></li><li>Björn Ottosson. A perceptual color space for image processing (OKLab). <a href="https://bottosson.github.io/posts/oklab/" rel="noopener" className="break-all">https://bottosson.github.io/posts/oklab/</a> (conversion matrices used for the OKLCH shade search)</li></ol>
<p>All sources checked 2 December 2026.</p>
    </GuideShell>
  )
}
