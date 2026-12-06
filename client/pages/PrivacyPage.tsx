import { ShieldCheck } from "lucide-react";
import { LegalBackButton, LegalLink } from "../components/legal/LegalNavigation";
import { useHotelTenant } from "../lib/hotelTenant";

type PrivacyAudience = "guest" | "staff" | "manager";

const sections = [
  { id: "scope", title: "1. About this Privacy Policy" },
  { id: "information", title: "2. Information handled" },
  { id: "google", title: "3. Google sign-in" },
  { id: "use", title: "4. How information is used" },
  { id: "sharing", title: "5. Sharing and service providers" },
  { id: "visibility", title: "6. Content visibility" },
  { id: "payments", title: "7. Payments and financial records" },
  { id: "storage", title: "8. Browser storage" },
  { id: "retention", title: "9. Retention and deletion" },
  { id: "security", title: "10. Security" },
  { id: "rights", title: "11. Your choices and requests" },
  { id: "children", title: "12. Children" },
  { id: "changes", title: "13. Changes to this Privacy Policy" },
  { id: "contact", title: "14. Contact" },
];

// Bump this whenever the policy text changes; a hotel's effective date is the later of this and its onboarding date.
const policyRevisedOn = "2026-12-03T00:00:00Z";

const PrivacyPage = ({ audience }: { audience: PrivacyAudience }) => {
  const { tenant } = useHotelTenant();
  const isManager = audience === "manager";
  const isStaff = audience !== "guest";
  const workContactLabel = isManager ? "Management" : "Staff";
  const hotelName = tenant?.name || "the participating hotel";
  const hotelBrand = tenant?.name ? `${tenant.name} special™` : "Hotel special™";
  const specificEmail = isStaff ? tenant?.staffContactEmail : tenant?.privacyContactEmail;
  const specificAddress = isStaff ? tenant?.staffContactAddress : tenant?.privacyContactAddress;
  const privacyEmail = specificEmail || tenant?.contactEmail || null;
  const privacyAddress = specificAddress || tenant?.contactAddress || null;
  const emailSource = specificEmail ? (isStaff ? `${workContactLabel} contact` : "Privacy contact") : (isStaff ? "Hotel contact" : "Guest contact");
  const addressSource = specificAddress ? (isStaff ? `${workContactLabel} contact` : "Privacy contact") : (isStaff ? "Hotel contact" : "Guest contact");
  const effectiveDate = tenant?.onboardedAt
    ? new Date(Math.max(Date.parse(tenant.onboardedAt), Date.parse(policyRevisedOn))).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-10 text-slate-800 dark:text-slate-200 sm:px-6 lg:py-16">
      <article className="mx-auto max-w-4xl">
        <LegalBackButton className="mb-8" />

        <header className="rounded-2xl bg-sheraton-navy px-6 py-10 text-white sm:px-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sheraton-gold">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-sheraton-gold">{hotelBrand}</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{isManager ? "Privacy Policy for Managers" : isStaff ? "Privacy Policy for Workers" : "Privacy Policy"}</h1>
          <p className="mt-4 max-w-2xl leading-7 text-white/80">
            {isManager
              ? `This Privacy Policy explains how ${hotelBrand} handles information when you manage the hotel organization, its teams, and its services on the platform.`
              : isStaff
              ? `This Privacy Policy explains how ${hotelBrand} handles information when you work with the hotel on the platform as staff, a worker, a contractor, or a supplier.`
              : `This Privacy Policy explains how ${hotelBrand} handles information when you use its guest services.`}
          </p>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Privacy policy sections" className="h-fit rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 lg:sticky lg:top-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">On this page</h2>
            <ol className="space-y-2">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-sm leading-5 text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-50">{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 space-y-8 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 sm:p-8">
            <section id="scope" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">1. About {hotelBrand} and this Privacy Policy</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The hotel whose website you are visiting is the provider of the hotel services offered there. The digital experience is presented as {hotelBrand} and uses shared platform technology operated by <strong>Special Hospitality Solutions</strong>. This Privacy Policy describes information practices for the hotel services and the shared platform.</p>
              {isManager ? (
                <p className="leading-7 text-slate-700 dark:text-slate-300">This version applies to your management of the hotel organization, its teams, tasks, tenders, and services on the platform. If you use the hotel’s guest services, the <LegalLink className="underline" to="/privacy">guest Privacy Policy</LegalLink> applies to that use. If you also perform work as staff, a worker, or a supplier, the <LegalLink className="underline" to="/privacy/staff">Privacy Policy for Workers</LegalLink> applies to that work.</p>
              ) : isStaff ? (
                <p className="leading-7 text-slate-700 dark:text-slate-300">This version applies to your work on the platform as staff, a worker, a contractor, or a supplier. If you use the hotel’s guest services, the <LegalLink className="underline" to="/privacy">guest Privacy Policy</LegalLink> applies to that use. If you manage a hotel organization on the platform, the <LegalLink className="underline" to="/privacy/manager">Privacy Policy for Managers</LegalLink> applies to that role.</p>
              ) : (
                <p className="leading-7 text-slate-700 dark:text-slate-300">If you work with the hotel as staff, a worker, a contractor, or a supplier, the <LegalLink className="underline" to="/privacy/staff">Privacy Policy for Workers</LegalLink> applies to that work. If you manage a hotel organization on the platform, the <LegalLink className="underline" to="/privacy/manager">Privacy Policy for Managers</LegalLink> applies to that role.</p>
              )}
              <p className="leading-7 text-slate-700 dark:text-slate-300">{hotelName} provides or arranges hotel-specific services and may access information needed to deliver them. Special Hospitality Solutions operates the shared technology and related platform services. Each organization may handle information for its own purposes, subject to its arrangements and applicable law. For questions about a hotel service, contact the hotel; for platform-account questions, contact Special Hospitality Solutions.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The shared platform may serve multiple hotels. The hotel name and contacts shown here are resolved from the active hotel website. The shared Google sign-in application is configured centrally and is identified separately below.</p>
            </section>

            <section id="information" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">2. Information handled</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The information handled depends on the features you use. It may include:</p>
              <ul className="list-disc space-y-2 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                <li><strong>Account and profile details:</strong> name, email address, phone number, profile image, account role, organization, location, and profile information you provide.</li>
                {isManager ? (
                  <>
                    <li><strong>Organization and team records:</strong> hotel organization details, authorized representatives, team member names and roles, access permissions, and verification or licensing details.</li>
                    <li><strong>Operational records:</strong> tasks, tenders, selections, bids, contracts, milestones, service requests, and complaints you create, assign, or review, and guest details you access to manage them.</li>
                    <li><strong>Published content:</strong> offers, menus, event listings, and other hotel content you publish or manage.</li>
                  </>
                ) : isStaff ? (
                  <>
                    <li><strong>Work records:</strong> tasks, complaints, and service requests you handle, progress reports, checklists, work evidence, attachments, and guest details you access to complete a request.</li>
                    <li><strong>Worker and supplier profiles:</strong> service type, specialty, languages, experience, supplier records, teams, tenders, bids, contracts, milestones, and reviews.</li>
                  </>
                ) : (
                  <>
                    <li><strong>Hotel services:</strong> guest and attendee names, contact details, room or delivery details, stay dates, guest counts, room preferences, special requests, event or spa bookings, and complaints.</li>
                    <li><strong>Life Journey Podcast:</strong> audio or video recordings, episode details, assigned guest accounts, and playback requests for conversations shared with you.</li>
                  </>
                )}
                <li><strong>Transactions and accounting:</strong> booking and order totals, currencies, payment status and references, invoice and tax details, payouts, and related accounting records.</li>
                <li><strong>Communications and content:</strong> messages, support requests, newsletter preferences, and files, photos, videos, voice notes, and attachments you submit.</li>
                <li><strong>Technical data:</strong> authentication and session information, device or browser details included with requests, timestamps, and service/security logs.</li>
              </ul>
              <p className="leading-7 text-slate-700 dark:text-slate-300">Please provide only information needed for the feature, and do not include payment credentials or sensitive information in messages or free-text fields.</p>
            </section>

            <section id="google" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">3. Google sign-in</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">If you choose Google sign-in, Google authenticates you and returns basic account information, such as your name, email address, and profile image when available, to the shared {hotelBrand} platform. The platform uses this information to sign you in and create or update your account.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The permissions requested are shown in Google's sign-in flow. Information received through Google sign-in is used for authentication and the account purposes described here; it is not used for targeted advertising or sold.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The shared Google sign-in application is named “HotelSpecial” and is used across participating hotels. This name identifies the shared sign-in application, not the hotel you are visiting. Google’s sign-in screen and privacy-policy link are configured centrally and may not display the hotel-specific context shown on this page.</p>
            </section>

            <section id="use" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">4. How information is used</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">
                {isManager
                  ? "Information is used to create and administer accounts; authenticate users; manage organization details and team access; create, assign, and review tasks, tenders, and selections; manage bookings, orders, and communications with guests and suppliers; maintain payment, invoice, tax, payout, and accounting records; publish and maintain approved hotel content; prevent misuse; secure and troubleshoot the platform; and meet applicable legal or accounting obligations."
                  : isStaff
                  ? "Information is used to create and administer accounts; authenticate users; assign, manage, and record tasks, complaints, and service requests; record work progress and evidence; manage communications between staff, guests, hotel teams, and organizations; manage tenders, bids, contracts, and milestones; maintain payment, invoice, tax, payout, and accounting records; prevent misuse; secure and troubleshoot the platform; and meet applicable legal or accounting obligations."
                  : "Information is used to create and administer accounts; authenticate users; personalize the hotel experience; process bookings, orders, events, and service requests; make Life Journey Podcast conversations available to the accounts assigned to them; manage communications between guests and the hotel; maintain payment, invoice, tax, and accounting records; administer loyalty or referral features; send requested service and subscription communications; prevent misuse; secure and troubleshoot the platform; and meet applicable legal or accounting obligations."}
              </p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The exact purposes for a particular record depend on the feature and the organization providing it.</p>
            </section>

            <section id="sharing" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">5. Sharing and service providers</h2>
              <div className="space-y-3">
                <p className="leading-7 text-slate-700 dark:text-slate-300">
                  {isManager
                    ? `In connection with managing the hotel’s services on the platform, information may be disclosed to ${hotelName}, its authorized personnel, team members and suppliers you assign or engage, and guests, attendees, or counterparties when a booking, task, or tender requires it.`
                    : isStaff
                    ? `In connection with the work you perform, information may be disclosed to ${hotelName}, its management and authorized personnel, colleagues or supervisors involved in your assignments, and counterparties or guests when a task or contract requires it.`
                    : `In connection with the features you use, information may be disclosed to ${hotelName}, its authorized personnel, and relevant users or counterparties involved in your booking or work activity.`}
                </p>
                <p className="leading-7 text-slate-700 dark:text-slate-300">We also engage third-party service providers to operate the platform, including for account authentication, data storage, sign-in, payment processing, email delivery, file storage, and video delivery. Each provider receives only the information relevant to the service it provides.</p>
              </div>
              <p className="leading-7 text-slate-700 dark:text-slate-300">Information may also be disclosed when required by law, to protect people or the platform, or in connection with a business transfer. Providers may process information under their own terms and in locations that vary by service.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">We do not sell personal information or use it for targeted advertising.</p>
            </section>

            <section id="visibility" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">6. Content visibility</h2>
              {isManager ? (
                <p className="leading-7 text-slate-700 dark:text-slate-300">Organization, team, and task records may be visible to the hotel’s authorized personnel and to people assigned to the related work. Tenders and selections may be visible to the bidders and suppliers involved in them. Published hotel content may be visible to the public.</p>
              ) : isStaff ? (
                <p className="leading-7 text-slate-700 dark:text-slate-300">Task, complaint, and service-request records may be visible to the hotel’s management and to the people assigned to or responsible for the work. Worker and supplier profile content may be visible to other users or the public depending on feature settings and your publication choices. Information submitted in tenders, bids, or contracts may be visible to the parties involved in them.</p>
              ) : (
                <>
                  <p className="leading-7 text-slate-700 dark:text-slate-300">Some profile, directory, portfolio, event, review, or community content may be visible to other users or the public depending on feature settings and your publication choices. Information submitted to bookings, orders, complaints, tasks, or business workflows may be visible to the hotel or organization and people who need it to respond or perform the work.</p>
                  <p className="leading-7 text-slate-700 dark:text-slate-300">Life Journey Podcast recordings are made available through the personal library only to accounts assigned to the published conversation. The library does not expose a public episode feed or guest directory. Playback links and signed Mux tokens are time-limited; no online service can prevent a recipient from recording or re-sharing media after playback.</p>
                </>
              )}
              <p className="leading-7 text-slate-700 dark:text-slate-300">Files attached to certain workflows may use links accessible to people who have the link. Consider this before uploading confidential material and review any visibility settings before publishing.</p>
            </section>

            <section id="payments" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">7. Payments and financial records</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">For enabled payment features, the platform may store transaction references, amounts, currency, status, invoice details, and related booking, order, tax, or accounting records. Payment information needed to complete a transaction may be sent to the provider identified in that payment flow. Business features may also maintain payout, withholding, foreign-exchange, or accounting records.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">Payment methods and providers vary by feature. Payment credentials are handled through the payment flow and its provider; do not send card security codes or payment credentials through messages, complaints, or other free-text fields. Consult the provider’s privacy notice for details about its handling of payment information.</p>
            </section>

            <section id="storage" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">8. Browser storage</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The platform uses browser storage and cookies to support sign-in, checkout continuity, hotel preferences, and interface settings. Restricting these technologies may prevent some features from working.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">We do not use analytics or advertising cookies.</p>
            </section>

            <section id="retention" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">9. Retention and deletion</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">We retain personal information for as long as reasonably necessary for the purposes described in this Privacy Policy, including providing services, maintaining account and transaction records, resolving disputes, protecting the platform, and meeting applicable legal, tax, or accounting requirements. Retention varies by record type and circumstance; no single retention period applies to all information.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">Some information may remain in backups or be retained by an organization or service provider under its own obligations.</p>
            </section>

            <section id="security" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">10. Security</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">We take reasonable measures to protect personal information against unauthorized access, loss, alteration, or misuse. No method of transmission or storage is completely secure.</p>
            </section>

            <section id="rights" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">11. Your choices and requests</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">Depending on your location and the organization responsible for the information, applicable law may give you rights to request access, correction, deletion, or a copy of personal information, or to object to or restrict certain processing. You may manage some profile details in the platform. Newsletter recipients can unsubscribe using the link in the email.</p>
              <p className="leading-7 text-slate-700 dark:text-slate-300">
                {isManager
                  ? `For information related to your management role at ${hotelName}, contact the hotel using the management contact details below. For account or platform questions, contact the platform operator through its published support channel. A request may require identity verification; applicable rights and response periods depend on the circumstances and relevant law.`
                  : isStaff
                  ? `For information related to your work at ${hotelName}, contact the hotel using the staff contact details below. For account or platform questions, contact the platform operator through its published support channel. A request may require identity verification; applicable rights and response periods depend on the circumstances and relevant law.`
                  : `For information related to your stay or services at ${hotelName}, contact the hotel using the details below. For account or platform questions, contact the platform operator through its published support channel. A request may require identity verification; applicable rights and response periods depend on the circumstances and relevant law.`}
              </p>
            </section>

            <section id="children" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">12. Children</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">The platform is not intended for children to create accounts independently. A parent, guardian, or booking organizer may provide a child’s information when arranging a stay or event. The hotel’s age-related requirements may apply to the services it provides.</p>
            </section>

            <section id="changes" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">13. Changes to this Privacy Policy</h2>
              {effectiveDate && <p className="leading-7 text-slate-700 dark:text-slate-300"><strong>Effective date:</strong> {effectiveDate}, the date {hotelName} was onboarded to the platform.</p>}
              <p className="leading-7 text-slate-700 dark:text-slate-300">We update this Privacy Policy when the platform or its practices change. Each updated version is posted on this page with the date it takes effect. Before a material change takes effect, we give any additional notice or obtain any consent that applicable law requires.</p>
            </section>

            <section id="contact" className="scroll-mt-8 space-y-3">
              <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">14. Contact</h2>
              <p className="leading-7 text-slate-700 dark:text-slate-300">
                {isManager
                  ? <>For privacy questions about managing services with <strong>{hotelName}</strong>, contact the hotel using the management contact details below:</>
                  : isStaff
                  ? <>For privacy questions about your work with <strong>{hotelName}</strong>, contact the hotel using the staff contact details below:</>
                  : <>For privacy questions about hotel-specific services, contact <strong>{hotelName}</strong>:</>}
              </p>
              <div className="space-y-2 rounded-lg border border-sheraton-gold/30 bg-sheraton-gold/10 p-4 text-sm leading-6 text-slate-800 dark:text-slate-200">
                {privacyEmail ? <p><strong>{emailSource} email:</strong> <a className="underline" href={`mailto:${privacyEmail}`}>{privacyEmail}</a></p> : <p><strong>{isStaff ? `${workContactLabel} email` : "Privacy email"}:</strong> Contact {hotelName} for details.</p>}
                {privacyAddress ? <p><strong>{addressSource} address:</strong> {privacyAddress}</p> : <p><strong>{isStaff ? `${workContactLabel} postal address` : "Privacy postal address"}:</strong> Contact {hotelName} for details.</p>}
              </div>
              <p className="leading-7 text-slate-700 dark:text-slate-300">For questions about the shared platform, contact Special Hospitality Solutions:</p>
              <div className="rounded-lg border border-sheraton-navy/20 bg-sheraton-navy/5 dark:bg-white/5 p-4 text-sm leading-6 text-slate-800 dark:text-slate-200">
                <p>Platform privacy email: Contact Special Hospitality Solutions for details.</p>
                <p>Platform postal address: Contact Special Hospitality Solutions for details.</p>
              </div>
            </section>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-6 text-sm leading-6 text-slate-600 dark:text-slate-400">
              <LegalBackButton className="mt-5" />
            </div>
          </div>
        </div>
      </article>
    </main>
  );
};

export default PrivacyPage;
