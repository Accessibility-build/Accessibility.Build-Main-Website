import Link from "next/link"
import { GuideShell, GuideTable, guideMetadata } from "@/components/guides/guide-shell"
import type { FaqItem } from "@/components/seo/faq-section"

// Researched 2 December 2026. Sources are listed at the end of the page. Facts to recheck
// when this page is next reviewed: no EAA fine on a business yet (28 Nov 2026), Carrefour daily penalty from about 4 Dec 2026, EN 301 549 V4.1.1 Official Journal citation (expected 16 Dec 2026), Netherlands and Belgium penalty rows.

const route = "/guides/eaa-complaint-notice"
const title = "EAA Complaint or Regulator Notice? What to Do Next"
const description =
  "Got a European Accessibility Act complaint or a letter from a regulator? What it means, your first 7 days, who enforces it, and how to respond."
const datePublished = "2026-12-02"

export const metadata = guideMetadata({
  route,
  title,
  description,
  datePublished,
  keywords: [
    "european accessibility act complaint",
    "eaa complaint",
    "eaa notice",
    "eaa enforcement",
    "market surveillance authority accessibility",
    "eaa corrective action",
    "eaa penalties",
    "bfsg markt\u00fcberwachung",
    "eaa ireland ccpc",
    "eaa disproportionate burden"
  ],
})

const faqs: FaqItem[] = [
  {
    "question": "Can I be fined straight away?",
    "answer": "In the laws we read for Germany, Ireland, Italy, Denmark and Sweden, the authority's first measure is an order to fix the problem within a deadline. Fines are set separately by each national law. As of 28 November 2026 we found no business fined by a regulator under an EAA law."
  },
  {
    "question": "Does the EAA apply if my business is outside the EU?",
    "answer": "Yes, for what you sell into the EU. It covers products placed on the EU market and in-scope services provided to EU consumers, wherever the business is based."
  },
  {
    "question": "Can a customer take us to court?",
    "answer": "Member States must let consumers act before the courts or administrative bodies, with organisations able to support them (Article 29). Ireland gives consumers a Circuit Court route, and French associations have already brought claims against large retailers."
  },
  {
    "question": "What accessibility information will an authority look for?",
    "answer": "Annex V information describing the service, how it works and how it meets the requirements, available in written and oral form, accessibly, for as long as the service runs (Article 13(2)). Most businesses publish it as an accessibility statement linked from their terms."
  },
  {
    "question": "Which standard should we test against?",
    "answer": "EN 301 549, whose web chapter includes WCAG at Level AA. Only a version cited in the Official Journal under the EAA gives a presumption of conformity. Check the current status on our EN 301 549 page."
  },
  {
    "question": "We are a microenterprise. Can we ignore the letter?",
    "answer": "No. Reply and show the headcount and the turnover or balance sheet figures that put you under the thresholds. The exemption covers services only."
  }
]

const sections = [
  {
    "id": "short-answer",
    "title": "Short answer"
  },
  {
    "id": "who-might-contact-you-and-what-it-means",
    "title": "Who might contact you, and what it means"
  },
  {
    "id": "your-first-7-days",
    "title": "Your first 7 days"
  },
  {
    "id": "responding-to-an-authority",
    "title": "Responding to an authority"
  },
  {
    "id": "what-an-authority-can-do",
    "title": "What an authority can do"
  },
  {
    "id": "who-enforces-the-eaa-in-the-main-markets",
    "title": "Who enforces the EAA in the main markets"
  },
  {
    "id": "mistakes-that-make-it-worse",
    "title": "Mistakes that make it worse"
  },
  {
    "id": "where-an-audit-helps",
    "title": "Where an audit helps"
  }
]

