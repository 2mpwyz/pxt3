import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Archive, AudioLines, Check, LockKeyhole, Mail, Plus, Upload, Users, Video } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { uploadLifeJourneyFile } from "../lib/b2Upload";
import { supabase } from "../lib/supabase";

type Episode = {
  id: string;
  title: string;
  description: string | null;
  media_type: "audio" | "video";
  media_attachment_id: string;
  thumbnail_attachment_id: string | null;
  thumbnail_attachment_id?: string | null;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  created_at: string;
  privatePlaybackReady?: boolean;
  muxStatus?: string | null;
};
type Guest = { user_id: string; email: string; first_name: string | null; last_name: string | null; invitation_id: string };
type PendingInvitation = { id: string; invitee_email: string; expires_at: string };
type Assignment = { id: string; episode_id: string; guest_user_id: string; revoked_at: string | null };

const getHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Please sign in to continue.");
  return { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" };
};

const LifeJourneyManagePage = () => {
  const navigate = useNavigate();
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaAttachmentId, setMediaAttachmentId] = useState("");
  const [mediaName, setMediaName] = useState("");
  const [thumbnailAttachmentId, setThumbnailAttachmentId] = useState("");
  const [thumbnailName, setThumbnailName] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [rightsAttested, setRightsAttested] = useState(false);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState("");
  const [selectedGuestId, setSelectedGuestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preparingEpisodeId, setPreparingEpisodeId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const headers = await getHeaders();
      const [episodeResponse, guestResponse] = await Promise.all([
        fetch("/api/life-journey/manage/episodes", { headers, cache: "no-store" }),
        fetch("/api/life-journey/manage/guests", { headers, cache: "no-store" }),
      ]);
      if (episodeResponse.status === 401 || guestResponse.status === 401) {
        navigate(`/login?returnTo=${encodeURIComponent("/podcast/manage")}`, { replace: true });
        return;
      }
      if (episodeResponse.status === 403 || guestResponse.status === 403) {
        setError("Podcast studio access is limited to platform administrators.");
        return;
      }
      if (!episodeResponse.ok || !guestResponse.ok) throw new Error("Studio data could not be loaded.");
      const episodeData = await episodeResponse.json() as { episodes: Episode[]; assignments: Assignment[]; privatePlaybackEpisodeIds: string[]; videoStatuses: Record<string, string | null> };
      const guestData = await guestResponse.json() as { guests: Guest[]; invitations: PendingInvitation[] };
      setEpisodes(episodeData.episodes.map((episode) => ({
        ...episode,
        privatePlaybackReady: episodeData.privatePlaybackEpisodeIds.includes(episode.id),
        muxStatus: episodeData.videoStatuses[episode.id] ?? null,
      })));
      setAssignments(episodeData.assignments);
      setGuests(guestData.guests);
      setInvitations(guestData.invitations);
      if (!selectedEpisodeId && episodeData.episodes[0]) setSelectedEpisodeId(episodeData.episodes[0].id);
      if (!selectedGuestId && guestData.guests[0]) setSelectedGuestId(guestData.guests[0].user_id);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Studio data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [navigate, selectedEpisodeId, selectedGuestId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const uploadMedia = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("audio/") && !file.type.startsWith("video/")) {
      setError("Choose an audio or video file.");
      return;
    }
    setError("");
    setNotice("");
    setIsUploading(true);
    try {
      const fileType = file.type.startsWith("video/") ? "video" : "audio";
      const result = await uploadLifeJourneyFile(file, fileType);
      if (!result.upload) throw new Error(result.error || "The private media upload failed.");
      setMediaAttachmentId(result.upload.attachmentId);
      setMediaName(result.upload.originalName);
      setNotice(fileType === "video"
        ? "Video uploaded. Mux processing may take a moment before playback is ready."
        : "Private audio upload is ready to attach to an episode.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The media upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const uploadThumbnail = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image for the thumbnail.");
      return;
    }
    setError("");
    setIsUploading(true);
    try {
      const result = await uploadLifeJourneyFile(file, "image");
      if (!result.upload) throw new Error(result.error || "The private thumbnail upload failed.");
      setThumbnailAttachmentId(result.upload.attachmentId);
      setThumbnailName(result.upload.originalName);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The thumbnail upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const createEpisode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!mediaAttachmentId) {
      setError("Upload an audio or video file first.");
      return;
    }
    setBusy(true);
    try {
      const headers = await getHeaders();
      const response = await fetch("/api/life-journey/manage/episodes", {
        method: "POST",
        headers,
        body: JSON.stringify({ title, description, mediaAttachmentId, thumbnailAttachmentId: thumbnailAttachmentId || null, rightsAttested }),
      });
      const result = await response.json() as { episode?: Episode; error?: string };
      if (!response.ok || !result.episode) throw new Error(result.error || "Episode could not be saved.");
      setTitle("");
      setDescription("");
      setMediaAttachmentId("");
      setMediaName("");
      setThumbnailAttachmentId("");
      setThumbnailName("");
      setRightsAttested(false);
      setNotice(result.episode.media_type === "video"
        ? "Draft saved. Mux is processing the video; private playback will be prepared when it is ready."
        : "Draft saved. Assign it to a guest, then publish when it is ready.");
      await refresh();
      if (result.episode.media_type === "video") await prepareVideoPlayback(result.episode);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Episode could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const inviteGuest = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const headers = await getHeaders();
      const response = await fetch("/api/life-journey/manage/invitations", {
        method: "POST",
        headers,
        body: JSON.stringify({ email: inviteEmail }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Invitation could not be sent.");
      setInviteEmail("");
      setNotice("Invitation email sent. Guest access begins after the invitee completes account setup.");
      await refresh();
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Invitation could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  const revokeInvitation = async (invitationId: string) => {
    setError("");
    setBusy(true);
    try {
      const headers = await getHeaders();
      const response = await fetch(`/api/life-journey/manage/invitations/${invitationId}`, { method: "DELETE", headers });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Invitation could not be revoked.");
      setNotice("Invitation revoked.");
      await refresh();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Invitation could not be revoked.");
    } finally {
      setBusy(false);
    }
  };

  const assignEpisode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const headers = await getHeaders();
      const response = await fetch("/api/life-journey/manage/assignments", {
        method: "POST",
        headers,
        body: JSON.stringify({ episodeId: selectedEpisodeId, guestUserId: selectedGuestId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Guest could not be assigned.");
      setNotice("Conversation assigned to the selected guest.");
      await refresh();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "Guest could not be assigned.");
    } finally {
      setBusy(false);
    }
  };

  const prepareVideoPlayback = async (episode: Episode) => {
    setError("");
    setNotice("");
    setPreparingEpisodeId(episode.id);
    try {
      const headers = await getHeaders();
      const response = await fetch("https://us-central1-speshio.cloudfunctions.net/prepareLifeJourneyEpisodePlayback", {
        method: "POST",
        headers: { ...headers, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
        body: JSON.stringify({ episodeId: episode.id }),
      });
      const result = await response.json() as { status?: string; error?: string };
      if (response.status === 409) throw new Error("Mux is still processing this video. Try again shortly.");
      if (!response.ok) throw new Error(result.error || "Private playback could not be prepared.");
      setNotice(result.status === "ready"
        ? "Private playback is ready for this video."
        : "Private playback is secured. Mux is still processing; publishing will be available when it is ready.");
      await refresh();
    } catch (prepareError) {
      setError(prepareError instanceof Error ? prepareError.message : "Private playback could not be prepared.");
    } finally {
      setPreparingEpisodeId("");
    }
  };

  const changeStatus = async (episode: Episode, status: Episode["status"]) => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const headers = await getHeaders();
      const response = await fetch(`/api/life-journey/manage/episodes/${episode.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Episode status could not be changed.");
      setNotice(status === "published" ? "Episode published to assigned guests." : `Episode ${status}.`);
      await refresh();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Episode status could not be changed.");
    } finally {
      setBusy(false);
    }
  };

  const revokeAssignment = async (assignmentId: string) => {
    setError("");
    setBusy(true);
    try {
      const headers = await getHeaders();
      const response = await fetch(`/api/life-journey/manage/assignments/${assignmentId}`, { method: "DELETE", headers });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Guest access could not be revoked.");
      setNotice("Guest access revoked.");
      await refresh();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Guest access could not be revoked.");
    } finally {
      setBusy(false);
    }
  };

  const guestName = (guest: Guest) => [guest.first_name, guest.last_name].filter(Boolean).join(" ") || guest.email;
  const activeAssignments = assignments.filter((assignment) => assignment.episode_id === selectedEpisodeId && !assignment.revoked_at);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f7f5f0] px-4 py-10 text-[#17212d] sm:px-6 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <header className="mb-9 flex flex-col gap-4 border-b border-[#e6dfd6] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge className="mb-3 bg-[#e9e2d8] text-[#77513d] hover:bg-[#e9e2d8]"><LockKeyhole className="mr-1.5 h-3.5 w-3.5" /> Private workspace</Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Life Journey Podcast studio</h1>
            <p className="mt-2 text-[#626a72]">Upload conversations, assign each one to its guest, and publish when ready.</p>
          </div>
          <Link to="/" className="text-sm font-medium text-[#80583f] hover:underline">Back to Life Journey</Link>
        </header>

        {(error || notice) && <div role={error ? "alert" : "status"} className={`mb-6 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-[#c8dacd] bg-[#edf5ef] text-[#315c3c]"}`}>{error || notice}</div>}

        <div className="grid gap-7 lg:grid-cols-[.9fr_1.1fr]">
          <Card className="rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
            <CardContent className="p-6 sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f3ebe3] text-[#9b674a]"><Plus className="h-5 w-5" /></span>
                <div><h2 className="font-semibold">Create a conversation</h2><p className="text-sm text-[#737a80]">Media uploads remain private.</p></div>
              </div>
              <form className="space-y-4" onSubmit={createEpisode}>
                <label className="block space-y-1.5 text-sm font-medium">Title
                  <Input required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A conversation title" />
                </label>
                <label className="block space-y-1.5 text-sm font-medium">Description
                  <Textarea maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A note for the guest" className="min-h-24" />
                </label>
                <div className="space-y-2">
                  <span className="text-sm font-medium">Audio or video</span>
                  <input ref={mediaInputRef} type="file" accept="audio/*,video/*" className="sr-only" onChange={(event) => { void uploadMedia(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                  <Button type="button" variant="outline" className="w-full justify-start" disabled={isUploading} onClick={() => mediaInputRef.current?.click()}>
                    <Upload className="mr-2 h-4 w-4" /> {isUploading ? "Uploading…" : mediaName || "Choose private media file"}
                  </Button>
                  {mediaAttachmentId && <p className="text-xs text-[#59735f]">Private media uploaded and ready.</p>}
                </div>
                <label className="flex items-start gap-3 rounded-xl border border-[#e8e2d9] bg-[#faf8f5] p-4 text-sm leading-6 text-[#505a63]">
                  <input type="checkbox" checked={rightsAttested} onChange={(event) => setRightsAttested(event.target.checked)} className="mt-1 h-4 w-4 accent-[#80583f]" />
                  <span>I have the rights and permission to upload this conversation and share it privately with the guest I assign.</span>
                </label>
                <div className="space-y-2">
                  <span className="text-sm font-medium">Thumbnail <span className="font-normal text-[#858b90]">(optional)</span></span>
                  <input ref={thumbnailInputRef} type="file" accept="image/*" className="sr-only" onChange={(event) => { void uploadThumbnail(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                  <Button type="button" variant="outline" className="w-full justify-start" disabled={isUploading} onClick={() => thumbnailInputRef.current?.click()}>
                    <Upload className="mr-2 h-4 w-4" /> {thumbnailName || "Choose private thumbnail"}
                  </Button>
                </div>
                <Button type="submit" className="w-full rounded-full bg-[#162233] hover:bg-[#26384c]" disabled={busy || isUploading || !mediaAttachmentId || !rightsAttested}>Save draft</Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-7">
            <Card className="rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf0eb] text-[#638879]"><Mail className="h-5 w-5" /></span>
                  <div><h2 className="font-semibold">Invite a guest</h2><p className="text-sm text-[#737a80]">Only invited accounts can receive conversations.</p></div>
                </div>
                <form className="flex flex-col gap-3 sm:flex-row" onSubmit={inviteGuest}>
                  <label className="sr-only" htmlFor="podcast-invite-email">Guest email address</label>
                  <Input id="podcast-invite-email" required type="email" maxLength={254} value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="guest@example.com" />
                  <Button type="submit" disabled={busy || !inviteEmail.trim()}>Send invite</Button>
                </form>
                {invitations.length > 0 && <div className="mt-4 space-y-2 border-t border-[#eee8df] pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#737a80]">Pending invitations</p>
                  {invitations.map((invitation) => <div key={invitation.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#f7f5f0] px-3 py-2 text-sm">
                    <span className="min-w-0 truncate">{invitation.invitee_email}</span>
                    <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void revokeInvitation(invitation.id)}>Revoke</Button>
                  </div>)}
                </div>}
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf0eb] text-[#638879]"><Users className="h-5 w-5" /></span>
                  <div><h2 className="font-semibold">Assign a guest</h2><p className="text-sm text-[#737a80]">Assignments are not visible to other guests.</p></div>
                </div>
                <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={assignEpisode}>
                  <label className="sr-only" htmlFor="podcast-episode-select">Episode</label>
                  <select id="podcast-episode-select" required value={selectedEpisodeId} onChange={(event) => setSelectedEpisodeId(event.target.value)} className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">Select an episode</option>
                    {episodes.filter((episode) => episode.status !== "archived").map((episode) => <option key={episode.id} value={episode.id}>{episode.title}</option>)}
                  </select>
                  <label className="sr-only" htmlFor="podcast-guest-select">Guest</label>
                  <select id="podcast-guest-select" required value={selectedGuestId} onChange={(event) => setSelectedGuestId(event.target.value)} className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">Select a guest</option>
                    {guests.map((guest) => <option key={guest.user_id} value={guest.user_id}>{guestName(guest)}</option>)}
                  </select>
                  <Button type="submit" disabled={busy || !selectedEpisodeId || !selectedGuestId}>Assign</Button>
                </form>
                {activeAssignments.length > 0 && (
                  <div className="mt-5 space-y-2 border-t border-[#eee8df] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#737a80]">Current guest access</p>
                    {activeAssignments.map((assignment) => {
                      const guest = guests.find((item) => item.user_id === assignment.guest_user_id);
                      return <div key={assignment.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#f7f5f0] px-3 py-2 text-sm">
                        <span className="min-w-0 truncate">{guest ? guestName(guest) : "Assigned guest"}</span>
                        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void revokeAssignment(assignment.id)}>Revoke</Button>
                      </div>;
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Episodes</h2>
                <Button type="button" variant="ghost" size="sm" onClick={() => void refresh()} disabled={loading}>Refresh</Button>
              </div>
              {loading ? <p className="text-sm text-[#737a80]">Loading studio…</p> : episodes.length === 0 ? (
                <Card className="rounded-2xl border-[#e8e2d9] bg-white"><CardContent className="p-7 text-sm text-[#737a80]">Your drafts will appear here after upload.</CardContent></Card>
              ) : <div className="space-y-3">
                {episodes.map((episode) => (
                  <Card key={episode.id} className="rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
                    <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3ebe3] text-[#9b674a]">{episode.media_type === "audio" ? <AudioLines className="h-5 w-5" /> : <Video className="h-5 w-5" />}</span>
                        <div className="min-w-0"><p className="truncate font-medium">{episode.title}</p><p className="mt-1 text-xs text-[#737a80]">{assignments.filter((item) => item.episode_id === episode.id && !item.revoked_at).length} guest assignments</p>{episode.media_type === "video" && episode.status === "draft" && <p className="mt-1 text-xs text-[#737a80]" role="status">Mux: {episode.muxStatus || "waiting for processing"}</p>}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={episode.status === "published" ? "bg-[#eaf0eb] text-[#42684d] hover:bg-[#eaf0eb]" : "bg-[#f2eee8] text-[#77513d] hover:bg-[#f2eee8]"}>{episode.status}</Badge>
                        {episode.status === "draft" ? (
                          <>
                            {episode.media_type === "video" && !episode.privatePlaybackReady && <Button type="button" variant="outline" size="sm" disabled={busy || preparingEpisodeId === episode.id} onClick={() => void prepareVideoPlayback(episode)}>{preparingEpisodeId === episode.id ? "Preparing…" : "Prepare private video"}</Button>}
                            <Button type="button" size="sm" disabled={busy || !assignments.some((item) => item.episode_id === episode.id && !item.revoked_at) || (episode.media_type === "video" && (!episode.privatePlaybackReady || episode.muxStatus !== "ready"))} onClick={() => void changeStatus(episode, "published")}><Check className="mr-1 h-4 w-4" /> Publish</Button>
                          </>
                        ) : episode.status === "published" ? (
                          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void changeStatus(episode, "archived")}><Archive className="mr-1 h-4 w-4" /> Archive</Button>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
};

export default LifeJourneyManagePage;
