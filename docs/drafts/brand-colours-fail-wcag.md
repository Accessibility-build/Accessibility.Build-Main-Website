# DRAFT: Brand colours that fail WCAG

| Field | Value |
|---|---|
| Proposed URL | /guides/fix-brand-colours-wcag (existing guide slugs use "color", e.g. /guides/color-blind-friendly-design; decide before publishing) |
| SEO title (55 chars) | Brand Colours That Fail WCAG: Fix Them Without a Rebrand |
| Meta description (150 chars) | Your brand orange or teal fails contrast with white text? Keep the colour and change where it goes. Worked WCAG ratios, text-safe shades and usage rules. |
| Target queries | brand colors fail WCAG; brand color accessibility; make brand colors accessible; brand color contrast white text; orange fails contrast; accessible version of brand color; brand color WCAG without rebrand |

---

# Brand colours that fail WCAG: how to fix them without a rebrand

Bright brand colours are popular for good reasons. An orange, a sunny yellow, a fresh teal or a sky blue stands out on a shelf and in an app store. The problem starts when someone puts white text on that colour, or uses it for links on a white page. Run the pair through a contrast checker and it fails.

The good news is that you almost never need a new brand. You need rules. In most cases the fix is this: **we keep the colour, and we change where it goes.**

This guide shows the rules with real numbers. Every ratio below was computed with the WCAG formula, and you can open each pair in our [contrast checker](/tools/contrast-checker) to see it yourself.

## What WCAG actually asks for

Three success criteria in WCAG 2.2 decide how a brand colour can be used.

**1.4.3 Contrast (Minimum), Level AA.** Text needs a contrast ratio of at least 4.5:1 against its background. Large text needs 3:1. Large means at least 18 point, or 14 point bold. The Understanding document converts that to about 24px, or about 18.5px bold.

**1.4.11 Non-text Contrast, Level AA.** The parts of a control you need to see to identify it, and its states, need 3:1 against the adjacent colours. So do the parts of a graphic needed to understand it. This covers input borders, focus indicators, icons that carry meaning and chart elements.

**1.4.1 Use of Color, Level A.** Colour cannot be the only visual way to convey information. A brand-coloured link in a paragraph needs something more than colour to set it apart, such as an underline. Our guide to [colour-blind friendly design](/guides/color-blind-friendly-design) covers this in depth.

### The logo exception, and where it stops

Your logo is exempt. SC 1.4.3 says text that is part of a logo or brand name has no contrast requirement, and the Understanding document for 1.4.11 exempts logos too.

That exemption is narrow. The Understanding document for 1.4.3 says it plainly: beyond logos and logotypes, "text that has insufficient contrast due to corporate identity or brand guidelines is not exempted". Your brand book cannot excuse a failing button label, link or heading.

### Do not round

The ratios are thresholds. The Understanding document says computed values should not be rounded, so 4.499:1 does not meet 4.5:1. In this guide every ratio is truncated to two decimals. A colour that computes to 4.4999 is shown as 4.49, a fail.

## Five brand colours that fail with white text

