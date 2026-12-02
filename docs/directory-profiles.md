# Directory profile drafts

Drafted 2 December 2026. Every claim here comes from the site's own sources (`lib/company.ts`, `lib/desktop-release.ts`, `lib/service-pricing.ts`, `app/desktop/page.tsx`). If a price, version or count changes, update it here before pasting.

Character limits are the platforms' limits as of late 2026; check the form, since they change.

Use the same name, description and logo everywhere so search engines and AI answers connect the profiles to one entity. After each profile is live, add its URL to `sameAs` in `app/layout.tsx` (company) or `app/desktop/page.tsx` (the Mac app).

---

## 1. Product Hunt (launch the Mac app)

Launch the Mac app rather than the whole site: Product Hunt rewards a single, concrete product, and the app is free with nothing to sign up for.

**Name** (40 max)
Accessibility Build for Mac

**Tagline** (60 max)
Check WCAG and APCA contrast on any pixel on your screen

Alternatives:
- Free contrast picker and color-blindness lens for macOS
- Pick two colors anywhere, get WCAG 2.2 results instantly

**Link**
https://apps.apple.com/app/accessibility-build/id6828445898

**Description** (260 max)
A free menu-bar app for designers and developers. Pick any two colors on screen for WCAG 2.2 and APCA results, see your UI through a live color-blindness lens, and log every check as Markdown for audits. No account, no tracking, no data collected.

**Topics**
Mac, Design Tools, Developer Tools, Accessibility

**Pricing**
Free

**Maker's first comment**

Hi Product Hunt. I'm Khushwant, a CPACC-certified accessibility specialist, and I built this because checking contrast was the most repeated step in my audits.

Most contrast checkers make you copy hex codes into a web page. This one lives in the menu bar:

- **Contrast picker** (Control Option Command C): click two points anywhere on screen and get WCAG 2.2 results for normal text, large text and UI components, plus the APCA Lc value.
- **Color-vision lens** (Control Option Command L): a live split view showing protanopia, deuteranopia, tritanopia and monochrome over whatever is under it.
- **Captures and session log** (Control Option Command R): every check is logged, and the log exports as Markdown so it drops straight into an audit report.
- **Check Colors window**: type hex values if you'd rather not grant Screen Recording.

It's free, with no account, subscription or in-app purchases. The App Store version has no network access at all, and Apple lists it as Data Not Collected.

It needs macOS 14 or later. I'd love to hear what you'd add next.

**Gallery**
Use the five screenshots already on /desktop (`public/images/desktop/`). Product Hunt wants 1270 x 760; export from the originals rather than stretching the webp files.

