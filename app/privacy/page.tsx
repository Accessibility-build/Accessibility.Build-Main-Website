import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import Link from "next/link"
import { Database, Eye, LockKeyhole, ShieldCheck } from "lucide-react"
import { createMetadata } from "@/lib/metadata"
import { company, privacyLastUpdated, registeredBusinessAddress, businessLocation } from "@/lib/company"

export const metadata = createMetadata({
  title: "Privacy Policy | Accessibility.build",
  path: "/privacy",
  description:
    "How Accessibility.build, operated by Khushwant Parihar, collects, uses, shares, retains, and protects information across its website, tools, accounts, and services.",
  keywords: ["Accessibility.build privacy", "accessibility tools data privacy", "AI tool privacy"],
})

const summaries = [
  {
    icon: Eye,
    title: "No sale of personal data",
    text: "We do not sell personal information. We share it only for service delivery, security, payment, legal, and operational needs described below.",
  },
  {
    icon: Database,
    title: "Feature-specific processing",
    text: "URLs, images, code, and other tool inputs are processed only for the feature you request and related security or support needs. The free URL scan also stores its result, as section 4 explains.",
  },
  {
    icon: LockKeyhole,
    title: "Practical safeguards",
    text: "We use access controls, hosted payment providers, encrypted transport, and service-provider security features appropriate to the platform.",
  },
]

