import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/button";

const sections = [
  { id: "scope", title: "1. Scope and who operates the platform" },
  { id: "information", title: "2. Information we collect" },
  { id: "google", title: "3. Google sign-in" },
  { id: "use", title: "4. How we use information" },
  { id: "sharing", title: "5. How information is shared" },
  { id: "visibility", title: "6. Content visibility and your choices" },
  { id: "payments", title: "7. Payments, billing, and financial records" },
  { id: "storage", title: "8. Storage, cookies, and similar technologies" },
  { id: "retention", title: "9. Retention and deletion" },
  { id: "security", title: "10. Security" },
  { id: "rights", title: "11. Privacy choices and rights" },
  { id: "children", title: "12. Children" },
  { id: "changes", title: "13. Changes to this notice" },
  { id: "contact", title: "14. Contact us" },
];

const PrivacyPage = () => (
  <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-10 text-slate-800 dark:text-slate-200 sm:px-6 lg:py-16">
    <article className="mx-auto max-w-4xl">
      <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-50">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>
      <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-700 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100"><strong>Archived draft for owner reference.</strong> This is the earlier platform-wide draft, not the current tenant-aware privacy policy.</p>

      <header className="rounded-2xl bg-sheraton-navy px-6 py-10 text-white sm:px-10">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sheraton-gold">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-sheraton-gold">Special Hospitality Solutions</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Archived Privacy Policy Draft</h1>
        <p className="mt-4 max-w-2xl leading-7 text-white/80">
          This notice explains how information is handled when you use our hospitality and business services platform, including when you sign in with Google.
        </p>
        <p className="mt-5 text-sm text-white/70">Effective date: [Insert publication date]</p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Privacy policy sections" className="h-fit rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 lg:sticky lg:top-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">On this page</h2>
          <ol className="space-y-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="text-sm leading-5 text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-50">
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0 space-y-8 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 sm:p-8">
          <section id="scope" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">1. Scope and who operates the platform</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">This Privacy Policy applies to the platform and its related services operated by <strong>Special Hospitality Solutions</strong> (“we,” “us,” or “our”). The platform supports hotel guest experiences and, where enabled, business and workforce services such as bookings, menus, events, tasks, contractor and supplier workflows, and accounting tools.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">Some services are configured for a particular hotel or organization. The hotel or organization may receive information needed to provide its services and may have its own privacy notice or responsibilities. The exact legal relationship between Special Hospitality Solutions and each participating organization depends on the applicable arrangement and should be confirmed by the organization before publication of this notice.</p>
          </section>

          <section id="information" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">2. Information we collect</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">The information collected depends on which features you use. It may include:</p>
            <ul className="list-disc space-y-2 pl-6 leading-7 text-slate-700 dark:text-slate-300">
              <li><strong>Account and profile details:</strong> name, email address, phone number, profile image, role, organization, location, and profile details or preferences you choose to provide.</li>
              <li><strong>Hospitality and service details:</strong> guest and attendee names, contact details, room or delivery information, stay dates, guest counts, room preferences, special requests, event or spa booking details, and complaint information.</li>
              <li><strong>Business and workforce information:</strong> contractor, worker, supplier, vendor, team, task, tender, bid, contract, milestone, work evidence, and professional profile or review details.</li>
              <li><strong>Transaction and accounting information:</strong> order and booking totals, currency, payment status, payment references, invoice and tax details, payout records, and related accounting entries.</li>
              <li><strong>Communications and submitted content:</strong> messages, support requests, newsletter subscription preferences, uploaded files, photos, videos, voice notes, attachments, and information included in those submissions.</li>
              <li><strong>Technical and service information:</strong> authentication/session data, device or browser information sent with a request, timestamps, and records needed to operate, secure, and troubleshoot the platform.</li>
            </ul>
            <p className="leading-7 text-slate-700 dark:text-slate-300">Please do not submit information that is not needed for the feature, particularly sensitive personal information, full payment-card details, or another person’s information without permission.</p>
          </section>

          <section id="google" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">3. Google sign-in</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">If you choose “Sign in with Google,” Google authenticates you and returns account information to the platform. The application uses basic profile information—such as your name, email address, and profile image—to create or complete your platform profile and sign you in.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">The Google permissions requested are determined by the Google and Supabase authentication configuration. That configuration is not visible in the application code we reviewed, so the exact scopes must be verified in the live configuration. This notice does not claim that the platform accesses Gmail, Google Drive, contacts, or other Google content. We use Google sign-in information for authentication and the account/profile purposes described here, not to sell it or for targeted advertising.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">You can use the platform’s other available sign-in methods instead. Disconnecting Google from your Google Account does not necessarily delete your platform account or records already held by the platform.</p>
          </section>

          <section id="use" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">4. How we use information</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We use information to provide and administer accounts; authenticate users; personalize hotel or organization experiences; process bookings, orders, event registrations, and service requests; manage communications between users and organizations; support tasks, contracts, tenders, and work evidence; maintain payment, invoice, tax, and accounting records; administer loyalty or referral features; send requested service and subscription messages; prevent misuse; maintain security; and meet applicable legal or accounting obligations.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We do not describe this platform as using advertising analytics or cross-site ad tracking. Product behavior may change, and this notice should be updated if analytics or advertising technologies are introduced.</p>
          </section>

          <section id="sharing" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">5. How information is shared</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We share information only as needed to operate the feature or service, including with:</p>
            <ul className="list-disc space-y-2 pl-6 leading-7 text-slate-700 dark:text-slate-300">
              <li>The hotel, employer, organization, or account administrators responsible for the service you use.</li>
              <li>Other users or counterparties involved in a booking, event, task, contract, tender, message, review, or shared work item.</li>
              <li>Service providers used by enabled features. Code in the application references Supabase for authentication and database services; Google for sign-in; Flutterwave for payment flows; Brevo for email delivery; Firebase-hosted functions for certain backend workflows; Backblaze B2 for file storage; Mux for video playback; and Zoho Books or connected accounting services where configured. Which provider receives information depends on the feature and tenant configuration.</li>
              <li>Authorities or other parties when required by law, to protect people or the platform, or to address a valid legal process.</li>
              <li>A successor or transaction participant if the platform or relevant business is reorganized, transferred, or acquired, subject to applicable requirements.</li>
            </ul>
            <p className="leading-7 text-slate-700 dark:text-slate-300">The application code does not establish each provider’s processing terms, storage locations, or retention practices. Those details must be checked against the live contracts and configurations before this policy is finalized. We do not sell personal information as a business practice described by this policy.</p>
          </section>

          <section id="visibility" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">6. Content visibility and your choices</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">Some profile, portfolio, directory, event, review, or community content may be visible to other platform users or the public depending on the feature’s settings and how it is published. Information entered into a booking, order, complaint, task, or business workflow may be visible to the organization and people who need it to respond or perform the work.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">Files attached to particular workflows may be stored using links that are accessible to people who have the link. Consider this before uploading confidential or sensitive material. Where a feature provides visibility or publication settings, review them before submitting content. The specific access settings can differ by feature and should be verified for the live deployment.</p>
          </section>

          <section id="payments" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">7. Payments, billing, and financial records</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">When you make or receive a payment through an enabled feature, the platform may store transaction references, amounts, currency, status, invoice details, and related booking, order, tax, or accounting records. Payment details needed to complete a transaction may be sent to the payment provider shown in that flow. Some business features also maintain payout, withholding, foreign-exchange, or accounting records.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">Payment methods and providers vary by feature and organization. The application code reviewed does not establish that full card numbers or card security codes are stored by the platform. Do not send card security codes or payment credentials through messages, complaints, or other free-text fields. Consult the payment provider’s own privacy notice for its handling of payment information.</p>
          </section>

          <section id="storage" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">8. Storage, cookies, and similar technologies</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">The application uses browser storage for functions such as sign-in or checkout continuity, tenant and theme preferences, and limited interface state. A component also writes a cookie for sidebar state. Supabase authentication may store session information in the browser according to the active client configuration. These technologies support requested platform functionality.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We did not find an analytics or advertising tracking SDK in the application code reviewed. Browser settings can let you clear or restrict local storage and cookies, but doing so may prevent sign-in, booking access, or other features from working. The exact cookie and session behavior should be confirmed against the production configuration.</p>
          </section>

          <section id="retention" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">9. Retention and deletion</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We keep information for as long as needed to provide the service, maintain account and transaction history, resolve disputes, protect the platform, and meet legal, tax, or accounting obligations. Retention periods vary by record type and organization. We have not verified a complete retention schedule, backup-deletion process, or self-service account deletion process for the production system, so this policy does not promise a specific deletion timeline.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">When information is no longer needed, it should be deleted or de-identified where applicable, subject to records that must be retained. Some records may remain in backups or be retained by an organization or service provider under its own obligations.</p>
          </section>

          <section id="security" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">10. Security</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We use technical and organizational measures intended to protect information against unauthorized access, loss, alteration, or misuse. No service or transmission method can be guaranteed completely secure. The exact security controls, hosting regions, incident response procedures, and independent assessments should be confirmed by the platform operator before publication.</p>
          </section>

          <section id="rights" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">11. Privacy choices and rights</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">Depending on where you live, applicable law may give you rights to request access to, correction of, deletion of, or a copy of your personal information, or to object to or restrict certain processing. You may also be able to manage profile details and communication preferences in the platform. Newsletter recipients can use the unsubscribe option in a newsletter email.</p>
            <p className="leading-7 text-slate-700 dark:text-slate-300">To make a privacy request, contact us using the privacy contact in section 14. We may need to verify your identity and may retain information where the law permits or requires it. If your information is held by a hotel or another organization, you may also need to contact that organization directly. The applicable rights and response periods depend on your location and the organization responsible for the information.</p>
          </section>

          <section id="children" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">12. Children</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">The platform is not designed for children to create accounts independently. A parent, guardian, or booking organizer may provide information about a child when arranging a stay or event. The organization operating that service should confirm and apply any age-related requirements that govern its feature.</p>
          </section>

          <section id="changes" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">13. Changes to this notice</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">We may update this policy as the platform or its practices change. We will publish the current version on this page and update the effective date. If a change requires notice or consent under applicable law, we will take the steps required by that law.</p>
          </section>

          <section id="contact" className="scroll-mt-8 space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">14. Contact us</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">For privacy questions or requests, contact the operator:</p>
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-700 dark:bg-amber-950/40 leading-6 text-amber-950 dark:text-amber-100">
              <p><strong>Special Hospitality Solutions</strong></p>
              <p>Privacy email: [Add and verify a monitored privacy email before publishing]</p>
              <p>Postal address: [Add the operator’s registered or business address, if applicable]</p>
            </div>
          </section>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-6 text-sm leading-6 text-slate-600 dark:text-slate-400">
            <p>This policy is a product-focused draft based on application behavior reviewed to date. The operator should confirm all highlighted details, production configuration, provider arrangements, jurisdiction-specific disclosures, and contact channels with legal counsel before relying on or publishing it as a final legal notice.</p>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/">Return to home</Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  </main>
);

export default PrivacyPage;
