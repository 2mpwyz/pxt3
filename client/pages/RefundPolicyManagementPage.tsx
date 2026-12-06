import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { useHotelTenant } from "../lib/hotelTenant";
import { buildDefaultRefundPolicy, type RefundKeyTerms, type RefundPolicy } from "../lib/refundPolicyDefaults";
import { useSupabaseAuth } from "../lib/supabase";

type TextKey = Exclude<keyof RefundPolicy, "keyTerms">;
type PolicyDraft = Omit<RefundPolicy, "keyTerms"> & { keyTerms: Record<keyof RefundKeyTerms, number | null> };

const fields: Array<{ key: TextKey; label: string; help: string; placeholder: string }> = [
  {
    key: "general",
    label: "General rules",
    help: "Applies to everything on the page. Leave blank if each service below covers it.",
    placeholder: "For example: how to request a cancellation, and who to contact.",
  },
  {
    key: "stays",
    label: "Room bookings and stays",
    help: "Cancellation windows, deposits, no-show charges, and refunds for changes.",
    placeholder: "For example: free cancellation until 48 hours before arrival. Within 48 hours, the first night is charged.",
  },
  {
    key: "dining",
    label: "Dining and menu orders",
    help: "Whether paid orders can be cancelled, and when.",
    placeholder: "For example: orders can be cancelled before preparation starts. Prepared orders are non-refundable.",
  },
  {
    key: "spa",
    label: "Spa and wellness",
    help: "Cancellation and no-show rules for treatments.",
    placeholder: "For example: treatments cancelled at least 24 hours in advance are refunded in full.",
  },
  {
    key: "events",
    label: "Events and tickets",
    help: "Ticket refunds, organizer cancellations, and transfers.",
    placeholder: "For example: tickets are refundable up to 7 days before the event. If the organizer cancels, a full refund is issued.",
  },
];

const keyTermFields: Array<{ key: keyof RefundKeyTerms; label: string; unit: string }> = [
  { key: "stayFreeCancelHours", label: "Room bookings: free cancellation until", unit: "hours before check-in" },
  { key: "diningFreeCancelHours", label: "Dining pre-orders: free cancellation until", unit: "hours before the set time" },
  { key: "spaFreeCancelHours", label: "Spa: free cancellation or move until", unit: "hours before the treatment" },
  { key: "spaLateChargePercent", label: "Spa: charge for late cancellation or no-show", unit: "% of the treatment price" },
  { key: "eventFullRefundDays", label: "Event tickets: full refund until", unit: "days before the event" },
  { key: "eventNoRefundHours", label: "Event tickets: no refund within", unit: "hours before the event" },
  { key: "refundProcessingWorkingDays", label: "Refunds appear within", unit: "working days after approval" },
];

const RefundPolicyManagementPage = () => {
  const { tenant, loading: tenantLoading, error: tenantError } = useHotelTenant();
  const { session } = useSupabaseAuth();
  const [loadedPolicy, setLoadedPolicy] = useState<PolicyDraft | null>(null);
  const [policy, setPolicy] = useState<PolicyDraft | null>(null);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!session?.access_token) return;
    let active = true;
    const headers = { Authorization: `Bearer ${session.access_token}` };
    fetch("/api/hotel-refund-policy/manage", { headers, cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null) as { policy?: PolicyDraft } | null;
        if (!active) return;
        if (response.ok && payload?.policy) {
          setLoadedPolicy(payload.policy);
          setAuthorized(true);
        } else {
          setAuthorized(false);
        }
      })
      .catch(() => {
        if (active) setAuthorized(false);
      });
    return () => {
      active = false;
    };
  }, [session?.access_token]);

  useEffect(() => {
    if (!loadedPolicy || tenantLoading) return;
    const defaults = buildDefaultRefundPolicy(tenant?.name || "the hotel");
    const hasSavedText = fields.some(({ key }) => loadedPolicy[key].trim() !== "");
    if (!hasSavedText) {
      setPolicy({ ...defaults, keyTerms: { ...defaults.keyTerms } });
      return;
    }
    const keyTerms = { ...loadedPolicy.keyTerms };
    for (const key of Object.keys(defaults.keyTerms) as Array<keyof RefundKeyTerms>) {
      keyTerms[key] = loadedPolicy.keyTerms[key] ?? defaults.keyTerms[key];
    }
    setPolicy({ ...loadedPolicy, keyTerms });
  }, [loadedPolicy, tenantLoading, tenant?.name]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session?.access_token || !policy) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/hotel-refund-policy/manage", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" },
        body: JSON.stringify(policy),
      });
      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error || "Refund policy could not be saved.");
      setNotice("Refund policy saved. It is now shown on the public refunds page.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Refund policy could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  if (tenantLoading || authorized === null || (authorized && !policy)) {
    return <main className="container min-h-screen px-4 py-12" aria-busy="true"><div className="h-72 animate-pulse rounded-xl bg-muted" /></main>;
  }

  return <main className="container mx-auto min-h-screen max-w-3xl px-4 py-8">
    <Link to="/offers" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Back to offers</Link>
    <header className="mb-7">
      <h1 className="text-3xl font-bold text-sheraton-navy">Refund policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Write the cancellation and refund rules {tenant?.name || "your hotel"} applies to each service. The public refunds page shows these rules to guests. Services left blank tell guests to ask the hotel before paying.</p>
      <p className="mt-2 text-sm text-muted-foreground">Have these rules reviewed for your jurisdiction before publishing. Separate paragraphs with a blank line.</p>
    </header>
    {tenantError && <p role="alert" className="mb-4 rounded-md border border-destructive/30 p-4 text-sm text-destructive">{tenantError}</p>}
    {error && <p role="alert" className="mb-4 rounded-md border border-destructive/30 p-4 text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="mb-4 rounded-md border border-green-300 bg-green-50 p-4 text-sm text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100">{notice}</p>}
    {!authorized || !policy ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Only a hotel manager can edit the refund policy.</p> : <form onSubmit={(event) => void save(event)} className="grid gap-6">
      <Card className="border-amber-300 dark:border-amber-700">
        <CardHeader><CardTitle>Key numbers</CardTitle></CardHeader>
        <CardContent className="grid gap-5">
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">These numbers appear at the top of the public refunds page. Check each one against the rules {tenant?.name || "the hotel"} actually applies before publishing.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {keyTermFields.map(({ key, label, unit }) => (
              <label key={key} className="grid gap-1 text-sm">
                <span className="font-semibold">{label}</span>
                <span className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={policy.keyTerms[key] ?? ""}
                    onChange={(event) => setPolicy((current) => current && ({
                      ...current,
                      keyTerms: { ...current.keyTerms, [key]: event.target.value === "" ? null : Number(event.target.value) },
                    }))}
                    className="w-28"
                  />
                  <span className="text-xs text-muted-foreground">{unit}</span>
                </span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Refund rules by service</CardTitle></CardHeader>
        <CardContent className="grid gap-6">
          {fields.map(({ key, label, help, placeholder }) => (
            <label key={key} className="grid gap-2 text-sm">
              <span className="font-semibold">{label}</span>
              <span className="text-xs text-muted-foreground">{help}</span>
              <Textarea
                value={policy[key]}
                onChange={(event) => setPolicy((current) => current && ({ ...current, [key]: event.target.value }))}
                placeholder={placeholder}
                maxLength={4000}
                rows={5}
              />
            </label>
          ))}
        </CardContent>
      </Card>

      <div><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save refund policy"}</Button></div>
    </form>}
  </main>;
};

export default RefundPolicyManagementPage;