export default function EaaComplaintNoticePage() {
  return (
    <GuideShell
      route={route}
      crumb="EAA complaint or notice"
      badge="Law and litigation"
      title={title}
      h1="Got a European Accessibility Act complaint or regulator notice? What to do next"
      description={description}
      datePublished={datePublished}
      sections={sections}
      faqs={faqs}
      relatedContent="european accessibility act eaa penalties enforcement market surveillance en 301 549 accessibility statement overlays eu uk law demand letter"
      intro={
        <>
<p>A customer says they could not use your checkout with a screen reader. A disability organisation writes to say your app breaks the European Accessibility Act. Or a letter arrives from a national authority asking how your service meets the accessibility requirements. Each of these is a different level of risk, and each needs a different response.</p>
<p className="mt-4">The EAA is built around putting things right. In the national laws we read, an authority that finds a problem must first tell you what is wrong and give you time to fix it. Bans and penalties come later, for businesses that do not act. This guide covers who might contact you, your first seven days, how to answer an authority, and who enforces the Act in the main EU markets.</p>
<p className="mt-4">This is general information, not legal advice. Speak to a lawyer who knows the transposing law in the country concerned.</p>
        </>
      }
    >
<h2 id="short-answer">Short answer</h2>
<ul><li><strong>Do not ignore it.</strong> Authorities must follow up complaints about services (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 23(1)(b)</a>), so an unanswered customer can become an authority case.</li><li><strong>Work out which country&rsquo;s law applies.</strong> Each Member State enforces its own transposing law, with its own authority, deadlines and penalties.</li><li><strong>Gather your evidence:</strong> your accessibility information (Annex V), audits, any disproportionate burden assessment, and your log of complaints and fixes.</li><li><strong>Answer an authority on time, in writing,</strong> with a dated corrective action plan. Cooperation is a legal duty (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 13(5)</a>).</li><li><strong>Fix the pattern, not just the one barrier.</strong> Authorities check that corrective action was taken (Article 23(1)(c)).</li></ul>
<h2 id="who-might-contact-you-and-what-it-means">Who might contact you, and what it means</h2>
<h3 id="a-customer">A customer</h3>
<p>A complaint by email, chat or support ticket is not a legal claim, but it can become one:</p>
<ul><li>The customer can report you. In France, the DGCCRF points consumers to its SignalConso service (<a href="https://handicap.gouv.fr/sites/handicap/files/2025-07/Fiche-conso-DGCCRF.pdf" rel="noopener">DGCCRF consumer sheet</a>). In Germany, a consumer who cannot use a product or service can require the authority to open proceedings (<a href="https://www.gesetze-im-internet.de/bfsg/__32.html" rel="noopener">BFSG section 32</a>).</li><li>In Poland, a consumer accessibility complaint to the business has a legal deadline. You must reply within 30 days, or 60 days in complex cases if you tell the customer why. If you miss the deadline, the complaint is treated as accepted, and you must meet the customer&rsquo;s request within six months (<a href="https://api.sejm.gov.pl/eli/acts/DU/2024/731/text.html" rel="noopener">Polish act, Dz.U. 2024 poz. 731, article 37</a>).</li></ul>
<p>Treat every accessibility complaint as a future authority file: reply, log it, fix it.</p>
<h3 id="a-consumer-or-disability-organisation">A consumer or disability organisation</h3>
<p>Article 29(2) of the Directive lets public bodies and associations with a legitimate interest act for, or in support of, a consumer, with that person&rsquo;s approval. Some national laws go further:</p>
<ul><li>In Germany, recognised disability associations and qualified consumer bodies can ask the authority to act in their own right, and can challenge its decision in the administrative courts (<a href="https://www.gesetze-im-internet.de/bfsg/__33.html" rel="noopener">BFSG sections 32 and 33</a>). They can also start mediation with the federal conciliation body (<a href="https://www.gesetze-im-internet.de/bfsg/__34.html" rel="noopener">section 34</a>).</li><li>In Spain, consumers, public bodies and disability organisations with a legitimate interest can go to administrative bodies and the courts (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022" rel="noopener">Ley 11/2023, article 29(2)</a>).</li><li>In Ireland, a consumer can ask the Circuit Court to order compliance, supported by an organisation with a legitimate interest (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">S.I. No. 636 of 2023, regulation 30</a>).</li></ul>
<p>This is already happening. On 4 June 2026 the Tribunal judiciaire de Caen, in an interim order sought by two associations, ordered Carrefour France to comply under a penalty of EUR 500 per day starting six months later, and to pay EUR 10,000 in provisional damages and EUR 3,000 in costs (<a href="https://www.interetaagir.org/wp-content/uploads/2026/06/TJ-de-Caen-ord.-4-juin-2026_API-DV-et-DROIT-PLURIEL-c.-CARREFOUR.pdf" rel="noopener">order</a>). On 5 May 2026 a Lille court refused interim relief in a similar claim against Auchan E-Commerce France, without ruling on the merits (<a href="https://www.courdecassation.fr/decision/69fb8571cdc6046d47d58979" rel="noopener">order</a>).</p>
<h3 id="a-national-authority">A national authority</h3>
<p>Under Article 23(1), service authorities check compliance (including any disproportionate burden assessment), follow up complaints and verify corrective action. Products fall under the general EU market surveillance rules (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 19</a> and <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019R1020" rel="noopener">Regulation (EU) 2019/1020</a>).</p>
<p>A first letter is usually one of these:</p>
<ul><li><strong>A request for information.</strong> You must provide what is needed to show conformity on a reasoned request (Article 13(5) for services, Article 7(9) for products).</li><li><strong>A notice of a proposed order.</strong> In Ireland, the authority must tell you what it proposes and why, and you have 14 days to send written representations (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">regulation 27</a>).</li><li><strong>An order to put things right within a deadline.</strong> This is the standard first measure in the laws we read for Germany, Ireland, Italy, Denmark and Sweden (see below).</li></ul>
<p>Authorities also check without a complaint. Germany&rsquo;s BFSG requires spot checks of services on a sampling basis (<a href="https://www.gesetze-im-internet.de/bfsg/__28.html" rel="noopener">section 28(2)</a>). The Dutch regulator ACM reported in March 2026 that 61% of the largest Dutch online stores were not digitally accessible (<a href="https://www.acm.nl/en/publications/acm-majority-large-online-stores-are-not-accessible-customers-disabilities" rel="noopener">ACM</a>).</p>
<p>Before replying, confirm the letter is genuine using contact details from the authority&rsquo;s own website.</p>
<h2 id="your-first-7-days">Your first 7 days</h2>
<ol><li><strong>Note the deadline and the law.</strong> Irish deadlines can be as short as 14 days for representations or an appeal.</li><li><strong>Tell your lawyer and, if relevant, your insurer.</strong> Use someone who knows the law of the country concerned.</li><li><strong>Preserve the evidence.</strong> Save the letter and dated copies of the pages, screens or documents it names. Do not take pages down.</li><li><strong>Check your accessibility information.</strong> Service providers must publish information in line with Annex V on how the service meets the requirements, in written and oral form and accessibly (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 13(2)</a>). It is the easiest thing to check from outside. Germany treats missing or incomplete information as a breach of its own, &quot;formal non-conformity&quot; (<a href="https://www.gesetze-im-internet.de/bfsg/__30.html" rel="noopener">BFSG section 30</a>).</li><li><strong>Collect your compliance file:</strong> audits, your statement and its history, any Article 14 assessment, your complaint log and your dated fix backlog.</li><li><strong>Reproduce the barrier</strong> with a keyboard and a screen reader. If it fails, fix it or offer a working alternative meanwhile.</li><li><strong>Reply to the customer.</strong> Acknowledge the problem and say what you are doing. In Poland the 30-day clock is already running.</li></ol>
<p>If you find a real non-conformity, a service provider must also take corrective measures and immediately inform the authorities of every Member State where the service is provided (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 13(4)</a>; Article 7(8) for products). Ask your lawyer how this applies before you write to anyone.</p>
<h2 id="responding-to-an-authority">Responding to an authority</h2>
<p><strong>Cooperate.</strong> In Ireland it is an offence for a service provider not to cooperate, or to give the authority false or misleading information (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">regulation 32(1) and (5)</a>).</p>
<p><strong>Meet the deadline, or ask in writing for more time before it passes.</strong></p>
<p><strong>Send evidence, not promises:</strong> test results, dated screenshots, your current statement and tickets showing what is fixed.</p>
<p><strong>Give a corrective action plan.</strong> List each barrier, the fix, the owner and a date. Put anything that blocks a purchase, booking, payment or sign-in first.</p>
<p><strong>Confirm when you finish.</strong> In Ireland you must confirm compliance in writing no later than 7 days after the period in the order ends (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">regulation 27(7)</a>).</p>
<p><strong>Know your appeal route.</strong> In Ireland an order can be appealed to the District Court within 14 days, though an appeal does not suspend it unless the court says so (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">regulation 28</a>).</p>
<h2 id="what-an-authority-can-do">What an authority can do</h2>
<p>Penalties must be &quot;effective, proportionate and dissuasive&quot;, come with effective remedial action, and reflect the seriousness of the breach and the number of products, services and people affected (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 30</a>). National laws usually run: order to fix, then a ban, with fines alongside.</p>
<ul><li><strong>Germany:</strong> a reasonable deadline to fix; then a second demand with a warning; then an order to stop offering the service until you prove conformity (<a href="https://www.gesetze-im-internet.de/bfsg/__29.html" rel="noopener">BFSG section 29</a>).</li><li><strong>Italy:</strong> AgID sets a proportionate deadline, then can order the service taken offline or the app withdrawn from the store (<a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82~art21" rel="noopener">D.Lgs. 82/2022, article 21</a>).</li><li><strong>Denmark:</strong> an order to fix within a deadline, then an order to stop selling or offering it (<a href="https://www.retsinformation.dk/eli/lta/2022/801" rel="noopener">Lov nr 801 af 07/06/2022, section 49</a>).</li><li><strong>Sweden:</strong> a request to fix within a set time, then an injunction that can carry a conditional fine (<a href="https://data.riksdagen.se/dokument/sfs-2023-254.text" rel="noopener">Lag (2023:254), sections 32 to 35</a>).</li><li><strong>Ireland:</strong> missing an order&rsquo;s deadline is a criminal offence, and directors and managers can be liable too (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">regulations 32(3) and 33</a>).</li><li><strong>Products:</strong> without timely corrective action, authorities must restrict, prohibit or withdraw the product (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 20(4)</a>).</li></ul>
<p>As of 28 November 2026 we found no fine issued to a business by a national regulator under an EAA law. That means none was found, not that none exists. See the <Link href="/research/eaa-penalties">EAA penalties register</Link> for every country.</p>
<h2 id="who-enforces-the-eaa-in-the-main-markets">Who enforces the EAA in the main markets</h2>
<p>Most countries split enforcement by sector. The table names the authority for e-commerce and, where different, products. Penalties are for the main route; several countries have more.</p>
<GuideTable caption="EAA authorities, laws and maximum penalties by country">
<thead><tr>
<th scope="col">Country</th>
<th scope="col">Authority for e-commerce (and products)</th>
<th scope="col">Transposing law</th>
<th scope="col">Maximum penalty stated</th>
<th scope="col">Status</th>
</tr></thead><tbody>
<tr><td>Ireland</td><td>CCPC for e-commerce and products; ComReg, Coimisiún na Meán, Central Bank, NTA and IAA for their sectors. The National Disability Authority advises but does not enforce (<a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">reg. 4</a>)</td><td><a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener">S.I. No. 636 of 2023</a></td><td>Criminal: class A fine (EUR 5,000) and/or 6 months on summary conviction; EUR 60,000 and/or 18 months on indictment (reg. 32(6))</td><td>Verified</td></tr>
<tr><td>Germany</td><td>Marktüberwachungsstelle der Länder für die Barrierefreiheit von Produkten und Dienstleistungen (MLBF), Magdeburg, for all 16 states (<a href="https://presse.sachsen-anhalt.de/ministerium-fur-arbeit-soziales-gesundheit-und-gleichstellung/2026/06/01/zugang-zu-modernen-produkten-und-dienstleistungen-fuer-alle-neue-marktueberwachungsbehoerde-in-magdeburg-formiert-sich" rel="noopener">Saxony-Anhalt ministry</a>)</td><td><a href="https://www.gesetze-im-internet.de/bfsg/" rel="noopener">BFSG</a></td><td>EUR 100,000 for non-compliant products or services; EUR 10,000 for other breaches (<a href="https://www.gesetze-im-internet.de/bfsg/__37.html" rel="noopener">section 37</a>)</td><td>Verified</td></tr>
<tr><td>France</td><td>DGCCRF, in coordination with ARCOM, ARCEP, Banque de France, ACPR and AMF (<a href="https://handicap.gouv.fr/sites/handicap/files/2025-07/Fiche-conso-DGCCRF.pdf" rel="noopener">government information sheet</a>)</td><td>Code de la consommation art. L.412-13, Décret 2023-931</td><td>5th class contravention: EUR 7,500 per offence for a company, EUR 15,000 on repeat (our calculation from <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048180406/" rel="noopener">R.451-4</a> and the Penal Code)</td><td>Verified (figure derived)</td></tr>
<tr><td>Netherlands</td><td>ACM for e-commerce; AFM for financial e-commerce; products under the Warenwet (<a href="https://zoek.officielebekendmakingen.nl/stb-2024-87.html" rel="noopener">Stb. 2024, 87</a>)</td><td><a href="https://wetten.overheid.nl/BWBR0049571/" rel="noopener">Implementatiewet, BWBR0049571</a></td><td>Products: EUR 110,000. E-commerce (ACM): EUR 900,000 or 1% of turnover on our reading of the <a href="https://wetten.overheid.nl/BWBR0020586/" rel="noopener">Whc</a>, not confirmed by ACM</td><td>Partly verified</td></tr>
<tr><td>Spain</td><td>Authorities designated by each autonomous community (art. 27(3)); a national unit fills gaps (art. 28(2)(g))</td><td><a href="https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022" rel="noopener">Ley 11/2023</a></td><td>Sector law first; fallback EUR 1,000,000 for very serious breaches (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2013-12632" rel="noopener">RDLeg 1/2013, art. 83</a>)</td><td>Verified</td></tr>
<tr><td>Italy</td><td>AgID for services; the economic development ministry (now MIMIT) for products (<a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82~art21" rel="noopener">art. 21</a>, <a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82~art19" rel="noopener">art. 19</a>)</td><td>D.Lgs. 27 maggio 2022, n. 82</td><td>EUR 5,000 to 40,000; up to 5% of turnover for businesses above EUR 500 million turnover that ignore an AgID order (<a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82~art24" rel="noopener">art. 24</a>)</td><td>Verified</td></tr>
<tr><td>Sweden</td><td>Post- och telestyrelsen (PTS) for e-commerce, banking, telecoms and all products (<a href="https://data.riksdagen.se/dokument/sfs-2023-676.text" rel="noopener">Förordning 2023:676, ss. 25 and 28</a>)</td><td><a href="https://data.riksdagen.se/dokument/sfs-2023-254.text" rel="noopener">Lag (2023:254)</a></td><td>Penalty fee SEK 10,000 to SEK 10,000,000, not in minor cases (ss. 37 and 39)</td><td>Verified</td></tr>
<tr><td>Belgium</td><td>FPS Economy Economic Inspection for e-commerce and consumer banking (<a href="https://news.economie.fgov.be/251714-directive-sur-l-accessibilite-un-pas-en-avant-pour-une-societe-plus-inclusive/" rel="noopener">FPS Economy, 2 July 2025</a>)</td><td>Loi du 5 novembre 2023 (Code de droit économique)</td><td>FPS Economy states up to EUR 200,000 or 6% of annual turnover; statutory amounts not read</td><td>Partly verified</td></tr>
<tr><td>Austria</td><td>Sozialministeriumservice</td><td><a href="https://ris.bka.gv.at/eli/bgbl/i/2023/76/P36/NOR40254396" rel="noopener">BaFG, BGBl. I Nr. 76/2023</a></td><td>EUR 80,000 (EUR 50,000 for SMEs) for non-compliant products or services (s.36(1))</td><td>Verified</td></tr>
<tr><td>Denmark</td><td>Sikkerhedsstyrelsen for e-commerce, banking, e-books and products; sector bodies for telecoms and transport (s.45)</td><td><a href="https://www.retsinformation.dk/eli/lta/2022/801" rel="noopener">Lov nr 801 af 07/06/2022</a></td><td>A fine under general criminal law; no amount in the act (s.57)</td><td>Verified</td></tr>
<tr><td>Poland</td><td>Minister for digital affairs for e-commerce; Financial Ombudsman for retail banking; President of PFRON within the system (art. 38)</td><td><a href="https://eli.gov.pl/eli/DU/2024/731/ogl" rel="noopener">Dz.U. 2024 poz. 731</a></td><td>Up to 10 times the average monthly wage, capped at 10% of prior year turnover (art. 73)</td><td>Verified</td></tr>
</tbody></GuideTable>
<h2 id="mistakes-that-make-it-worse">Mistakes that make it worse</h2>
<ul><li><strong>Ignoring the first letter.</strong> In Germany, Denmark and Sweden an ignored deadline opens the way to bans. In Ireland it is a criminal offence.</li><li><strong>Claiming disproportionate burden after the event.</strong> You must already have assessed it against the Annex VI criteria, documented it, kept the results for five years and, unless you are a microenterprise, notified the authority in each country concerned (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Article 14(2), (3) and (8)</a>). A microenterprise dealing with products does not have to document it, but must give the authority the relevant facts on request (Article 14(4)). Outside funding to improve accessibility rules it out (Article 14(6)). It applies requirement by requirement, never to the whole service.</li><li><strong>Misreading the microenterprise exemption.</strong> It covers services only, for businesses with fewer than 10 staff and turnover or balance sheet of EUR 2 million or less (<a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener">Articles 3(23) and 4(5)</a>).</li><li><strong>Installing an overlay.</strong> A widget does not change your code, and authorities test the service itself. See <Link href="/guides/accessibility-overlays-eu-uk-law">whether overlays meet the EAA and UK law</Link>.</li><li><strong>Overclaiming in your statement.</strong> Write it from real test results: see <Link href="/guides/how-to-write-an-accessibility-statement">how to write an accessibility statement</Link>.</li><li><strong>Fixing one page.</strong> The complaint names one barrier; the authority checks the service. Fix every template that shares it.</li></ul>
<h2 id="where-an-audit-helps">Where an audit helps</h2>
<p>An independent audit after a complaint or notice does four jobs:</p>
<ul><li><strong>It shows which claims are real,</strong> by testing against WCAG 2.2 Level AA and EN 301 549 with a keyboard and screen readers.</li><li><strong>It gives the authority evidence:</strong> a dated report mapped to the requirements, the backbone of a corrective action plan.</li><li><strong>It makes your Annex V information truthful.</strong></li><li><strong>It proves the fix.</strong> A retest lets you confirm compliance by the deadline.</li></ul>
<p>Our guide to <Link href="/guides/what-to-expect-accessibility-audit">what to expect from an accessibility audit</Link> covers scoping, realistic timelines and the retest, whoever you hire.</p>
<p>For Shopify stores, our <Link href="/services/eaa-shopify-audit">EAA Shopify audit</Link> covers the theme, apps and checkout journey. For other sites and apps, see <Link href="/services/accessibility-audits">accessibility audits</Link> and <Link href="/services/remediation-support">remediation support</Link>. To check whether you are in scope at all, use the <Link href="/tools/eaa-scope-checker">EAA scope checker</Link>, then work through the <Link href="/checklists/eaa">EAA readiness checklist</Link>.</p>
<h2 id="sources">Sources</h2>
<p>Directive and EU law</p>
<ul><li>Directive (EU) 2019/882 (EAA), EUR-Lex: <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882" rel="noopener" className="break-all">https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L0882</a> (Articles 13, 14, 19, 20, 23, 29 and 30 read on the legislation.gov.uk copy of the original Official Journal text, because EUR-Lex returned an empty page: <a href="https://www.legislation.gov.uk/eudr/2019/882/article/23" rel="noopener" className="break-all">https://www.legislation.gov.uk/eudr/2019/882/article/23</a> and sibling article URLs; Articles 3(23), 4(5), 7, 13(2) to (5) and Annexes V and VI as recorded in lib/data/eaa-checklist.json, checked against EUR-Lex on 19 October 2026)</li><li>Regulation (EU) 2019/1020, Article 39: <a href="https://www.legislation.gov.uk/eur/2019/1020/article/39" rel="noopener" className="break-all">https://www.legislation.gov.uk/eur/2019/1020/article/39</a> and <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019R1020" rel="noopener" className="break-all">https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019R1020</a></li></ul>
<p>National law and authorities</p>
<ul><li>Ireland, S.I. No. 636 of 2023 (regs 4, 24, 27, 28, 30, 32, 33): <a href="https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print" rel="noopener" className="break-all">https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print</a></li><li>Ireland, Fines Act 2010 s.3 (class A fine): <a href="https://www.irishstatutebook.ie/eli/2010/act/8/enacted/en/print" rel="noopener" className="break-all">https://www.irishstatutebook.ie/eli/2010/act/8/enacted/en/print</a></li><li>Germany, BFSG ss.28, 29, 30, 32, 33, 34, 37: <a href="https://www.gesetze-im-internet.de/bfsg/__28.html" rel="noopener" className="break-all">https://www.gesetze-im-internet.de/bfsg/__28.html</a> (and __29, __30, __32, __33, __34, __37)</li><li>Germany, Saxony-Anhalt ministry release on the MLBF, 1 June 2026: <a href="https://presse.sachsen-anhalt.de/ministerium-fur-arbeit-soziales-gesundheit-und-gleichstellung/2026/06/01/zugang-zu-modernen-produkten-und-dienstleistungen-fuer-alle-neue-marktueberwachungsbehoerde-in-magdeburg-formiert-sich" rel="noopener" className="break-all">https://presse.sachsen-anhalt.de/ministerium-fur-arbeit-soziales-gesundheit-und-gleichstellung/2026/06/01/zugang-zu-modernen-produkten-und-dienstleistungen-fuer-alle-neue-marktueberwachungsbehoerde-in-magdeburg-formiert-sich</a></li><li>France, DGCCRF consumer information sheet (handicap.gouv.fr, July 2025): <a href="https://handicap.gouv.fr/sites/handicap/files/2025-07/Fiche-conso-DGCCRF.pdf" rel="noopener" className="break-all">https://handicap.gouv.fr/sites/handicap/files/2025-07/Fiche-conso-DGCCRF.pdf</a></li><li>France, Code de la consommation R.451-4: <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048180406/" rel="noopener" className="break-all">https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048180406/</a> ; Code pénal 131-13: <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006417259" rel="noopener" className="break-all">https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006417259</a></li><li>Netherlands, Stb. 2024, 87: <a href="https://zoek.officielebekendmakingen.nl/stb-2024-87.html" rel="noopener" className="break-all">https://zoek.officielebekendmakingen.nl/stb-2024-87.html</a> ; consolidated act: <a href="https://wetten.overheid.nl/BWBR0049571/" rel="noopener" className="break-all">https://wetten.overheid.nl/BWBR0049571/</a> ; Whc: <a href="https://wetten.overheid.nl/BWBR0020586/" rel="noopener" className="break-all">https://wetten.overheid.nl/BWBR0020586/</a> ; Warenwet: <a href="https://wetten.overheid.nl/BWBR0001969/" rel="noopener" className="break-all">https://wetten.overheid.nl/BWBR0001969/</a> ; fine category increase: <a href="https://zoek.officielebekendmakingen.nl/stb-2025-401.pdf" rel="noopener" className="break-all">https://zoek.officielebekendmakingen.nl/stb-2025-401.pdf</a></li><li>Netherlands, ACM publication, March 2026: <a href="https://www.acm.nl/en/publications/acm-majority-large-online-stores-are-not-accessible-customers-disabilities" rel="noopener" className="break-all">https://www.acm.nl/en/publications/acm-majority-large-online-stores-are-not-accessible-customers-disabilities</a></li><li>Spain, Ley 11/2023 (arts 27 to 30): <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022" rel="noopener" className="break-all">https://www.boe.es/buscar/act.php?id=BOE-A-2023-11022</a> ; RDLeg 1/2013 art. 83: <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2013-12632" rel="noopener" className="break-all">https://www.boe.es/buscar/act.php?id=BOE-A-2013-12632</a></li><li>Italy, D.Lgs. 82/2022 arts 19, 20, 21, 24: <a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82~art21" rel="noopener" className="break-all">https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2022-05-27;82~art21</a> (and ~art19, ~art24) ; Law 4/2004 art. 9: <a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2004-01-09;4~art9" rel="noopener" className="break-all">https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2004-01-09;4~art9</a></li><li>Sweden, Lag (2023:254): <a href="https://data.riksdagen.se/dokument/sfs-2023-254.text" rel="noopener" className="break-all">https://data.riksdagen.se/dokument/sfs-2023-254.text</a> ; Förordning (2023:676): <a href="https://data.riksdagen.se/dokument/sfs-2023-676.text" rel="noopener" className="break-all">https://data.riksdagen.se/dokument/sfs-2023-676.text</a></li><li>Belgium, FPS Economy release, 2 July 2025: <a href="https://news.economie.fgov.be/251714-directive-sur-l-accessibilite-un-pas-en-avant-pour-une-societe-plus-inclusive/" rel="noopener" className="break-all">https://news.economie.fgov.be/251714-directive-sur-l-accessibilite-un-pas-en-avant-pour-une-societe-plus-inclusive/</a> ; law of 5 November 2023 (private mirror of the Moniteur): <a href="https://etaamb.openjustice.be/fr/loi-du-05-novembre-2023_n2023046827.html" rel="noopener" className="break-all">https://etaamb.openjustice.be/fr/loi-du-05-novembre-2023_n2023046827.html</a></li><li>Austria, BaFG: <a href="https://ris.bka.gv.at/eli/bgbl/i/2023/76/P36/NOR40254396" rel="noopener" className="break-all">https://ris.bka.gv.at/eli/bgbl/i/2023/76/P36/NOR40254396</a> (read via <a href="https://ogd.ris.bka.gv.at/Dokumente/Bundesnormen/NOR40254396/NOR40254396.xml" rel="noopener" className="break-all">https://ogd.ris.bka.gv.at/Dokumente/Bundesnormen/NOR40254396/NOR40254396.xml</a>)</li><li>Denmark, Lov nr 801 af 07/06/2022 (ss.1, 45, 49, 57): <a href="https://www.retsinformation.dk/eli/lta/2022/801" rel="noopener" className="break-all">https://www.retsinformation.dk/eli/lta/2022/801</a></li><li>Poland, Dz.U. 2024 poz. 731 (arts 35 to 38, 73): <a href="https://api.sejm.gov.pl/eli/acts/DU/2024/731/text.html" rel="noopener" className="break-all">https://api.sejm.gov.pl/eli/acts/DU/2024/731/text.html</a> ; <a href="https://eli.gov.pl/eli/DU/2024/731/ogl" rel="noopener" className="break-all">https://eli.gov.pl/eli/DU/2024/731/ogl</a></li></ul>
<p>Cases</p>
<ul><li>Tribunal judiciaire de Caen, 4 June 2026, API-DV and Droit Pluriel v Carrefour: <a href="https://www.interetaagir.org/wp-content/uploads/2026/06/TJ-de-Caen-ord.-4-juin-2026_API-DV-et-DROIT-PLURIEL-c.-CARREFOUR.pdf" rel="noopener" className="break-all">https://www.interetaagir.org/wp-content/uploads/2026/06/TJ-de-Caen-ord.-4-juin-2026_API-DV-et-DROIT-PLURIEL-c.-CARREFOUR.pdf</a></li><li>Tribunal judiciaire de Lille, 5 May 2026, Auchan E-Commerce France: <a href="https://www.courdecassation.fr/decision/69fb8571cdc6046d47d58979" rel="noopener" className="break-all">https://www.courdecassation.fr/decision/69fb8571cdc6046d47d58979</a></li></ul>
<p>Internal (facts reused)</p>
<ul><li>/research/eaa-penalties and lib/data/eaa-penalties.json (checkedOn 2026-11-28)</li><li>/checklists/eaa and lib/data/eaa-checklist.json</li></ul>
    </GuideShell>
  )
}
