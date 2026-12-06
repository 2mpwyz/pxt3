import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../lib/supabase";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Switch } from "../../components/ui/switch";
import { Textarea } from "../../components/ui/textarea";

type Audience = "everyone" | "birthday" | "tier";
type ManagedOffer = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  audience: Audience;
  minTierName: string | null;
  validUntil: string | null;
  displayOrder: number;
  isActive: boolean;
  actionPath: string | null;
};
type OffersResponse = { offers: ManagedOffer[]; tierNames: string[] };
type OfferForm = {
  id: string | null;
  title: string;
  description: string;
  emoji: string;
  audience: Audience;
  minTierName: string;
  validUntil: string;
  displayOrder: string;
  isActive: boolean;
  actionPath: string;
};

const NO_DESTINATION = "none";
const destinationOptions = [
  { value: "/menu", label: "Dining menu" },
  { value: "/book", label: "Room booking" },
  { value: "/spa", label: "Spa booking" },
  { value: "/events", label: "Events" },
  { value: "/offers", label: "Hotel offers" },
];
const audienceLabels: Record<Audience, string> = {
  everyone: "Everyone",
  birthday: "Birthday guests",
  tier: "Tier members",
};

const emptyForm: OfferForm = {
  id: null,
  title: "",
  description: "",
  emoji: "🎁",
  audience: "everyone",
  minTierName: "",
  validUntil: "",
  displayOrder: "0",
  isActive: true,
  actionPath: NO_DESTINATION,
};

const errorMessage = (error: unknown, fallback: string) =>
  error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : fallback;

const describeOffer = (offer: ManagedOffer) => {
  const audience = offer.audience === "tier" ? `Tier: ${offer.minTierName}` : audienceLabels[offer.audience];
  const destination = destinationOptions.find((option) => option.value === offer.actionPath)?.label ?? "No destination";
  return [audience, destination, offer.validUntil ? `Valid until ${offer.validUntil}` : null].filter(Boolean).join(" · ");
};

