import { useEffect, useState } from "react";
import { ReceiptText } from "lucide-react";
import { Button } from "../components/ui/button";
import { LegalBackButton, LegalLink } from "../components/legal/LegalNavigation";
import { useHotelTenant } from "../lib/hotelTenant";
import type { RefundKeyTerms, RefundPolicy } from "../lib/refundPolicyDefaults";

type PublishedPolicy = Omit<RefundPolicy, "keyTerms"> & { keyTerms: Record<keyof RefundKeyTerms, number | null> };

const serviceSections: Array<{ key: Exclude<keyof PublishedPolicy, "general" | "keyTerms">; title: string }> = [
  { key: "stays", title: "Room bookings and stays" },
  { key: "dining", title: "Dining and menu orders" },
  { key: "spa", title: "Spa and wellness" },
  { key: "events", title: "Events and tickets" },
];

const notPublished = "The hotel has not published a rule for this service yet. Ask the hotel for its cancellation and refund rules before you pay.";

const notSet = "Not set. Ask the hotel before you pay.";

const count = (value: number, singular: string, plural: string) => `${value} ${value === 1 ? singular : plural}`;

const paragraphs = (text: string) => text.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);

const RefundPolicyPage = () => {
  const { tenant } = useHotelTenant();
  const [policy, setPolicy] = useState<PublishedPolicy | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/hotel-refund-policy", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("Refund policy unavailable"))))
      .then((payload: { policy: PublishedPolicy }) => {
        if (active) setPolicy(payload.policy);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const hotelName = tenant?.name || "the hotel";
  const contactEmail = tenant?.contactEmail;
  const contactPhone = tenant?.contactPhone;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-10 text-slate-800 dark:text-slate-200 sm:px-6 lg:py-16">
      <article className="mx-auto max-w-4xl">
        <LegalBackButton className="mb-8" />

        <header className="rounded-2xl bg-sheraton-navy px-6 py-10 text-white sm:px-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-sheraton-gold">
            <ReceiptText className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Refund and Cancellation Policy</h1>
          <p className="mt-4 max-w-2xl leading-7 text-white/80">
            This page explains how cancellations and refunds work for {hotelName}. Each service has its own rules set by the hotel, shown below.
          </p>
        </header>

        <div className="mt-8 space-y-8 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          {!policy && !failed && <div className="h-40 animate-pulse rounded-lg bg-muted" aria-busy="true" />}
          {failed && <p className="leading-7 text-slate-700 dark:text-slate-300">The refund rules could not be loaded. Please try again later or contact {hotelName} before you pay.</p>}

          {policy && (
            <>
              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">At a glance</h2>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                    <dt className="font-semibold text-slate-950 dark:text-slate-50">Room bookings</dt>
                    <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">{policy.keyTerms.stayFreeCancelHours === null ? notSet : `Free cancellation up to ${count(policy.keyTerms.stayFreeCancelHours, "hour", "hours")} before check-in.`}</dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                    <dt className="font-semibold text-slate-950 dark:text-slate-50">Dining pre-orders</dt>
                    <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">{policy.keyTerms.diningFreeCancelHours === null ? notSet : `Free cancellation up to ${count(policy.keyTerms.diningFreeCancelHours, "hour", "hours")} before the set time.`}</dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                    <dt className="font-semibold text-slate-950 dark:text-slate-50">Spa and wellness</dt>
                    <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">{policy.keyTerms.spaFreeCancelHours === null || policy.keyTerms.spaLateChargePercent === null ? notSet : `Free cancellation or move up to ${count(policy.keyTerms.spaFreeCancelHours, "hour", "hours")} before. Later cancellations and no-shows are charged ${policy.keyTerms.spaLateChargePercent}% of the treatment price.`}</dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                    <dt className="font-semibold text-slate-950 dark:text-slate-50">Event tickets</dt>
                    <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">{policy.keyTerms.eventFullRefundDays === null || policy.keyTerms.eventNoRefundHours === null ? notSet : `Full refund up to ${count(policy.keyTerms.eventFullRefundDays, "day", "days")} before the event. No refund within ${count(policy.keyTerms.eventNoRefundHours, "hour", "hours")} of the event, unless the event is cancelled or significantly changed.`}</dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800 sm:col-span-2">
                    <dt className="font-semibold text-slate-950 dark:text-slate-50">Refund timing</dt>
                    <dd className="mt-1 leading-6 text-slate-700 dark:text-slate-300">{policy.keyTerms.refundProcessingWorkingDays === null ? notSet : `Approved refunds can take up to ${count(policy.keyTerms.refundProcessingWorkingDays, "working day", "working days")} to appear, depending on the payment provider and your bank.`}</dd>
                  </div>
                </dl>
              </section>

              {policy.general && (
                <section className="space-y-3">
                  <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">General rules</h2>
                  {paragraphs(policy.general).map((paragraph, index) => (
                    <p key={index} className="leading-7 text-slate-700 dark:text-slate-300">{paragraph}</p>
                  ))}
                </section>
              )}

              {serviceSections.map(({ key, title }) => (
                <section key={key} id={key} className="scroll-mt-8 space-y-3">
                  <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">{title}</h2>
                  {policy[key]
                    ? paragraphs(policy[key]).map((paragraph, index) => (
                      <p key={index} className="leading-7 text-slate-700 dark:text-slate-300">{paragraph}</p>
                    ))
                    : <p className="leading-7 text-slate-700 dark:text-slate-300">{notPublished}</p>}
                </section>
              ))}
            </>
          )}

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">How refunds are paid</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">
              Approved refunds are returned to the payment method used for the original payment. The payment provider processes the refund, and the time it takes to appear on your statement depends on the provider and your bank.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">Your rights</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">
              Nothing on this page limits a refund or cancellation right you have under applicable consumer law. The Terms of Service also apply to bookings and orders.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-50">Questions</h2>
            <p className="leading-7 text-slate-700 dark:text-slate-300">For questions about a booking, order, or refund, contact {hotelName}:</p>
            <div className="space-y-2 rounded-lg border border-sheraton-gold/30 bg-sheraton-gold/10 p-4 text-sm leading-6 text-slate-800 dark:text-slate-200">
              {contactEmail ? <p><strong>Email:</strong> <a className="underline" href={`mailto:${contactEmail}`}>{contactEmail}</a></p> : null}
              {contactPhone ? <p><strong>Phone:</strong> {contactPhone}</p> : null}
              {!contactEmail && !contactPhone && <p>Use the contact details on the hotel’s website.</p>}
            </div>
          </section>

          <div className="border-t border-slate-200 pt-6 dark:border-slate-800">
            <Button asChild variant="outline"><LegalLink to="/terms">Read the Terms of Service</LegalLink></Button>
          </div>
        </div>
        <div className="mt-8">
          <LegalBackButton />
        </div>
      </article>
    </main>
  );
};

export default RefundPolicyPage;
