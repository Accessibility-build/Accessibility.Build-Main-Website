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

// Every factual claim below was checked against these primary sources (opened 28 Dec 2026).
// The claim-by-claim ledger is kept outside the repo (facts/bills-post.md in the build scratchpad).
// - govinfo Bill Status bulk XML (BILLSTATUS-119<bill>.xml) for each bill: number, titles, sponsor,
//   cosponsors, committees, every action and the latest action. The Congress.gov API (api.congress.gov)
//   returned the same latest action for the nine bills in the main list.
// - govinfo bill texts (BILLS-119...): H.R. 3417 IH, S. 3974 IS, H.R. 9539 IH, H.R. 7328 IH, H.R. 8396 IH,
//   H.R. 6453 IH, H.R. 8327 IH, S. 4322 IS, H.R. 10700 IH, H.R. 5605 IH, H.R. 3416 IH, H.R. 1147 EH,
//   S. 1383 EAH (the House amendment that replaced its text).
// - House Judiciary Committee markup page for 26 March 2026 and its posted substitute for H.R. 6453;
//   Congressional Record Daily Digest, 26 March 2026, page D344 (ordered reported, as amended).
// - Congressional Record, 19 Dec 2026, pages S6853 to S6854 (Senate order: pro forma sessions only,
//   sine die at 11:45 a.m. on 3 January 2027, convene at 12 noon).
// - 20th Amendment text (National Archives). CRS reports R42843 (19 Nov 2025 version) and R42977 (19 July 2016).
// - Federal Register 91 FR 20902 (2026-07663) and 91 FR 25496 (2026-09266); a Federal Register API search
//   found no later document amending 28 CFR part 35, and none touching the web dates in 45 CFR part 84.
// - CourtListener docket for NFB v. DOJ, No. 1:26-cv-02007 (D. Md.): entries 1 to 20, last filing 25 Nov 2026.
// Earlier-Congress bills come from a govinfo title search of the Congressional Bills collection.
// Congress.gov pages themselves block automated requests, so the Sources section links govinfo.
// No prediction is made about the 120th Congress. Not legal advice.
export default {
  slug: 'federal-accessibility-bills-expire-119th-congress',
  authorId: 'author-accessibility-build-team',
  title: 'Federal Web Accessibility Bills Lapse on 3 January 2027: Where Each One Stands',
  excerpt:
    'The web and digital accessibility bills of the 119th Congress lapse on 3 January 2027. A bill-by-bill list, how far each got, and the deadlines that stay.',
  publishedAt: '2026-12-28T10:15:00.000Z',
  categoryTitles: ['Legal & Compliance', 'Industry News'],
  seo: {
    metaTitle: 'Federal Accessibility Bills Expire on 3 January 2027',
    metaDescription:
      'The 119th Congress ends on 3 January 2027 and its web accessibility bills lapse. A bill-by-bill list, how far each got, and the deadlines that stay in force.',
    keywords: [
      '119th Congress accessibility bills',
      'Websites and Software Applications Accessibility Act',
      'Online Accessibility Act H.R. 9539',
      'ADA notice and cure bill',
      'ACCESS Act of 2026',
      'ADA 30 Days to Comply Act',
      'Communications, Video, and Technology Accessibility Act',
      'federal web accessibility legislation',
      'Title II web rule deadline 2027',
    ],
  },
  body: [
    p(
      span(
        'The 119th Congress ends on Sunday 3 January 2027. As of 28 December 2026, none of the website, app and digital accessibility bills listed below has become law, and each of them lapses when the Congress ends.'
      )
    ),
    {
      _type: 'block',
      style: 'normal',
      markDefs: [{ _key: 'i1', _type: 'link', href: '/compliance/deadlines' }],
      children: [
        span(
          'Below: the list, how far each bill got, and what lapsing means. The Title II and Section 504 web deadlines are not affected. They are regulations already in force, and they stay on our '
        ),
        span('compliance deadlines calendar', ['i1']),
        span(' whatever Congress does.'),
      ],
    },
    p(
      span('How we checked: ', ['strong']),
      span(
        'every number, sponsor, date and action comes from the Government Publishing Office’s bill status data and bill texts on govinfo, read on 28 December 2026. We list bills mainly about the accessibility of websites, apps, software or electronic communications, plus the ADA notice bills. Not legal advice.'
      )
    ),

    h2('When the 119th Congress ends'),
    p(
      span(
        'The 20th Amendment ends the terms of Senators and Representatives at noon on 3 January. It has Congress meet at noon the same day unless a law appoints a different day.'
      )
    ),
    p(
      span(
        'On 19 December 2026 the Senate agreed by unanimous consent to hold only pro forma sessions, with no business conducted, until it adjourns sine die at 11:45 a.m. on Sunday 3 January. It convenes again at 12 noon that day to swear in newly elected Senators.'
      )
    ),

    h2('What lapsing means'),
    p(
      span(
        'A bill can become law only if it is enacted during the two-year Congress in which it was introduced. In the words of the Congressional Research Service, “legislative business dies” with the final adjournment of a Congress’s last session. A sponsor who wants to try again has to introduce a new bill in the 120th Congress, where it gets a new number and starts again with referral to a committee.'
      )
    ),
    p(span('So 3 January is a constitutional date, not a compliance deadline. Nothing new is required of anyone that day.')),

    h2('The bills, one by one'),
    p(
      span(
        'Of the nine numbered bills in the main list, eight never moved past referral to committee, one was approved by a committee, and none reached the floor of either chamber. Unless we say otherwise, each was referred on the day it was introduced and has had no action since.'
      )
    ),
    term(
      'H.R. 3417, Websites and Software Applications Accessibility Act of 2025.',
      ' Rep. Pete Sessions (R-TX), with Rep. Steny Hoyer (D-MD). Introduced 14 May 2025; 11 cosponsors. Referred to House Education and Workforce, and Judiciary. The Justice Department and the Equal Employment Opportunity Commission would have to issue final web and application accessibility rules within 24 months. Individuals could sue without first exhausting administrative remedies.'
    ),
    term(
      'S. 3974, Websites and Software Applications Accessibility Act of 2026.',
      ' Sen. Tammy Duckworth (D-IL), with Sens. Edward Markey and Elizabeth Warren (both D-MA). Introduced 3 March 2026. Referred to Senate Health, Education, Labor, and Pensions. The record lists it as related to H.R. 3417.'
    ),
    term(
      'H.R. 9539, Online Accessibility Act.',
      ' Rep. Mark Alford (R-MO), with Rep. J. Luis Correa (D-CA). Introduced 30 June 2026. Referred to House Energy and Commerce. It would add an ADA title for consumer facing websites and mobile apps. Substantial compliance with WCAG 2.0 Level A and AA, or a later version, would count as compliance. A lawsuit could follow only after notice, 60 days to fix the problem and a Justice Department complaint.'
    ),
    term(
      'H.R. 7328, Protecting Small Businesses from Predatory Website Lawsuits Act.',
      ' Rep. Sam Graves (R-MO). Introduced 3 February 2026; 4 cosponsors. Referred to House Energy and Commerce. It would bar a lawsuit over a consumer facing website or app until the owner has had notice and 180 days to fix it, and the Justice Department has had up to 360 days to investigate a complaint.'
    ),
    term(
      'H.R. 8396, ACCESS Act of 2026.',
      ' Rep. Ken Calvert (R-CA). Introduced 21 April 2026; 3 cosponsors. Referred to House Judiciary. A notice and cure bill that covers websites and mobile apps as well as buildings. The owner would get 60 days to answer a written notice with a plan, then 60 more to remove the barrier or make substantial progress.'
    ),
    term(
      'H.R. 6453, ADA 30 Days to Comply Act.',
      ' Rep. Michael Lawler (R-NY), with Rep. Correa. Introduced 4 December 2025; 3 cosponsors. The only bill in this main list to get a committee vote: on 26 March 2026 the House Judiciary Committee ordered it reported, as amended, by 16 votes to 8. No later action is recorded. Its text, as introduced and in the substitute posted for that meeting, covers architectural barriers and does not mention websites.'
    ),
    term(
      'H.R. 8327 and S. 4322, Communications, Video, and Technology Accessibility Act of 2026.',
      ' Rep. Debbie Dingell (D-MI), with Rep. Brian Fitzpatrick (R-PA), and Sen. Edward Markey (D-MA), with Sen. Ben Ray Luján (D-NM). Both introduced 16 April 2026. Referred to House Energy and Commerce, and Senate Commerce, Science, and Transportation. The record lists them as identical. They would update the 21st Century Communications and Video Accessibility Act of 2010, including captions and audio description for online video.'
    ),
    term(
      'H.R. 10700, Accessible Voting Act of 2026.',
      ' Rep. Mary Gay Scanlon (D-PA). Introduced 1 October 2026; 3 cosponsors. Referred to House Administration. Among other things, each State would have to keep an accessible election website meeting at least WCAG 2.0 Level AA or successor guidelines.'
    ),
    p(
      span(
        'Three narrower bills touch digital accessibility too. H.R. 5605, the Medical Device Nonvisual Accessibility Act of 2025 (Rep. Janice Schakowsky, D-IL, 27 cosponsors), would set nonvisual accessibility standards for certain medical devices with digital interfaces. H.R. 3416, the Accessibility Constituent Communication Act of 2025 (Rep. Sessions), would have public bodies that administer federally funded benefits provide documents to blind or visually impaired recipients in an accessible format such as Braille, large print, audio or tagged PDF.'
      )
    ),
    p(
      span(
        'The third, H.R. 1147, the Veterans Accessibility Advisory Committee Act of 2025 (Rep. David Valadao, R-CA), is the only one of these bills to pass a chamber: the House, by voice vote, on 19 May 2025. Its advisory committee would cover the accessibility of the Department of Veterans Affairs’ electronic information. The Senate passed its own version, S. 1383, on 18 December 2025. The House returned that bill on 11 February 2026 with its text replaced by an elections bill.'
      )
    ),
    p(
      span(
        'We found no bill in this Congress that would amend Section 508 of the Rehabilitation Act itself. The Section 508 Refresh Act of 2024 (S. 4766, 118th Congress) has not been reintroduced under that title.'
      )
    ),

    h2('Most of these titles are not new'),
    p(span('A lapsed bill can be filed again. Most of these short titles have appeared before, according to govinfo’s archive of bill texts:')),
    plainBullet('Websites and Software Applications Accessibility Act: 117th Congress (S. 4998, H.R. 9021) and 118th (S. 2984, H.R. 5813).'),
    plainBullet('Online Accessibility Act: 116th Congress (H.R. 8478) and 117th (H.R. 1100).'),
    plainBullet('Communications, Video, and Technology Accessibility Act: 117th Congress (S. 5121, H.R. 9333) and 118th (S. 2494, H.R. 4858).'),
    plainBullet('ADA 30 Days to Comply Act: 118th Congress (H.R. 7668).'),
    plainBullet('ACCESS Act: back to the 112th Congress (H.R. 3356, 2011), with “Stores and Services” in the title where the 2026 bill has “Stores and Sites”.'),
    plainBullet('Accessible Voting Act: 116th, 117th and 118th Congresses.'),
    p(span('That is history, not a forecast. We make no prediction about the 120th Congress.')),

    h2('What does not lapse'),
    p(span('Regulations already in force do not depend on any pending bill. These dates stay as they are:')),
    term(
      'ADA Title II (state and local government):',
      ' 26 April 2027 for entities with a total population of 50,000 or more, and 26 April 2028 for smaller entities and special district governments, under the Justice Department’s interim final rule at 91 FR 20902.'
    ),
    term(
      'Section 504 (recipients of HHS funding):',
      ' 11 May 2027 for recipients with 15 or more employees, and 10 May 2028 for smaller recipients, under the HHS interim final rule at 91 FR 25496.'
    ),
    {
      _type: 'block',
      style: 'normal',
      markDefs: [
        { _key: 'i2', _type: 'link', href: '/compliance/title-ii' },
        { _key: 'i3', _type: 'link', href: '/blog/nfb-v-doj-title-ii-deadline-extension-lawsuit' },
      ],
      children: [
        span(
          'We found no later Federal Register document changing either set of dates as of 28 December 2026. Both interim rules are being challenged in NFB v. DOJ (D. Md. No. 1:26-cv-02007), where summary judgment briefing is under way. CourtListener’s copy of the docket, checked on 28 December, shows no decision on that motion, and its latest entries are dated 25 November 2026. See our '
        ),
        span('Title II hub', ['i2']),
        span(' and our '),
        span('post on the lawsuit', ['i3']),
        span('.'),
      ],
    },
    {
      _type: 'block',
      style: 'normal',
      markDefs: [
        { _key: 'i4', _type: 'link', href: '/compliance/ada' },
        { _key: 'i5', _type: 'link', href: '/research/accessibility-laws' },
      ],
      children: [
        span('Existing statutes are untouched too. None of these bills was enacted, so none of them changes the ADA, Section 504 or Section 508. See our '),
        span('ADA compliance page', ['i4']),
        span(' and, for state laws, our '),
        span('accessibility laws tracker', ['i5']),
        span('.'),
      ],
    },

    h2('What to watch in January 2027'),
    plainBullet('Reintroductions. Bill numbers start again in a new Congress, so search by title and sponsor.'),
    plainBullet('26 April 2027. The first Title II date arrives less than four months into the new Congress.'),
    linkBullet('/compliance/deadlines', 'l1', 'Keep every date in one place with our ', 'compliance deadlines calendar', '.'),
    linkBullet('/research/accessibility-lawsuits', 'l2', 'Follow litigation under the law as it stands in our ', 'accessibility lawsuit tracker', '.'),
    linkBullet('/blog/midterms-2026-ada-website-enforcement-outlook', 'l3', 'For the enforcement picture, read our earlier post on ', 'the midterms and ADA website risk', '.'),

    h2('Sources'),
    sourceLink('https://www.archives.gov/founding-docs/amendments-11-27', 's1', 'National Archives: The Constitution, Amendments 11 to 27 (20th Amendment, sections 1 and 2)'),
    sourceLink('https://www.govinfo.gov/content/pkg/CREC-2026-12-19/html/CREC-2026-12-19-pt1-PgS6853-2.htm', 's2', 'Congressional Record (govinfo): Orders for Monday, December 21, 2026, through Sunday, January 3, 2027, 172 Cong. Rec. S6853 (19 December 2026)'),
    sourceLink('https://www.congress.gov/crs_external_products/R/HTML/R42843.html', 's3', 'Congressional Research Service: Introduction to the Legislative Process in the U.S. Congress, R42843 (version of 19 November 2025)'),
    sourceLink('https://www.congress.gov/crs_external_products/R/HTML/R42977.html', 's4', 'Congressional Research Service: Sessions, Adjournments, and Recesses of Congress, R42977 (updated 19 July 2016)'),
    sourceLink('https://www.govinfo.gov/bulkdata/BILLSTATUS/119', 's5', 'govinfo: Bill Status bulk data for the 119th Congress (sponsors, cosponsors, referrals and actions for every bill above, read 28 December 2026)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr3417ih/html/BILLS-119hr3417ih.htm', 's6', 'govinfo: H.R. 3417, Websites and Software Applications Accessibility Act of 2025 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119s3974is/html/BILLS-119s3974is.htm', 's7', 'govinfo: S. 3974, Websites and Software Applications Accessibility Act of 2026 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr9539ih/html/BILLS-119hr9539ih.htm', 's8', 'govinfo: H.R. 9539, Online Accessibility Act (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr7328ih/html/BILLS-119hr7328ih.htm', 's9', 'govinfo: H.R. 7328, Protecting Small Businesses from Predatory Website Lawsuits Act (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr8396ih/html/BILLS-119hr8396ih.htm', 's10', 'govinfo: H.R. 8396, ACCESS Act of 2026 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr6453ih/html/BILLS-119hr6453ih.htm', 's11', 'govinfo: H.R. 6453, ADA 30 Days to Comply Act (introduced text)'),
    sourceLink('https://judiciary.house.gov/committee-activity/markups/markup-hr-8065-hr-8037-hr-1468-hr-7730-and-more', 's12', 'House Judiciary Committee: markup of 26 March 2026, with the substitute text for H.R. 6453'),
    sourceLink('https://www.govinfo.gov/content/pkg/CREC-2026-03-26/html/CREC-2026-03-26-pt1-PgD344.htm', 's13', 'Congressional Record (govinfo): Daily Digest, House committee meetings, page D344 (26 March 2026)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr8327ih/html/BILLS-119hr8327ih.htm', 's14', 'govinfo: H.R. 8327, Communications, Video, and Technology Accessibility Act of 2026 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119s4322is/html/BILLS-119s4322is.htm', 's15', 'govinfo: S. 4322, Communications, Video, and Technology Accessibility Act of 2026 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr10700ih/html/BILLS-119hr10700ih.htm', 's16', 'govinfo: H.R. 10700, Accessible Voting Act of 2026 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr5605ih/html/BILLS-119hr5605ih.htm', 's17', 'govinfo: H.R. 5605, Medical Device Nonvisual Accessibility Act of 2025 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr3416ih/html/BILLS-119hr3416ih.htm', 's18', 'govinfo: H.R. 3416, Accessibility Constituent Communication Act of 2025 (introduced text)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119hr1147eh/html/BILLS-119hr1147eh.htm', 's19', 'govinfo: H.R. 1147, Veterans Accessibility Advisory Committee Act of 2025 (text as passed by the House)'),
    sourceLink('https://www.govinfo.gov/content/pkg/BILLS-119s1383eah/html/BILLS-119s1383eah.htm', 's20', 'govinfo: S. 1383, House amendment of 11 February 2026'),
    sourceLink('https://www.govinfo.gov/app/collection/BILLS', 's21', 'govinfo: Congressional Bills collection, searched by short title for earlier Congresses'),
    sourceLink('https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web', 's22', 'Federal Register: DOJ interim final rule extending the Title II web and mobile app compliance dates, 91 FR 20902 (20 April 2026)'),
    sourceLink('https://www.federalregister.gov/documents/2026/05/11/2026-09266/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web', 's23', 'Federal Register: HHS interim final rule extending the Section 504 web and mobile app compliance dates, 91 FR 25496 (11 May 2026)'),
    sourceLink('https://www.courtlistener.com/docket/73378158/national-federation-of-the-blind-v-department-of-justice/', 's24', 'CourtListener (RECAP): National Federation of the Blind v. Department of Justice, No. 1:26-cv-02007 (D. Md.), docket entries 1 to 20 (viewed 28 December 2026)'),
  ],
}
