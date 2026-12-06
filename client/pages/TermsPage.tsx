import type { ReactNode } from "react";
import { FileText } from "lucide-react";
import { LegalBackButton, LegalLink } from "../components/legal/LegalNavigation";
import { useHotelTenant } from "../lib/hotelTenant";

type TermsAudience = "guest" | "worker" | "manager";

type TermsContext = {
  hotelName: string;
  hotelBrand: string;
  contactLabel: "Guest" | "Work" | "Management";
  contactEmail: string | null;
  contactAddress: string | null;
  effectiveDate: string | null;
};

type TermsSection = { id: string; title: string; body: ReactNode };

const P = ({ children }: { children: ReactNode }) => (
  <p className="leading-7 text-slate-700 dark:text-slate-300">{children}</p>
);

const UL = ({ children }: { children: ReactNode }) => (
  <ul className="list-disc space-y-2 pl-6 leading-7 text-slate-700 dark:text-slate-300">{children}</ul>
);

const ContactBox = ({ ctx }: { ctx: TermsContext }) => (
  <div className="space-y-2 rounded-lg border border-sheraton-gold/30 bg-sheraton-gold/10 p-4 text-sm leading-6 text-slate-800 dark:text-slate-200">
    {ctx.contactEmail ? (
      <p><strong>{ctx.contactLabel} contact email:</strong> <a className="underline" href={`mailto:${ctx.contactEmail}`}>{ctx.contactEmail}</a></p>
    ) : (
      <p><strong>{ctx.contactLabel} contact email:</strong> Contact {ctx.hotelName} for details.</p>
    )}
    {ctx.contactAddress ? (
      <p><strong>{ctx.contactLabel} contact address:</strong> {ctx.contactAddress}</p>
    ) : (
      <p><strong>{ctx.contactLabel} contact address:</strong> Contact {ctx.hotelName} for details.</p>
    )}
  </div>
);

const PlatformContact = () => (
  <div className="rounded-lg border border-sheraton-navy/20 bg-sheraton-navy/5 dark:bg-white/5 p-4 text-sm leading-6 text-slate-800 dark:text-slate-200">
    <p>Platform contact: Contact Special Hospitality Solutions for details.</p>
  </div>
);

const EffectiveDate = ({ ctx }: { ctx: TermsContext }) => (
  ctx.effectiveDate ? <P><strong>Effective date:</strong> {ctx.effectiveDate}, the date {ctx.hotelName} was onboarded to the platform.</P> : null
);

const changesText = "We may update these Terms when the platform or its practices change. Each updated version is posted on this page with the date it takes effect. Where a material change requires notice or consent under applicable law, we will provide it before the change takes effect. Where the law allows, continued use after the effective date means you accept the updated Terms.";

const hotelContactSection = (ctx: TermsContext, intro: ReactNode): TermsSection => ({
  id: "contact",
  title: "Contact",
  body: (
    <>
      <P>{intro}</P>
      <ContactBox ctx={ctx} />
      <P>For questions about the shared platform, contact Special Hospitality Solutions:</P>
      <PlatformContact />
    </>
  ),
});

