import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { supabase, useSupabaseAuth } from "../lib/supabase";

const LifeJourneyInvitePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { session, initialized } = useSupabaseAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const invitationId = searchParams.get("invitationId") || "";

  useEffect(() => {
    if (!initialized || session) return;
    navigate(`/login?returnTo=${encodeURIComponent(`/podcast/accept?invitationId=${invitationId}`)}`, { replace: true });
  }, [initialized, invitationId, navigate, session]);

  const acceptInvitation = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!invitationId) {
      setError("This invitation link is incomplete.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error: passwordError } = await supabase.auth.updateUser({ password });
      if (passwordError) throw passwordError;
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!currentSession?.access_token) throw new Error("Your invitation session has expired. Open the email link again.");
      const response = await fetch("/api/life-journey/invitations/accept", {
        method: "POST",
        headers: { Authorization: `Bearer ${currentSession.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "The invitation could not be accepted.");
      navigate("/podcasts", { replace: true });
    } catch (acceptError) {
      setError(acceptError instanceof Error ? acceptError.message : "The invitation could not be accepted.");
    } finally {
      setBusy(false);
    }
  };

  if (!initialized || !session) return <div className="min-h-64" aria-busy="true" />;

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#f7f5f0] px-4 py-12 text-[#17212d]">
      <section className="w-full max-w-md rounded-2xl border border-[#e8e2d9] bg-white p-7 shadow-sm sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9b674a]">Life Journey Podcast</p>
        <h1 className="mt-3 text-2xl font-semibold">Complete your private guest access</h1>
        <p className="mt-2 text-sm leading-6 text-[#626a72]">Choose a password to finish setting up your invited account. Your library will only show conversations shared with you.</p>
        <form className="mt-6 space-y-4" onSubmit={acceptInvitation}>
          <label className="block space-y-1.5 text-sm font-medium">Create password
            <Input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">Confirm password
            <Input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <Button type="submit" className="w-full rounded-full bg-[#162233] hover:bg-[#26384c]" disabled={busy}>{busy ? "Finishing setup…" : "Accept invitation"}</Button>
        </form>
      </section>
    </main>
  );
};

export default LifeJourneyInvitePage;