export default function PrivacyPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Privacy Policy", url: "https://accessibility.build/privacy" }]} />
    <div className="container-wide py-12 lg:py-16">
      <article className="mx-auto max-w-4xl">
        <header className="border-b pb-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" aria-hidden="true" />
            <p className="text-sm font-semibold uppercase text-primary">Privacy and data use</p>
          </div>
          <h1 className="mt-3 text-4xl font-semibold">Privacy Policy</h1>
          <p className="mt-4 max-w-3xl text-lg leading-7 text-muted-foreground">
            This policy explains what Accessibility.build processes, why it is needed, which providers may receive it, and how to contact the responsible business owner.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">Last updated: {privacyLastUpdated}</p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Using Build with Accessibility for Android? Read the{" "}
            <Link href="/android/privacy" className="font-medium text-primary underline underline-offset-2 hover:decoration-2">
              Android app privacy policy
            </Link>{" "}
            for its offline screen access, local storage, and export practices.
          </p>
        </header>

        <section className="grid gap-6 border-b py-10 md:grid-cols-3" aria-label="Privacy summary">
          {summaries.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>

        <div className="prose prose-lg mt-10 max-w-none dark:prose-invert">
          <h2>1. Who is responsible for your information</h2>
          <p>
            Accessibility.build is operated by <strong>{company.legalName}</strong>, a GST-registered Indian partnership firm (Udyam registration {company.udyamNumber}). Founder Khushwant Parihar is responsible for the processing described in this policy.
          </p>
          <p>
            Privacy enquiries and rights requests can be sent to <a href={`mailto:${company.privacyEmail}`}>{company.privacyEmail}</a>.
          </p>

          <h2>2. Information we collect</h2>
          <h3>Information you provide</h3>
          <ul>
            <li>name, email address, organization, and profile details;</li>
            <li>messages, project enquiries, support communications, newsletter choices, and the role and goals you choose when you set up an account;</li>
            <li>billing identity and transaction references, while full payment-card details are handled by the payment provider;</li>
            <li>URLs, images, documents, code, color values, prompts, reports, and other material submitted to a tool or professional engagement.</li>
          </ul>
          <p>
            When you send a project or audit enquiry, unlock a free scan with your email address, run an audit of an organization&apos;s website while signed in, or tell us at account setup that you are evaluating professional accessibility support, we keep a lead record (your name, email address, organization or website, and what you asked for) so the founder can reply. Other messages, such as tool support, accessibility barrier reports, and privacy or billing requests, are delivered by email and are not added to that record. When you unlock a free scan we email you a link to it, and the scan stays readable through that link for 30 days. Marketing emails carry an unsubscribe link, and you can ask us to delete a lead record at any time.
          </p>

          <h3>Information collected during use</h3>
          <ul>
            <li>IP address, browser, device, pages visited, approximate region, referral source, and event information;</li>
            <li>account authentication, security, tool usage, credit, billing, and error records;</li>
            <li>analytics information when you allow optional Google Analytics.</li>
          </ul>

          <h2>3. Why we use information</h2>
          <ul>
            <li>provide accounts, tools, reports, consulting services, support, and requested communications;</li>
            <li>process payments, issue invoices, administer credits, prevent fraud, and maintain tax records;</li>
            <li>operate, secure, troubleshoot, measure, and improve the website, tools, and account service;</li>
            <li>respond to legal obligations, enforce agreements, and protect users and the service;</li>
            <li>send product or educational updates when you have requested them, with an unsubscribe option.</li>
          </ul>
          <p>
            Depending on where you live, the legal basis may be performance of a contract, your consent, compliance with law, or a legitimate interest such as security and service improvement. Where consent is required, you may withdraw it for future processing.
          </p>

          <h2>4. Tool inputs and AI processing</h2>
          <p>
            Some features send the input needed for your request to an AI or infrastructure provider. Depending on the selected feature and configured provider, this may include OpenAI or Anthropic. In the audit helper, users with unlimited access can also select Google, Meta, DeepSeek, or Mistral models, which are reached through OpenRouter; the provider of the selected model receives the prompt. Do not submit information you are not authorized to process, credentials, or highly sensitive personal data.
          </p>
          <p>
            AI output can be incomplete or incorrect and should be reviewed by a qualified person. We do not use a tool result as a certification of accessibility or legal compliance.
          </p>
          <h3>The Curb assistant</h3>
          <p>
            When you send a question to Curb, the assistant button on every page, we send your question, the earlier messages in the same chat, and the visible text of the page you are on to OpenRouter, which passes them to an Anthropic Claude model to write the answer. Page text is not sent from account, dashboard, billing, or report pages.
          </p>
          <p>
            To improve Curb, we store each question and its answer for 90 days, with email addresses, phone numbers, and card-like numbers masked before saving. Alongside them we store the page address and title, the time, how long the answer took and how many tokens it used, which related pages were shown and which links you clicked, any helpful or not helpful rating, your device type (mobile, tablet, or desktop), the country our hosting provider derives from your IP address, your account ID if you are signed in, and a one-way hash of your IP address that lets us count visitors without storing the address itself. We also record when Curb is opened and when a starter suggestion is used. Only site administrators can see these records, and they are deleted automatically after 90 days. To have a conversation deleted sooner, email <a href={`mailto:${company.privacyEmail}`}>{company.privacyEmail}</a>.
          </p>
          <p>
            A second AI step reads each question in the context of the chat to judge whether you are asking about our services, which services, and how urgent the need is. That judgement is stored with the question, and when it fits Curb shows a short contact form under its answer. Nothing is sent to us until you press Send. If you do, we store your name, email address, organisation, website, and message with the conversation, add them to our list of enquiries, and email them to our team so we can reply. These details are kept like any other enquiry (see Retention), not deleted after 90 days, and you can ask us to delete them at any time.
          </p>
          <p>
            The chat also stays in your browser&apos;s session storage until you close the tab or start a new chat. Your IP address is held briefly in server memory to limit how many questions can be sent. If you allow analytics, PostHog separately records when Curb is opened or a question is sent, the question&apos;s length, the page, and any rating, but not the text. Do not share personal or confidential information with Curb.
          </p>
          <h3>Free scans on the URL Accessibility Auditor</h3>
          <p>
            When you run the free scan without an account, we store the address you scanned, the scan results, your IP address, and your browser user agent. We use the IP address to limit free scans to one a day, and the stored result so that the remaining findings can be shown to you later. If you enter an email address to see every finding, we keep it with the scanned address and results, {company.legalOperator} is notified, and he may email you about that scan. We do not add that address to a newsletter. To have a scan record or your address deleted, email <a href={`mailto:${company.privacyEmail}`}>{company.privacyEmail}</a>.
          </p>

          <h3>Page monitoring</h3>
          <p>
            If you turn on monitoring for a page, we store its address, hashes of the page that let us tell whether it changed, and a log of what each check found. We visit the page once a day unless the site asks our bot to stay away, save full audits in your account, and email your account address about new problems or when monitoring stops. These are alerts you turned on, not marketing. You can pause or remove a page at any time from your dashboard.
          </p>

          <h3>Brand Color Kit</h3>
          <p>
            The colors you try on the Brand Color Kit page stay in your browser until you press Buy. Then we store the brand name, the colors and their names with your order, so that you can download your files and change them later.
          </p>

          <h3>Online courses</h3>
          <p>
            For a course we store the email address the licence belongs to, the lessons and activities you complete, your notes, bookmarks and written answers, your exam attempts with the answers you chose and the results, and any certificate. We use them to run the course, save your place and issue the certificate. A certificate has a public page that shows your name, the course, the dates and the credential ID to anyone who has its address; ask us if you want it taken down.
          </p>
          <p>
            If your seat is part of a team licence, the person who manages the licence can see how many lessons and activities you have completed, whether you have passed the final exam, and your certificate. They cannot see your notes, your written answers, your exam answers or your scores. We email you about your purchase or seat, your certificate, and when you can take an exam again. These are service messages, not marketing.
          </p>
          <p>
            When you ask the study coach in a lesson a question, we send the question and excerpts from that lesson to OpenRouter, which passes them to an Anthropic Claude model to write the answer. Your notes, answers and exam are not sent. Course videos are hosted by YouTube and load, in its privacy-enhanced mode, only when you press play; YouTube then receives your IP address and browser details.
          </p>

          <h2>5. Service providers and disclosures</h2>
          <p>Information may be processed by providers used for the following functions:</p>
          <ul>
            <li><strong>Clerk:</strong> authentication and account management;</li>
            <li><strong>Dodo Payments:</strong> our merchant of record for purchases: hosted checkout, tax calculation, fraud prevention, and refunds (earlier purchases were processed by Stripe or Razorpay);</li>
            <li><strong>Vercel:</strong> website hosting, performance, and privacy-focused site analytics;</li>
            <li><strong>Google Analytics:</strong> optional usage analytics after consent;</li>
            <li><strong>PostHog:</strong> optional product analytics after consent, without session replay;</li>
            <li><strong>OpenAI, Anthropic, and OpenRouter (routing to Google, Meta, DeepSeek, and Mistral models):</strong> AI-assisted features when the relevant provider or model is selected;</li>
            <li><strong>DocAccessible:</strong> a PDF-link detection script that reports the URLs of PDF links found on the page;</li>
            <li><strong>Sanity:</strong> content management and blog delivery;</li>
            <li><strong>Resend:</strong> delivery of contact-form messages, acknowledgements, and transactional or requested email;</li>
            <li><strong>Formspree:</strong> a fallback that delivers a contact-form message if our own form endpoint is unavailable;</li>
            <li><strong>database and infrastructure providers:</strong> account, usage, billing, and application data storage.</li>
          </ul>
          <p>
            Providers receive only the information reasonably needed for their role and process it under their own terms and privacy commitments. We may also disclose information when required by law, to respond to a valid legal request, or to protect rights, safety, and service security.
          </p>

          <h2>6. Cookies and analytics choices</h2>
          <p>
            Essential storage supports authentication, security, preferences, and account features. Google Analytics and PostHog load only after you choose “Allow analytics” in our preference notice. You can revisit that choice on the <Link href="/cookies">Cookie Policy</Link> page.
          </p>

          <h2>7. Retention</h2>
          <p>We keep information only for as long as reasonably needed for the purpose described:</p>
          <ul>
            <li>account and service records while the account or engagement is active and for a reasonable period afterward;</li>
            <li>transaction, invoice, and tax records for the period required by applicable law;</li>
            <li>support and contract communications while needed to resolve the matter and establish business records;</li>
            <li>security logs for a limited period appropriate to investigation and service protection;</li>
            <li>tool inputs and generated results according to feature operation, user account storage, support needs, and provider processing.</li>
          </ul>
          <p>
            Backups and records required for fraud prevention, disputes, tax, or legal compliance may remain for a limited period after deletion from active systems.
          </p>

          <h2>8. International processing</h2>
          <p>
            Accessibility.build operates from India and uses providers that may process information in India, the United States, the European Economic Area, and other locations. Where required, providers and contractual safeguards are used to support lawful transfers.
          </p>

          <h2>9. Your choices and rights</h2>
          <p>Depending on applicable law, you may ask us to:</p>
          <ul>
            <li>confirm whether we process your personal information and provide access to it;</li>
            <li>correct inaccurate or incomplete information;</li>
            <li>delete information where no legal or operational exception applies;</li>
            <li>restrict or object to certain processing;</li>
            <li>provide portable information where applicable;</li>
            <li>withdraw consent or unsubscribe from marketing communications.</li>
          </ul>
          <p>
            Send requests to <a href={`mailto:${company.privacyEmail}`}>{company.privacyEmail}</a>. We may need to verify identity and authority before acting. You may also complain to the relevant data-protection or consumer authority in your jurisdiction.
          </p>

          <h2>10. Security</h2>
          <p>
            We use reasonable technical and organizational safeguards appropriate to the service, including encrypted network transport, managed authentication, role-based access where available, hosted payment collection, dependency and platform updates, and restricted administrative access. No internet service can guarantee absolute security.
          </p>

          <h2>11. Children</h2>
          <p>
            The platform is intended for professionals and organizations, not children. We do not knowingly collect personal information from children who cannot legally consent to the relevant processing. Contact us if you believe a child has submitted information.
          </p>

          <h2>12. Changes and contact</h2>
          <p>
            We will update this page and its revision date when our practices materially change. Registered users may receive additional notice when a change significantly affects their account or paid service.
          </p>
          <address className="not-italic">
            <strong>{company.brandName}</strong><br />
            Legal name: {company.legalName}<br />
            {registeredBusinessAddress}<br />
            Udyam registration: {company.udyamNumber}<br />
            Main office: {businessLocation}<br />
            Email: <a href={`mailto:${company.privacyEmail}`}>{company.privacyEmail}</a>
          </address>
        </div>
      </article>
    </div>
    </>
  )
}