const guestSections = (ctx: TermsContext): TermsSection[] => [
  {
    id: "about",
    title: "About these Terms",
    body: (
      <>
        <P>These Terms of Service govern your use of the guest services offered by {ctx.hotelName} through {ctx.hotelBrand} and the shared platform operated by Special Hospitality Solutions (“we,” “us,” or “our”). By creating an account, making a booking or order, or otherwise using these services, you agree to these Terms.</P>
        <P>If you also work with the hotel as staff, a worker, a contractor, or a supplier, the <LegalLink className="underline" to="/terms/staff">Terms of Service for Workers</LegalLink> apply to that work. If you manage the hotel’s account on the platform, the <LegalLink className="underline" to="/terms/manager">Terms of Service for Managers</LegalLink> apply to that role.</P>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Eligibility and accounts",
    body: (
      <>
        <P>You must be able to form a binding contract to use paid services. Adults may make bookings for other people, including children, and are responsible for the bookings they make.</P>
        <P>You must provide accurate information, keep your sign-in details confidential, and tell us promptly if you believe your account has been used without permission. You may sign in with an available method, including Google sign-in where it is offered, and you are responsible for activity under your account.</P>
      </>
    ),
  },
  {
    id: "bookings",
    title: "Bookings, orders, and events",
    body: (
      <>
        <P>A request for a stay, table, treatment, event space, or order is not confirmed until the hotel or the relevant service confirms it. The availability, prices, and offer conditions shown at the time of booking apply to that booking.</P>
        <P>The hotel may decline or change a request that cannot be fulfilled and will tell you where practicable so you can make other arrangements. If the hotel cancels a confirmed booking for reasons within its control, the refund or alternative arrangement will follow the booking confirmation and applicable law.</P>
      </>
    ),
  },
  {
    id: "payments",
    title: "Prices, payments, and taxes",
    body: (
      <>
        <P>Prices are shown in the currency displayed at checkout and state whether taxes and service charges are included or added. Payments are processed through the payment providers shown in the payment flow, and those providers’ terms also apply.</P>
        <P>Do not send payment card numbers or security codes in messages, complaints, or other free-text fields.</P>
      </>
    ),
  },
  {
    id: "cancellations",
    title: "Cancellations, changes, and refunds",
    body: (
      <P>The cancellation, change, and refund rules shown when you book or order apply to that booking or order, and they are summarized on our <LegalLink className="underline" to="/refunds">Refund and Cancellation Policy</LegalLink> page. If a rule is not shown, the hotel will explain the applicable rule before you pay. Nothing in these Terms limits a refund or cancellation right you have under applicable consumer law.</P>
    ),
  },
  {
    id: "rewards",
    title: "Offers, rewards, and loyalty",
    body: (
      <P>Offers, loyalty points, rewards, and referral benefits are subject to the conditions stated with them. We may change or end a program, with notice where the law requires it, and points or benefits already earned are handled as the program conditions state. Unless a program says otherwise, rewards have no cash value and cannot be transferred.</P>
    ),
  },
  {
    id: "conduct",
    title: "Acceptable use",
    body: (
      <UL>
        <li>Use the services only for lawful purposes and in good faith.</li>
        <li>Provide accurate information in bookings, requests, and reviews.</li>
        <li>Do not harass, threaten, or discriminate against hotel staff, other guests, or other users.</li>
        <li>Follow the hotel’s house rules, safety instructions, and the directions of its personnel.</li>
        <li>Do not interfere with the platform, attempt to access another user’s account or data, or attempt to bypass security measures.</li>
      </UL>
    ),
  },
  {
    id: "content",
    title: "Reviews, messages, and content you submit",
    body: (
      <>
        <P>You are responsible for content you submit, including reviews, photos, messages, and files, and you confirm that you have the right to submit it. You grant the hotel and the platform permission to host and use that content as needed to operate the services and, for content you publish, to display it according to its visibility settings.</P>
        <P>We may remove content that breaks these Terms or the law. How information is published and made visible is also described in the <LegalLink className="underline" to="/privacy">Privacy Policy</LegalLink>.</P>
      </>
    ),
  },
  {
    id: "requests",
    title: "Service requests and complaints",
    body: (
      <P>Please raise service requests and complaints through the channels the hotel provides. The hotel will address them as it reasonably can. The platform is not an emergency service; in an emergency, contact local emergency services first.</P>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services and links",
    body: (
      <P>The services may rely on or link to third-party services, including payment, sign-in, delivery, and video providers, and to external websites. Those services are governed by their own terms and privacy notices, and we are not responsible for them.</P>
    ),
  },
  {
    id: "ip",
    title: "Intellectual property",
    body: (
      <P>The platform, its software, and its marks belong to their owners or licensors, and the hotel’s brands and content belong to the hotel or its licensors. We grant you a limited, personal, non-transferable right to use the services for their intended purposes. This does not allow you to copy, modify, or commercially exploit the services except as the law permits or with written permission.</P>
    ),
  },
  {
    id: "availability",
    title: "Availability of the services",
    body: (
      <P>We aim to keep the services available, but they may be interrupted, delayed, or changed, including for maintenance, security, or reasons outside our control. Some features depend on the hotel’s configuration and may not be available at every property.</P>
    ),
  },
  {
    id: "termination",
    title: "Suspension and account closure",
    body: (
      <P>We may suspend or close an account that breaches these Terms, creates a security or legal risk, or is used to defraud. You may close your account where the platform offers that option. Some records must be kept as described in the Privacy Policy and applicable law.</P>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and limitation of liability",
    body: (
      <P>To the fullest extent permitted by applicable law, the platform is provided on an as-is and as-available basis, without warranties that it will be uninterrupted or error-free. Liability for hotel services is governed by the hotel’s arrangements and applicable law. Nothing in these Terms excludes liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot be excluded by law, and nothing removes consumer rights that cannot be waived.</P>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <P>These Terms are governed by the laws of the jurisdiction in which the hotel is located, unless mandatory consumer law where you live provides otherwise. Please contact the hotel or us first to try to resolve a concern. Disputes that cannot be resolved this way are subject to the courts of that jurisdiction, unless applicable law gives you the right to bring a claim elsewhere.</P>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: (
      <>
        <EffectiveDate ctx={ctx} />
        <P>{changesText}</P>
      </>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <P>For questions about a hotel service, contact <strong>{ctx.hotelName}</strong> using the details below:</P>
        <ContactBox ctx={ctx} />
        <P>For questions about the shared platform, contact Special Hospitality Solutions:</P>
        <PlatformContact />
      </>
    ),
  },
];

const workerSections = (ctx: TermsContext): TermsSection[] => [
  {
    id: "about",
    title: "About these Terms",
    body: (
      <>
        <P>These Terms of Service for Workers govern your use of the platform when you work with {ctx.hotelName} as staff, a worker, a contractor, or a supplier. They apply to tasks, proposals, tenders, bids, contracts, work records, and payments handled through the platform.</P>
        <P>Where you are employed by the hotel, your employment terms and the hotel’s workplace policies apply, and they take precedence over any conflicting part of these Terms. If you use the hotel’s guest services, the <LegalLink className="underline" to="/terms">Terms of Service</LegalLink> for guests apply to that use.</P>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Accounts, roles, and verification",
    body: (
      <>
        <P>Your account role, service category, and access are assigned by the hotel or the platform according to your role. You must provide accurate identity, contact, and business information and keep your sign-in details confidential.</P>
        <P>The hotel or the platform may ask you to verify your identity, business registration, licenses, or insurance before you receive certain access.</P>
      </>
    ),
  },
  {
    id: "profiles",
    title: "Profiles and listings",
    body: (
      <P>Profile, service, and listing information must be accurate, current, and not misleading. Do not claim qualifications, licenses, experience, or references that you do not have. The hotel or the platform may review, correct, or remove a published profile or listing that breaches these Terms or applicable law.</P>
    ),
  },
  {
    id: "work",
    title: "Tasks, proposals, tenders, and bids",
    body: (
      <>
        <P>A proposal, bid, or counter-offer is an offer that does not bind either party until it is accepted through the platform or in writing by the party entitled to accept it. Once accepted, the agreed price, timeline, deadline, and other key terms form the basis of the work, and any change to them should be recorded in the platform before the work proceeds.</P>
        <P>You must perform agreed work with reasonable care and skill, meet agreed deadlines, and tell the relevant manager promptly if you expect a delay or cannot complete the work as agreed.</P>
      </>
    ),
  },
  {
    id: "records",
    title: "Work records and evidence",
    body: (
      <P>Progress reports, checklists, and work evidence must be accurate. Upload only the photos, files, and notes needed to show the work performed, and do not include personal information beyond what the task requires. Guest information you access to complete a request may be used only for that request and must be kept confidential.</P>
    ),
  },
  {
    id: "payments",
    title: "Payments, invoices, and tax",
    body: (
      <P>Amounts, currency, payment dates, and any withholding are determined by the accepted terms, the payment flow, and applicable law. You are responsible for the invoices you issue, for your own tax obligations, and for providing any tax or business information required for payment. Where the law requires the hotel to withhold or report amounts, it may do so, and it will keep the records the law requires.</P>
    ),
  },
  {
    id: "contractors",
    title: "Independent contractors and suppliers",
    body: (
      <P>External contractors and suppliers act as independent businesses. Nothing in these Terms creates an employment, partnership, joint venture, or agency relationship between you and the hotel or the platform, unless a separate written agreement says so. Unless the agreed terms say otherwise, suppliers are responsible for their own staff, subcontractors, equipment, and insurance.</P>
    ),
  },
  {
    id: "confidentiality",
    title: "Confidentiality",
    body: (
      <P>Keep confidential the information you receive through the platform, including guest details, business records, tender and contract information, pricing, and internal procedures. Use this information only to perform your work. This obligation continues after your work ends, except for information that is public or that you must disclose by law.</P>
    ),
  },
  {
    id: "conduct",
    title: "Conduct and safety",
    body: (
      <UL>
        <li>Follow the hotel’s workplace rules, safety procedures, and instructions relevant to your work.</li>
        <li>Do not discriminate against or harass colleagues, guests, or other users.</li>
        <li>Do not misuse guest information, property, or access.</li>
        <li>Do not divert agreed payments or bookings away from the platform in breach of the agreed terms.</li>
        <li>Report safety incidents and misconduct promptly.</li>
      </UL>
    ),
  },
  {
    id: "compliance",
    title: "Licenses, insurance, and compliance",
    body: (
      <P>You are responsible for holding any licenses, permits, certifications, and insurance required for the work you perform, and for complying with applicable laws, including health, safety, employment, data protection, tax, and anti-corruption requirements.</P>
    ),
  },
  {
    id: "ip",
    title: "Work product and intellectual property",
    body: (
      <P>Deliverables created under an accepted task or contract are used as the agreed terms provide. Unless otherwise agreed, you keep your pre-existing materials and tools, and you grant the hotel the rights it needs to use the deliverables for the purpose of the work. The platform, its software, and its marks remain the property of their owners.</P>
    ),
  },
  {
    id: "termination",
    title: "Access, suspension, and termination",
    body: (
      <P>We may suspend or limit access if you breach these Terms, if your credentials, licenses, or verification are no longer valid, or if continued access creates a security or legal risk. You may stop using the platform at any time. Ending access does not affect payment for completed work, obligations already accrued, or records that must be kept under the <LegalLink className="underline" to="/privacy/staff">Privacy Policy for Workers</LegalLink> and applicable law.</P>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and limitation of liability",
    body: (
      <P>To the fullest extent permitted by applicable law, the platform is provided on an as-is and as-available basis, without warranties that it will be uninterrupted or error-free. The platform operator is not responsible for the quality or outcome of work performed by workers or suppliers, which is governed by the terms agreed between the parties. Nothing in these Terms excludes liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot be excluded by law.</P>
    ),
  },
  {
    id: "indemnity",
    title: "Responsibility for losses",
    body: (
      <P>To the extent permitted by law, you are responsible for losses caused by your breach of these Terms or by your unlawful conduct while performing work through the platform.</P>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <P>These Terms are governed by the laws of the jurisdiction in which the hotel is located, unless mandatory law where you work provides otherwise. Please raise any dispute first with the relevant hotel manager or the platform contact and try to resolve it in good faith. Disputes that cannot be resolved this way are subject to the courts of that jurisdiction, unless applicable law gives you the right to bring a claim elsewhere.</P>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: (
      <>
        <EffectiveDate ctx={ctx} />
        <P>{changesText}</P>
      </>
    ),
  },
  hotelContactSection(ctx, <>For work-related questions with <strong>{ctx.hotelName}</strong>, contact the hotel using the details below:</>),
];

const managerSections = (ctx: TermsContext): TermsSection[] => [
  {
    id: "about",
    title: "About these Terms",
    body: (
      <>
        <P>These Terms of Service for Managers govern your use of the platform when you manage {ctx.hotelName} on the platform. This includes setting up the hotel’s account, managing its team, and publishing or approving tasks, tenders, events, offers, menus, and payments.</P>
        <P>You use the platform on behalf of the hotel organization, and these Terms apply to you and to that organization. Your employment terms and the hotel’s internal policies also apply to your role and take precedence over any conflicting part of these Terms. If you use the hotel’s guest services, the <LegalLink className="underline" to="/terms">Terms of Service</LegalLink> for guests apply to that use. If you also work as a worker or supplier, the <LegalLink className="underline" to="/terms/staff">Terms of Service for Workers</LegalLink> apply to that work.</P>
      </>
    ),
  },
  {
    id: "authority",
    title: "Authority and organization details",
    body: (
      <P>You confirm that you are authorized to act for the hotel organization you register or manage. The organization details you provide, including its legal name, tax entity, registration details, and contact details, must be accurate, and you must keep them current. Actions you take on the platform in the organization’s name bind the organization in the same way as written instructions from it.</P>
    ),
  },
  {
    id: "team",
    title: "Team access and roles",
    body: (
      <P>You are responsible for granting, changing, and removing access for members of your team, and for checking that the workers and suppliers you approve meet the requirements you set. Remove access promptly when someone leaves or no longer needs it. Do not share your manager sign-in details.</P>
    ),
  },
  {
    id: "work",
    title: "Tasks, tenders, and selection",
    body: (
      <>
        <P>Tasks and tenders you publish must describe the work accurately, including its scope, location, timing, pricing basis, and any access or safety requirements. Evaluate proposals and bids using fair, documented, and lawful criteria, and do not discriminate on the basis of protected characteristics.</P>
        <P>Once a proposal or bid is accepted through the platform, it forms the basis of the work on the agreed terms, and the hotel is responsible for paying for accepted work as agreed.</P>
      </>
    ),
  },
  {
    id: "payments",
    title: "Payments, billing, and records",
    body: (
      <P>You are responsible for the hotel’s payment obligations on the platform, including approving accepted invoices, keeping payment methods current, and resolving amount disputes raised by workers or suppliers. Refunds and reversals must follow the payment provider’s process and be recorded accurately. The hotel must keep the accounting and tax records the law requires and provide the tax entity information the platform asks for.</P>
    ),
  },
  {
    id: "personal-data",
    title: "Guest, attendee, and team information",
    body: (
      <P>The hotel remains responsible for the personal information of its guests, attendees, and team members. You may access that information only as needed to run the services you manage, use it only for the stated purpose, keep it secure, share it only with people who need it, and report any suspected breach to the platform promptly. Where the platform processes this information for the hotel, the arrangements between the hotel and the platform apply, and the <LegalLink className="underline" to="/privacy/staff">Privacy Policy</LegalLink> describes how information is handled.</P>
    ),
  },
  {
    id: "content",
    title: "Published offers, menus, events, and listings",
    body: (
      <P>Prices, offers, menus, event details, and availability you publish must be accurate and current. They must also comply with the consumer protection, advertising, food safety, and accessibility rules that apply to the hotel. Honor the prices and offers shown at the time of booking, or tell the guest before payment if they change.</P>
    ),
  },
  {
    id: "conduct",
    title: "Workplace conduct and supervision",
    body: (
      <UL>
        <li>Provide a safe, lawful, and non-discriminatory working environment, and follow applicable employment, health, and safety law.</li>
        <li>Treat workers, suppliers, and guests respectfully, and do not harass or retaliate against anyone who raises a concern.</li>
        <li>Give feedback, ratings, and reports that are honest and based on fact.</li>
        <li>Do not require workers or suppliers to take payments or bookings outside the platform in breach of the agreed terms.</li>
        <li>Report safety incidents, misconduct, and suspected data breaches promptly.</li>
      </UL>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use of the platform",
    body: (
      <P>Use the platform only for the hotel’s lawful business. Do not interfere with the platform, access records you are not authorized to see, or bypass security, permissions, or audit logs. Platform activity may be logged for security, billing, and dispute purposes.</P>
    ),
  },
  {
    id: "confidentiality",
    title: "Confidentiality",
    body: (
      <P>Keep confidential the commercial terms, tender pricing, supplier information, guest and attendee details, and internal records you access through the platform. Use them only to run the hotel’s operations. This obligation continues after your role ends, except for information that is public or that you must disclose by law.</P>
    ),
  },
  {
    id: "ip",
    title: "Hotel content and platform materials",
    body: (
      <P>The hotel keeps the rights to its brands, content, menus, and materials, and grants the platform the rights needed to host and display them for the services. Do not upload content you do not have the right to use. The platform, its software, and its marks remain the property of their owners.</P>
    ),
  },
  {
    id: "compliance",
    title: "Licenses, approvals, and compliance",
    body: (
      <P>The hotel is responsible for holding the licenses, permits, registrations, and insurance it needs for the services it offers through the platform, including any food, alcohol, event, or accommodation licenses that apply.</P>
    ),
  },
  {
    id: "termination",
    title: "Suspension and account closure",
    body: (
      <P>We may suspend or limit manager access if you breach these Terms, if the organization’s details cannot be verified, if payments are seriously overdue, or if continued access creates a security or legal risk. The hotel may close its organization account where the platform offers that option. Ending access does not affect amounts due for accepted work or records that must be kept under the Privacy Policy and applicable law.</P>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and limitation of liability",
    body: (
      <P>To the fullest extent permitted by applicable law, the platform is provided on an as-is and as-available basis, without warranties that it will be uninterrupted or error-free. The hotel is responsible for the guest services it offers and the work it contracts for, and the platform operator is not responsible for those services or their outcomes. Nothing in these Terms excludes liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot be excluded by law.</P>
    ),
  },
  {
    id: "indemnity",
    title: "Responsibility for content and conduct",
    body: (
      <P>To the extent permitted by law, the hotel is responsible for losses caused by content it publishes, instructions it gives through the platform, or breaches of these Terms by you or your team when acting for the hotel.</P>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <P>These Terms are governed by the laws of the jurisdiction in which the hotel is located, unless mandatory law where you act provides otherwise. Please raise any dispute first with the platform contact and try to resolve it in good faith. Disputes that cannot be resolved this way are subject to the courts of that jurisdiction, unless applicable law gives you the right to bring a claim elsewhere.</P>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: (
      <>
        <EffectiveDate ctx={ctx} />
        <P>{changesText}</P>
      </>
    ),
  },
  hotelContactSection(ctx, <>For questions about the hotel’s account and operations, contact <strong>{ctx.hotelName}</strong> using the details below:</>),
];

const sectionsByAudience: Record<TermsAudience, (ctx: TermsContext) => TermsSection[]> = {
  guest: guestSections,
  worker: workerSections,
  manager: managerSections,
};

const titleByAudience: Record<TermsAudience, string> = {
  guest: "Terms of Service",
  worker: "Terms of Service for Workers",
  manager: "Terms of Service for Managers",
};

const contactLabelByAudience: Record<TermsAudience, TermsContext["contactLabel"]> = {
  guest: "Guest",
  worker: "Work",
  manager: "Management",
};

const TermsPage = ({ audience }: { audience: TermsAudience }) => {
  const { tenant } = useHotelTenant();
  const isGuest = audience === "guest";
  const hotelName = tenant?.name || "the participating hotel";
  const hotelBrand = tenant?.name ? `${tenant.name} special™` : "Hotel special™";
  const ctx: TermsContext = {
    hotelName,
    hotelBrand,
    contactLabel: contactLabelByAudience[audience],
    contactEmail: (isGuest ? tenant?.contactEmail : tenant?.staffContactEmail || tenant?.contactEmail) || null,
    contactAddress: (isGuest ? tenant?.contactAddress : tenant?.staffContactAddress || tenant?.contactAddress) || null,
    effectiveDate: tenant?.onboardedAt
      ? new Date(tenant.onboardedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      : null,
  };
  const sections = sectionsByAudience[audience](ctx);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-10 text-slate-800 dark:text-slate-200 sm:px-6 lg:py-16">
      <article className="mx-auto max-w-4xl">
        <LegalBackButton className="mb-8" />

        <header className="rounded-2xl bg-sheraton-navy px-6 py-10 text-white sm:px-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sheraton-gold">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-sheraton-gold">{hotelBrand}</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{titleByAudience[audience]}</h1>
          <p className="mt-4 max-w-2xl leading-7 text-white/80">
            {isGuest
              ? `These Terms of Service explain the rules for using the guest services of ${hotelBrand}.`
              : audience === "manager"
                ? `These Terms of Service explain the rules for managing ${hotelName} on the platform.`
                : `These Terms of Service explain the rules for working with ${hotelName} through the platform as staff, a worker, a contractor, or a supplier.`}
          </p>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Terms of service sections" className="h-fit rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 lg:sticky lg:top-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-50">On this page</h2>
            <ol className="space-y-2">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-sm leading-5 text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-50">{index + 1}. {section.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 space-y-8 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 sm:p-8">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} className="scroll-mt-8 space-y-3">
                <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">{index + 1}. {section.title}</h2>
                {section.body}
              </section>
            ))}

            <div className="border-t border-slate-200 dark:border-slate-800 pt-6 text-sm leading-6 text-slate-600 dark:text-slate-400">
              <LegalBackButton className="mt-5" />
            </div>
          </div>
        </div>
      </article>
    </main>
  );
};

export default TermsPage;