**Before launch day**
- Post from your own established account (the founder's), not a freshly created one; new accounts get less reach.
- Launch 12:01 am Pacific (1:31 pm IST) on a Tuesday to Thursday.
- Do not ask for upvotes in DMs or groups; Product Hunt penalises it. Sharing the launch link is fine.

---

## 2. AlternativeTo (two listings)

AlternativeTo is organised around "alternative to X", so list each product against the tools people already search for.

### Listing A: the Mac app

**Name**
Accessibility Build for Mac

**Website**
https://accessibility.build/desktop

**Short description** (one line)
Free macOS menu-bar app for checking WCAG 2.2 and APCA color contrast anywhere on screen.

**Description**
Accessibility Build for Mac checks color contrast on anything on your screen. Pick two colors with the menu-bar picker and it reports WCAG 2.2 results for normal text, large text and UI components, plus the APCA Lc value and the nearest passing colors. A live color-vision lens previews protanopia, deuteranopia, tritanopia and monochrome over any part of the screen. Every check is kept in a session log that exports as Markdown for audit reports.

Free on the Mac App Store with no account, subscription or in-app purchases. The App Store version has no network access and collects no data. Requires macOS 14 or later.

**License / pricing**
Free, proprietary

**Platforms**
Mac

**Alternative to** (suggest these)
Colour Contrast Analyser (TPGi), Stark, Sim Daltonism, Color Oracle, Contrast (macOS)

**Tags**
color-contrast, accessibility, wcag, color-blindness-simulator, color-picker, apca

### Listing B: the web tools

**Name**
Accessibility.build

**Website**
https://accessibility.build/tools

**Short description**
Free and low-cost web accessibility tools: URL auditor, contrast checkers, alt text, PDF and document checks.

**Description**
Accessibility.build is a set of web accessibility tools built around WCAG 2.2. The URL auditor runs axe-core plus checks automated scanners usually skip: keyboard focus, reflow at 320 px, text spacing and reduced motion. Other tools check color contrast (including dark mode and text over images), alt text, headings, focus order, target size, PDFs and Word or PowerPoint files, and generate or check accessibility statements.

Many tools have free daily tries without an account. New accounts get 100 free credits; after that, AI-powered tools use one-time credit packs with no subscription. The site also publishes WCAG 2.2 and 3.0 references, implementation guides and research on accessibility law.

**License / pricing**
Freemium

**Platforms**
Online (web)

**Alternative to**
WAVE, axe DevTools, Lighthouse, Accessibility Insights, Siteimprove

**Tags**
accessibility, wcag, accessibility-testing, ada-compliance, contrast-checker, alt-text

---

## 3. Crunchbase (organisation profile)

Crunchbase moderates new organisation profiles, so the facts must match the website exactly.

**Organisation name**
Accessibility.build

**Legal name**
Accessibility Build

**Website**
https://accessibility.build

**Short description** (100 max)
Web accessibility tools, WCAG guidance, audits and courses for teams building accessible products.

**Full description**
Accessibility.build helps developers, designers and organisations meet WCAG 2.2. It offers self-serve testing tools (a URL auditor, contrast and alt text checkers, document and PDF checks), a free macOS contrast app on the Mac App Store, WCAG 2.2 and 3.0 reference material, and original research on accessibility law and compliance.

Alongside the tools, it provides professional accessibility audits, remediation support, PDF remediation, design reviews and training, plus paid online courses. The practice is founder-led by Khushwant Parihar, a CPACC-certified accessibility professional, and operated by Accessibility Build, a partnership firm registered as a micro enterprise in India.

**Founded**
2023

**Headquarters**
Bengaluru, Karnataka, India

**Company type**
For profit, private

**Operating status**
Active

**Employees**
1 to 10

**Industries**
Software, Web Development, Accessibility, Information Technology, E-Learning

**Founders**
Khushwant Parihar (link the founder's Crunchbase person profile, which you create alongside this one)

**Contact email**
contact@accessibility.build

**Social**
- LinkedIn: https://linkedin.com/company/accessibilitybuild
- GitHub: https://github.com/accessibility-build

Leave funding blank: no rounds have been raised.

---

## 4. Clutch (service provider profile)

Clutch ranks agencies largely on verified client reviews, which Clutch collects by phone or form from the client. The profile alone gives the link; reviews decide visibility. Ask two or three past audit clients to review once the profile is live.

**Company name**
Accessibility.build

**Website**
https://accessibility.build/services

**Tagline** (short)
Founder-led WCAG 2.2 accessibility audits and remediation

**Description**
Accessibility.build is an independent accessibility practice led by Khushwant Parihar, a CPACC-certified accessibility professional. We test websites, web apps and documents against WCAG 2.2 AA with manual testing using keyboards and screen readers, backed by automated checks, and we deliver findings developers can act on: the exact element, why it fails, which success criterion it breaks and how to fix it.

Our services cover accessibility audits, remediation support, design reviews, PDF remediation to PDF/UA, compliance documentation such as accessibility statements and VPATs, user testing and team training. We also run market-specific audits for the European Accessibility Act, Ontario's AODA and SEBI requirements in India.

Prices are published: audits start at $950, PDF remediation is priced per page, and every engagement has a fixed scope agreed before work starts.

**Minimum project size**
$1,000+

**Average hourly rate**
Leave blank or choose "Undisclosed": the practice prices by package, not by the hour.

**Employees**
Pick the band that matches reality (Freelancer or 2 to 9). Clutch checks this against LinkedIn.

**Founded**
2023

**Location**
Bengaluru, India

**Service lines (with % of work, adjust to reality)**
- Web accessibility audits / UX consulting: 50%
- Remediation and development support: 20%
- Document (PDF) remediation: 15%
- Training: 10%
- Design review: 5%

**Focus areas / industries**
E-commerce, government, financial services, education, SaaS

**Portfolio ideas**
Clutch allows portfolio items without naming clients. Use anonymised audits ("UK fashion retailer, 40-page WCAG 2.2 AA audit") or your public research (the Fortune 100 and government PDF studies) as evidence of method.
