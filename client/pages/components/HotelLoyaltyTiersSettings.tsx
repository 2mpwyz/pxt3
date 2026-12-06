import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Award, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";

type ManagedTier = {
  id: string;
  name: string;
  minLifetimePoints: number;
  benefits: string[];
};
type TierForm = {
  id: string | null;
  name: string;
  minLifetimePoints: string;
  benefits: string;
};

const emptyForm: TierForm = {
  id: null,
  name: "",
  minLifetimePoints: "0",
  benefits: "",
};

const errorMessage = (error: unknown, fallback: string) =>
  error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : fallback;

const HotelLoyaltyTiersSettings = ({
  organizationId,
  hotelName,
  onTiersChanged,
}: {
  organizationId: string;
  hotelName: string;
  onTiersChanged: () => void;
}) => {
  const [tiers, setTiers] = useState<ManagedTier[]>([]);
  const [form, setForm] = useState<TierForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTiers = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase.rpc("get_hotel_loyalty_tiers_for_manager", { target_organization_id: organizationId });
    if (loadError) {
      setError(errorMessage(loadError, "Loyalty tiers could not be loaded."));
    } else {
      setTiers(data as ManagedTier[]);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    void loadTiers();
  }, [loadTiers]);

  const setField = <K extends keyof TierForm>(key: K, value: TierForm[K]) => {
    setForm((previous) => (previous ? { ...previous, [key]: value } : previous));
  };

  const openEdit = (tier: ManagedTier) => {
    setError("");
    setForm({
      id: tier.id,
      name: tier.name,
      minLifetimePoints: String(tier.minLifetimePoints),
      benefits: tier.benefits.join("\n"),
    });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const { error: saveError } = await supabase.rpc("save_hotel_loyalty_tier", {
        target_organization_id: organizationId,
        target_tier_id: form.id,
        target_name: form.name,
        target_min_lifetime_points: Number(form.minLifetimePoints),
        target_benefits: form.benefits.split("\n").map((benefit) => benefit.trim()).filter(Boolean),
      });
      if (saveError) throw saveError;
      toast.success(form.id ? "Tier updated" : "Tier added");
      setForm(null);
      await loadTiers();
      onTiersChanged();
    } catch (saveError) {
      const message = errorMessage(saveError, "Tier could not be saved.");
      setError(message);
      toast.error("Tier could not be saved", { description: message });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (tier: ManagedTier) => {
    if (!window.confirm(`Delete the ${tier.name} tier? Guests at this level will move to the tier below it.`)) return;
    setError("");
    const { error: deleteError } = await supabase.rpc("delete_hotel_loyalty_tier", {
      target_organization_id: organizationId,
      target_tier_id: tier.id,
    });
    if (deleteError) {
      const message = errorMessage(deleteError, "Tier could not be deleted.");
      setError(message);
      toast.error("Tier could not be deleted", { description: message });
      return;
    }
    if (form?.id === tier.id) setForm(null);
    toast.success("Tier deleted");
    await loadTiers();
    onTiersChanged();
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Award className="h-5 w-5" /> {hotelName} loyalty tiers</CardTitle>
        <p className="text-sm text-muted-foreground">
          Guests move up a tier when their lifetime points reach its starting point. Tier names are used by tier-only offers.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading tiers…</p>
        ) : tiers.length ? (
          <div className="space-y-3">
            {tiers.map((tier) => (
              <div key={tier.id} className="flex flex-col gap-3 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{tier.name}</p>
                  <p className="text-sm text-muted-foreground">Starts at {tier.minLifetimePoints.toLocaleString()} points</p>
                  {tier.benefits.length > 0 && (
                    <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                      {tier.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
                    </ul>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(tier)}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => void remove(tier)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No loyalty tiers yet. Add one to start grouping guests by lifetime points.</p>
        )}

        {form ? (
          <form onSubmit={save} className="space-y-4 rounded-md border p-4">
            <h4 className="font-medium">{form.id ? "Edit tier" : "New tier"}</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tier-name">Tier name</Label>
                <Input id="tier-name" value={form.name} onChange={(event) => setField("name", event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tier-min-points">Starts at lifetime points</Label>
                <Input id="tier-min-points" type="number" min="0" step="1" value={form.minLifetimePoints} onChange={(event) => setField("minLifetimePoints", event.target.value)} required />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="tier-benefits">Benefits (one per line)</Label>
                <Textarea id="tier-benefits" value={form.benefits} onChange={(event) => setField("benefits", event.target.value)} rows={4} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {saving ? "Saving…" : "Save tier"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setForm(null)} disabled={saving}>Cancel</Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" onClick={() => { setError(""); setForm(emptyForm); }} disabled={loading}>Add tier</Button>
        )}
      </CardContent>
    </Card>
  );
};

export default HotelLoyaltyTiersSettings;