const HotelLoyaltyOffersSettings = ({
  organizationId,
  hotelName,
  tiersVersion,
}: {
  organizationId: string;
  hotelName: string;
  tiersVersion: number;
}) => {
  const [offers, setOffers] = useState<ManagedOffer[]>([]);
  const [tierNames, setTierNames] = useState<string[]>([]);
  const [form, setForm] = useState<OfferForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase.rpc("get_hotel_loyalty_offers_for_manager", { target_organization_id: organizationId });
    if (loadError) {
      setError(errorMessage(loadError, "Rewards offers could not be loaded."));
    } else {
      const payload = data as OffersResponse;
      setOffers(payload.offers);
      setTierNames(payload.tierNames);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers, tiersVersion]);

  const setField = <K extends keyof OfferForm>(key: K, value: OfferForm[K]) => {
    setForm((previous) => (previous ? { ...previous, [key]: value } : previous));
  };

  const openEdit = (offer: ManagedOffer) => {
    setError("");
    setForm({
      id: offer.id,
      title: offer.title,
      description: offer.description,
      emoji: offer.emoji,
      audience: offer.audience,
      minTierName: offer.minTierName ?? "",
      validUntil: offer.validUntil ?? "",
      displayOrder: String(offer.displayOrder),
      isActive: offer.isActive,
      actionPath: offer.actionPath ?? NO_DESTINATION,
    });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const { error: saveError } = await supabase.rpc("save_hotel_loyalty_offer", {
        target_organization_id: organizationId,
        target_offer_id: form.id,
        target_title: form.title,
        target_description: form.description,
        target_emoji: form.emoji,
        target_audience: form.audience,
        target_min_tier_name: form.audience === "tier" ? form.minTierName : null,
        target_valid_until: form.validUntil || null,
        target_display_order: Number(form.displayOrder) || 0,
        target_is_active: form.isActive,
        target_action_path: form.actionPath === NO_DESTINATION ? null : form.actionPath,
      });
      if (saveError) throw saveError;
      toast.success(form.id ? "Offer updated" : "Offer added");
      setForm(null);
      await loadOffers();
    } catch (saveError) {
      const message = errorMessage(saveError, "Offer could not be saved.");
      setError(message);
      toast.error("Offer could not be saved", { description: message });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (offer: ManagedOffer) => {
    if (!window.confirm(`Delete "${offer.title}"? Guests will no longer see it.`)) return;
    setError("");
    const { error: deleteError } = await supabase.rpc("delete_hotel_loyalty_offer", {
      target_organization_id: organizationId,
      target_offer_id: offer.id,
    });
    if (deleteError) {
      const message = errorMessage(deleteError, "Offer could not be deleted.");
      setError(message);
      toast.error("Offer could not be deleted", { description: message });
      return;
    }
    if (form?.id === offer.id) setForm(null);
    toast.success("Offer deleted");
    await loadOffers();
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Gift className="h-5 w-5" /> {hotelName} exclusive offers</CardTitle>
        <p className="text-sm text-muted-foreground">
          These appear in guests’ Exclusive Offers For You section. Claim sends guests to the chosen destination; offers without one show no Claim button.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading offers…</p>
        ) : offers.length ? (
          <div className="space-y-3">
            {offers.map((offer) => (
              <div key={offer.id} className="flex flex-col gap-3 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-3">
                  <span className="text-2xl">{offer.emoji}</span>
                  <div>
                    <p className="font-medium">{offer.title}</p>
                    <p className="text-sm text-muted-foreground">{offer.description}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{describeOffer(offer)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={offer.isActive ? "default" : "secondary"}>{offer.isActive ? "Active" : "Hidden"}</Badge>
                  <Button size="sm" variant="outline" onClick={() => openEdit(offer)}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => void remove(offer)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No exclusive offers yet. Add one to show it to guests.</p>
        )}

        {form ? (
          <form onSubmit={save} className="space-y-4 rounded-md border p-4">
            <h4 className="font-medium">{form.id ? "Edit offer" : "New offer"}</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="offer-title">Title</Label>
                <Input id="offer-title" value={form.title} onChange={(event) => setField("title", event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="offer-emoji">Emoji</Label>
                <Input id="offer-emoji" value={form.emoji} maxLength={4} onChange={(event) => setField("emoji", event.target.value)} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="offer-description">Description</Label>
                <Textarea id="offer-description" value={form.description} onChange={(event) => setField("description", event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Who can see it</Label>
                <Select value={form.audience} onValueChange={(value) => setField("audience", value as Audience)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(audienceLabels) as Audience[]).map((audience) => (
                      <SelectItem key={audience} value={audience}>{audienceLabels[audience]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {form.audience === "tier" && (
                <div className="space-y-2">
                  <Label>Minimum tier</Label>
                  <Select value={form.minTierName} onValueChange={(value) => setField("minTierName", value)}>
                    <SelectTrigger><SelectValue placeholder="Choose a tier" /></SelectTrigger>
                    <SelectContent>
                      {tierNames.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {!tierNames.length && <p className="text-xs text-muted-foreground">Add a loyalty tier above first.</p>}
                </div>
              )}
              <div className="space-y-2">
                <Label>Claim takes guests to</Label>
                <Select value={form.actionPath} onValueChange={(value) => setField("actionPath", value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_DESTINATION}>No destination (no Claim button)</SelectItem>
                    {destinationOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="offer-valid-until">Valid until (optional)</Label>
                <Input id="offer-valid-until" type="date" value={form.validUntil} onChange={(event) => setField("validUntil", event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="offer-display-order">Display order</Label>
                <Input id="offer-display-order" type="number" min="0" step="1" value={form.displayOrder} onChange={(event) => setField("displayOrder", event.target.value)} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="offer-active">Show this offer to guests</Label>
              <Switch id="offer-active" checked={form.isActive} onCheckedChange={(checked) => setField("isActive", checked)} />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {saving ? "Saving…" : "Save offer"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setForm(null)} disabled={saving}>Cancel</Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" onClick={() => { setError(""); setForm(emptyForm); }} disabled={loading}>Add offer</Button>
        )}
      </CardContent>
    </Card>
  );
};

export default HotelLoyaltyOffersSettings;