Here are five made-up brand colours, typical of the bright shades that fail. We tested each one against white (#FFFFFF) and against a near-black text colour (#1A1A1A).

| Brand colour | White text on it | #1A1A1A text on it | Verdict |
|---|---|---|---|
| Orange #FF7A1A | [2.60:1](/tools/contrast-checker?fg=ffffff&bg=ff7a1a) | [6.67:1](/tools/contrast-checker?fg=1a1a1a&bg=ff7a1a) | Fails with white, even for large text. Passes with dark text. |
| Yellow #FFC400 | [1.59:1](/tools/contrast-checker?fg=ffffff&bg=ffc400) | [10.89:1](/tools/contrast-checker?fg=1a1a1a&bg=ffc400) | Fails badly with white. Passes AAA with dark text. |
| Teal #1AB5A8 | [2.55:1](/tools/contrast-checker?fg=ffffff&bg=1ab5a8) | [6.81:1](/tools/contrast-checker?fg=1a1a1a&bg=1ab5a8) | Fails with white. Passes with dark text. |
| Sky blue #3FA9F5 | [2.55:1](/tools/contrast-checker?fg=ffffff&bg=3fa9f5) | [6.80:1](/tools/contrast-checker?fg=1a1a1a&bg=3fa9f5) | Fails with white. Passes with dark text. |
| Light green #6CC24A | [2.22:1](/tools/contrast-checker?fg=ffffff&bg=6cc24a) | [7.83:1](/tools/contrast-checker?fg=1a1a1a&bg=6cc24a) | Fails with white. Passes AAA with dark text. |

Notice the pattern. None of these colours reaches even 3:1 with white, so white text fails at every size. Yet every one passes 4.5:1 with dark text, and two pass the 7:1 AAA level.

These are mid-light colours. They sit too close to white to carry white text, and far enough from black to carry dark text. That single fact unlocks most of the fixes below.

## Fix 1: Put dark text on the brand colour

The quickest fix is to flip the text. Keep the orange button. Make its label #1A1A1A instead of white.

This keeps the brand colour at full strength on the largest, most visible surface. It is also the change stakeholders resist least, because the button still looks orange from across the room.

Some teams feel dark text on orange looks heavy. Try it at real size before deciding. A bold dark label on a bright fill often reads as confident rather than heavy, and it is far easier to read in sunlight.

If the brand truly needs white labels, move to Fix 2.

## Fix 2: Add a darker "ink" shade for text and links

Most brand colours need a sibling: a darker shade of the same hue, used wherever the colour has to work as text on a light background. We call this the ink shade.

We made each ink shade by keeping the hue fixed in OKLCH and lowering lightness until the colour reached 5:1 on white. Where the darker colour fell outside the sRGB range, we reduced chroma just enough to bring it back in. (Our [OKLCH and APCA colour systems guide](/guides/oklch-apca-color-systems) explains why OKLCH is a good space for this.)

We aimed for 5:1 rather than 4.5:1 on purpose. The shade that just scrapes 4.5:1 on white drops to about 4.2:1 on a light grey #F7F7F7 panel. A little headroom lets the ink survive off-white cards and pale tints.

| Brand colour | Ink shade | Ink on white | Ink on #F7F7F7 | White text on ink |
|---|---|---|---|---|
| Orange #FF7A1A | #B65200 | [5.00:1](/tools/contrast-checker?fg=b65200&bg=ffffff) | 4.67:1 | 5.00:1 |
| Yellow #FFC400 | #8C6A00 | [5.02:1](/tools/contrast-checker?fg=8c6a00&bg=ffffff) | 4.69:1 | 5.02:1 |
| Teal #1AB5A8 | #007D74 | [5.01:1](/tools/contrast-checker?fg=007d74&bg=ffffff) | 4.68:1 | 5.01:1 |
| Sky blue #3FA9F5 | #0074B5 | [5.04:1](/tools/contrast-checker?fg=0074b5&bg=ffffff) | 4.70:1 | 5.04:1 |
| Light green #6CC24A | #327F00 | [5.03:1](/tools/contrast-checker?fg=327f00&bg=ffffff) | 4.69:1 | 5.03:1 |

(White text on the ink is the same ratio as ink on white, because contrast works both ways.)

The ink shade does two jobs:

- **Text on light backgrounds.** Links, small headings, price labels and inline highlights.
- **A button fill with white text.** If your brand team insists on white labels, the button uses the ink shade. Hover and pressed states can go darker still.

Yellow needs one honest note. A dark yellow is a mustard or olive. #8C6A00 is still recognisably the same hue, but it reads as gold rather than sunshine. Many yellow brands handle this by never using yellow as text at all. They pair the yellow with black or a deep neutral for every text role, and keep yellow for fills.

## Fix 3: Use tints for large surfaces

Bright colours at full strength can be tiring across a whole section. A very light tint of the brand hue gives a branded feel and makes text easy.

We built tints at OKLCH lightness 0.97 with a quarter of the brand's chroma. Dark text is not an issue on them. #1A1A1A on every tint scores above 15:1.

The ink shade also needs checking on the tint, because the tint is darker than white. All five inks still pass:

| Tint | Ink on the tint |
|---|---|
| Orange tint #FFF2EC | #B65200, 4.56:1 |
| Yellow tint #FFF4DC | #8C6A00, 4.60:1 |
| Teal tint #E0FCF8 | #007D74, 4.64:1 |
| Sky blue tint #EDF7FF | #0074B5, 4.64:1 |
| Green tint #E7FDE0 | #327F00, 4.68:1 |

These margins are thin. Had we used the 4.5:1 ink, every pairing here would fail. Test tints and inks together, never one at a time.

## Fix 4: Know where 3:1 is enough

Not every use needs 4.5:1. Here is where 3:1 applies, and what it means for a bright brand colour on a white page.

**Large text.** A 32px bold headline only needs 3:1. Our raw brand colours still fail this on white (2.22 to 2.60). But a mid shade gets there with less darkening than the ink. For orange, #F06F00 reaches 3.00:1 on white. That shade can carry large display text while staying closer to the original colour.

**Buttons.** The Understanding document for 1.4.11 says a button whose text identifies it does not need a contrasting boundary. So an orange button with a dark label on a white page passes 1.4.11, even though the orange fill against white is only 2.60:1. The label carries the meaning. Do give the label the 4.5:1 it needs against the fill.

**Input borders.** If a text field shows its shape with a border, that border needs 3:1 against the background. A brand-coloured border at 2.55:1 fails. Use the ink shade or a dark neutral.

**Focus rings.** The focus indicator must have 3:1 against the adjacent background. A sky blue #3FA9F5 ring on white is 2.55:1, so it fails. Use the ink shade for the ring, or a two-colour ring that works on any background.

**Icons and charts.** An icon that carries meaning on its own, without a text label, needs 3:1. A decorative icon beside a text label does not.

**Decoration.** Stripes, blobs, illustrations and background shapes that convey no information have no contrast requirement. This is where the bright brand colour can be at its brightest.

## Fix 5: Give dark mode its own variants

Dark mode turns the problem around. Against a dark background of #121212, the raw brand colours do well:

| Brand colour | On #121212 | Ink shade on #121212 |
|---|---|---|
| Orange #FF7A1A | 7.18:1 | 3.74:1 |
| Yellow #FFC400 | 11.72:1 | 3.72:1 |
| Teal #1AB5A8 | 7.33:1 | 3.73:1 |
| Sky blue #3FA9F5 | 7.31:1 | 3.71:1 |
| Light green #6CC24A | 8.43:1 | 3.72:1 |

The ink shades that fixed light mode fail in dark mode. If your design tokens simply carry the light-mode ink across, every link in dark mode drops below 4.5:1.

So define the text colour per theme. In light mode, links use the ink. In dark mode, links use the original brand colour, which passes. Check each pair with the [dark mode contrast checker](/tools/dark-mode-contrast-checker), which tests both themes side by side.

## Write it down: brand colour usage rules

The fixes only last if they are written into the brand guidelines and the design tokens. A table like this, one per brand colour, removes the guesswork. Here it is for the example orange.

| Role | Light mode | Dark mode (#121212) | Requirement |
|---|---|---|---|
| Logo | #FF7A1A | #FF7A1A | Exempt |
| Large decorative fills, illustrations | #FF7A1A | #FF7A1A | None if decorative |
| Primary button, dark label | Fill #FF7A1A, label #1A1A1A (6.67:1) | Fill #FF7A1A, label #1A1A1A (6.67:1) | 4.5:1 label |
| Primary button, white label | Fill #B65200, label #FFFFFF (5.00:1) | Use dark-label version | 4.5:1 label |
| Body links and small text | #B65200 (5.00:1) | #FF7A1A (7.18:1) | 4.5:1, plus underline |
| Large display text | #F06F00 (3.00:1) or darker | #FF7A1A | 3:1 |
| Section background | Tint #FFF2EC with #1A1A1A text | Not used | 4.5:1 text |
| Focus ring, input borders | #B65200 | #FF7A1A | 3:1 |
| White text on #FF7A1A | Never (2.60:1) | Never | Fails at all sizes |

The last row matters as much as the others. Writing "never" into the guidelines stops the failing pair from coming back in the next campaign.

If you are building the palette from scratch, our [accessible colour palette generator](/tools/color-palette-generator) builds tested shades around a brand colour. Our [accessible colour palettes](/accessible-color-palettes) page has ready-made light and dark sets you can study.

## How to explain this to stakeholders

Brand owners worry that accessibility means losing the colour they paid for. Lead with what stays the same.

- **"We keep the colour. We change where it goes."** The logo, the hero fills and the illustrations stay exactly as they are.
- **"We add one shade, not a new brand."** The ink is the same hue, slightly deeper. Most people will never notice it as a separate colour.
- **"The rules protect the brand."** Failing text is hard to read for people with low vision, and for everyone on a phone in sunlight. A colour nobody can read does nothing for the brand.
- **"It is a written rule, not a judgement call."** The usage table means nobody has to argue about each new page.

Show the before and after side by side at real size. A well-built ink shade is often less controversial than people expect.

## Check your own colours

Start with your primary brand colour. Put it in the [contrast checker](/tools/contrast-checker) against white and against your text colour. Copy the share link into your brand guidelines so anyone can re-run the check. If it fails with white, work through the fixes above in order.

If you prefer to check colours anywhere on screen, our free [Mac app](/desktop) has a contrast picker that checks colours anywhere on screen, including design files and live sites.

---

## FAQs

### Is my logo exempt from WCAG contrast rules?

Yes. SC 1.4.3 says text that is part of a logo or brand name has no contrast requirement, and logos are also exempt under 1.4.11. The exemption covers the logo only. Other text in brand colours must still meet 4.5:1, or 3:1 if it is large.

### Can brand guidelines justify low contrast text?

No. The W3C Understanding document for 1.4.3 states that text with insufficient contrast due to corporate identity or brand guidelines is not exempt, beyond logos and logotypes.

### My brand colour scores 4.49:1. Is that close enough?

No. WCAG contrast ratios are thresholds, and the Understanding document says not to round. 4.499:1 fails 4.5:1. Aim for some headroom, such as 5:1, so the colour still passes on off-white and tinted backgrounds.

### Does a brand-coloured button need 3:1 against the page?

Not if its text label identifies it. The Understanding document for 1.4.11 says such a button does not need a contrasting boundary. The label still needs 4.5:1 against the button fill, and the focus indicator needs 3:1.

### Why does my dark text colour fail in dark mode?

A shade darkened to pass on white is too dark to pass on a near-black background. In our examples the ink shades score about 3.7:1 on #121212. Define separate text colours for each theme. The original bright brand colour often works well as the dark-mode text colour.

### Should I use APCA instead of the WCAG ratio?

For conformance with WCAG 2.2, the 2.x contrast ratio is the measure that counts. APCA is a candidate method for WCAG 3, which is still a draft. Our [APCA vs WCAG contrast guide](/guides/apca-vs-wcag-contrast) explains the differences.

---

## Sources

1. W3C. Web Content Accessibility Guidelines (WCAG) 2.2, Success Criteria 1.4.1, 1.4.3, 1.4.11, and the glossary definitions of relative luminance, contrast ratio and large scale text. https://www.w3.org/TR/WCAG22/
2. W3C WAI. Understanding Success Criterion 1.4.3: Contrast (Minimum). Logo exemption, brand guidelines statement, no rounding ("4.499:1 would not meet the 4.5:1 threshold"), point to pixel conversion. https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
3. W3C WAI. Understanding Success Criterion 1.4.11: Non-text Contrast. Buttons with text do not need a contrasting boundary; focus indicators and input borders need 3:1; logos exempt. https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
4. Björn Ottosson. A perceptual color space for image processing (OKLab). https://bottosson.github.io/posts/oklab/ (conversion matrices used for the OKLCH shade search)

All sources checked 2 December 2026.

---

## How the numbers were computed

- **Formula.** WCAG 2.2 relative luminance: L = 0.2126 R + 0.7152 G + 0.0722 B, where each 8-bit channel c/255 is linearised as c/12.92 if c ≤ 0.04045, else ((c + 0.055)/1.055)^2.4. Contrast ratio = (L1 + 0.05)/(L2 + 0.05), lighter over darker. (The repo's lib/color/oklch.ts uses the older 0.03928 threshold; no 8-bit value lies between the two thresholds, so results are identical.)
- **Truncation.** Every ratio is truncated to two decimals (floor), never rounded. Example: sky blue's 4.5:1 shade computes to 4.50444 and shows as 4.50; we used the 5:1 shades instead.
- **Ink shades.** Convert the brand hex to OKLCH. Keep hue. Lower lightness in steps of 0.001 until contrast with #FFFFFF is at least 5.0. At each step, if the colour is outside sRGB, binary-search chroma down until it fits (hue and lightness unchanged). Round channels to 8-bit hex, then re-measure the hex. Chroma did fall for every colour (for example orange 0.187 to 0.149), so "same hue, lower lightness and slightly lower chroma" is the accurate description.
- **3:1 shades.** Same search with a 3.0 target (orange #F06F00 3.00, yellow #BA8E00 3.01, teal #00A79A 3.00, sky blue #2E9BE6 3.02, green #52A82C 3.00).
- **Tints.** OKLCH lightness 0.97, chroma = 0.25 × brand chroma, brand hue.
- **Script.** Python, scratchpad only (not in the repo): /private/tmp/claude-501/-Users-khushwantparihar-Accessibility-Build-Main-Website/9d9ede6b-fab1-4490-9723-882fb7a84e50/scratchpad/contrast.py; summary output in final.txt alongside it.

Output summary (truncated ratios):

| Brand | OKLCH | vs white | vs #1A1A1A | vs #121212 | 5:1 ink (OKLCH) | ink vs white / #F7F7F7 / tint | ink vs #121212 |
|---|---|---|---|---|---|---|---|
| #FF7A1A | 0.724 0.187 48.9 | 2.60 | 6.67 | 7.18 | #B65200 (0.557 0.149 48.9) | 5.00 / 4.67 / 4.56 | 3.74 |
| #FFC400 | 0.850 0.174 86.6 | 1.59 | 10.89 | 11.72 | #8C6A00 (0.543 0.111 86.4) | 5.02 / 4.69 / 4.60 | 3.72 |
| #1AB5A8 | 0.697 0.119 185.6 | 2.55 | 6.81 | 7.33 | #007D74 (0.531 0.093 186.0) | 5.01 / 4.68 / 4.64 | 3.73 |
| #3FA9F5 | 0.708 0.147 244.1 | 2.55 | 6.80 | 7.31 | #0074B5 (0.539 0.133 244.0) | 5.04 / 4.70 / 4.64 | 3.71 |
| #6CC24A | 0.734 0.177 137.9 | 2.22 | 7.83 | 8.43 | #327F00 (0.527 0.163 137.9) | 5.03 / 4.69 / 4.68 | 3.72 |

The 4.5:1 shades (not used in the article) were #C15700 4.53, #957100 4.52, #00857B 4.52, #007CC2 4.50, #368700 4.54; on #F7F7F7 they fall to 4.20 to 4.24, and on the 0.95 tints to about 3.9, which is why the article recommends 5:1.

---

## Verify before publishing

1. Open every contrast-checker share link and confirm the tool shows the same ratios (it should; check it does not display a rounded-up value for any pair).
2. Decide the slug spelling (colours vs existing "color" guide slugs) and add the page to the guides index, sitemap and assistant index per house process.
3. The Mac app sentence rests on the /desktop page copy ("Contrast Picker", checks "contrast anywhere on screen"); confirm the wording matches the shipped app.
4. The Accessible Design course was deliberately not mentioned (it is marked in development). Add a soft mention only if the owner wants it.
5. The phrase "of the kind we see every week" and "in our experience" in the stakeholder section are first-person practice claims; keep only if the owner agrees they are true.
6. Re-check that no new guide on the site overlaps (searched: color-blind-friendly-design, apca-vs-wcag-contrast, oklch-apca-color-systems, text-over-images, accessible-typography-wcag; none covers brand colour roles or ink shades).
7. Make the example colour swatches in the built page meet 1.4.11 themselves (swatch borders), and give each table a caption.
8. Run a final em dash and en dash search on the built page.
