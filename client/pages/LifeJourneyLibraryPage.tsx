import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AudioLines, LockKeyhole, Play, ShieldCheck } from "lucide-react";
import MuxVideoPlayer from "../components/MuxVideoPlayer";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { supabase } from "../lib/supabase";

type Episode = {
  id: string;
  title: string;
  description: string | null;
  media_type: "audio" | "video";
  thumbnail_url: string | null;
  published_at: string;
};

type Playback = {
  mediaType: "audio" | "video";
  status?: string;
  url?: string;
  mimeType?: string;
  playbackId?: string;
  playbackToken?: string;
};

const requestHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Please sign in to continue.");
  return { Authorization: `Bearer ${session.access_token}` };
};

const getPlayback = async (episodeId: string): Promise<Playback> => {
  const headers = await requestHeaders();
  const response = await fetch("https://us-central1-speshio.cloudfunctions.net/createLifeJourneyEpisodePlaybackUrl", {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ episodeId }),
  });
  if (!response.ok) throw new Error("This conversation is not available right now.");
  return response.json() as Promise<Playback>;
};

const LifeJourneyLibraryPage = () => {
  const navigate = useNavigate();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [loading, setLoading] = useState(true);
  const [playbackLoading, setPlaybackLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const headers = await requestHeaders();
        const response = await fetch("/api/life-journey/episodes", { headers, cache: "no-store" });
        if (response.status === 401) {
          navigate(`/login?returnTo=${encodeURIComponent("/podcasts")}`, { replace: true });
          return;
        }
        if (!response.ok) throw new Error("Your private library could not be loaded.");
        const result = await response.json() as { episodes: Episode[] };
        if (active) setEpisodes(result.episodes);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Your private library could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [navigate]);

  const openEpisode = async (episode: Episode) => {
    setSelectedEpisode(episode);
    setPlayback(null);
    setPlaybackLoading(true);
    setError("");
    try {
      setPlayback(await getPlayback(episode.id));
    } catch (playbackError) {
      setError(playbackError instanceof Error ? playbackError.message : "This conversation is not available right now.");
    } finally {
      setPlaybackLoading(false);
    }
  };

  useEffect(() => {
    if (selectedEpisode?.media_type !== "video" || !playback?.playbackId || !playback.playbackToken) return;
    let active = true;
    const refreshPlayback = async () => {
      try {
        const renewed = await getPlayback(selectedEpisode.id);
        if (!active) return;
        if (renewed.status !== "ready" || !renewed.playbackId || !renewed.playbackToken) {
          setPlayback(null);
          setError("Private video playback is no longer available.");
          return;
        }
        setPlayback(renewed);
      } catch {
        if (!active) return;
        setPlayback(null);
        setError("Private video playback could not be refreshed.");
      }
    };
    const interval = window.setInterval(() => { void refreshPlayback(); }, 120_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [playback?.playbackId, playback?.playbackToken, selectedEpisode]);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f7f5f0] px-4 py-10 text-[#17212d] sm:px-6 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 flex flex-col gap-5 border-b border-[#e6dfd6] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge className="mb-4 bg-[#e9e2d8] text-[#77513d] hover:bg-[#e9e2d8]">
              <LockKeyhole className="mr-1.5 h-3.5 w-3.5" /> Personal library
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your Life Journey conversations</h1>
            <p className="mt-3 max-w-2xl text-[#626a72]">A quiet place for the conversations shared with you. This library does not include a public feed or guest directory.</p>
          </div>
          <Link to="/" className="text-sm font-medium text-[#80583f] hover:underline">About Life Journey Podcast</Link>
        </header>

        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
          <section aria-label="Your assigned conversations">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Shared with you</h2>
              <span className="text-sm text-[#737a80]">{episodes.length} {episodes.length === 1 ? "conversation" : "conversations"}</span>
            </div>
            {loading ? (
              <div className="rounded-2xl border border-[#e8e2d9] bg-white p-8 text-sm text-[#626a72]" aria-busy="true">Loading your library…</div>
            ) : error && episodes.length === 0 ? (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
            ) : episodes.length === 0 ? (
              <Card className="rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
                <CardContent className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f3ebe3] text-[#9b674a]"><AudioLines className="h-6 w-6" /></div>
                  <h3 className="font-semibold">Your listening space is ready</h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-[#626a72]">When a conversation is prepared and shared with your account, it will appear here. No one else’s library is shown.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {episodes.map((episode) => (
                  <button
                    key={episode.id}
                    type="button"
                    onClick={() => void openEpisode(episode)}
                    aria-pressed={selectedEpisode?.id === episode.id}
                    className={`flex w-full items-center gap-4 rounded-2xl border bg-white p-3 text-left transition hover:border-[#b67b55]/50 hover:shadow-sm ${selectedEpisode?.id === episode.id ? "border-[#9b674a] ring-1 ring-[#9b674a]/20" : "border-[#e8e2d9]"}`}
                  >
                    {episode.thumbnail_url ? (
                      <img src={episode.thumbnail_url} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-[#e9e2d8] text-[#9b674a]"><AudioLines className="h-7 w-7" /></span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{episode.title}</span>
                      <span className="mt-1 block text-sm text-[#737a80]">{episode.media_type === "audio" ? "Audio conversation" : "Video conversation"}</span>
                      <span className="mt-2 block text-xs text-[#8a8f94]">{new Date(episode.published_at).toLocaleDateString()}</span>
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#162233] text-white"><Play className="ml-0.5 h-4 w-4" /></span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section aria-label="Selected conversation" className="min-w-0">
            {selectedEpisode ? (
              <Card className="overflow-hidden rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
                {selectedEpisode.media_type === "video" && playback?.playbackId && playback.playbackToken ? (
                  <MuxVideoPlayer
                    key={selectedEpisode.id}
                    initialPlaybackId={playback.playbackId}
                    initialVideoStatus="ready"
                    initialAspectRatio={16 / 9}
                    playbackToken={playback.playbackToken}
                  />
                ) : selectedEpisode.media_type === "video" && (
                  <div className="flex aspect-video items-center justify-center bg-[#162233] text-sm text-white/70">
                    {playbackLoading || playback?.status === "pending" ? "Preparing your video…" : "Video playback is unavailable."}
                  </div>
                )}
                <CardContent className="p-6 sm:p-8">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9b674a]">
                    <ShieldCheck className="h-4 w-4" /> Shared privately with your account
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight">{selectedEpisode.title}</h2>
                  {selectedEpisode.description && <p className="mt-3 whitespace-pre-wrap leading-7 text-[#626a72]">{selectedEpisode.description}</p>}
                  {selectedEpisode.media_type === "audio" && (
                    <div className="mt-7 rounded-2xl bg-[#f3f0eb] p-5">
                      {playbackLoading ? <p className="mb-3 text-sm text-[#626a72]">Preparing your audio…</p> : null}
                      {playback?.url ? <audio key={playback.url} controls preload="none" className="w-full" src={playback.url}>{"Your browser does not support audio playback."}</audio> : null}
                    </div>
                  )}
                  {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
                  <p className="mt-6 border-t border-[#eee8df] pt-4 text-xs leading-5 text-[#858b90]">Your conversation is intended for your personal listening. Please contact the host before sharing it beyond this space.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed border-[#d9d0c5] bg-white/60 p-8 text-center text-sm text-[#737a80]">
                Choose a conversation to listen or watch.
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default LifeJourneyLibraryPage;
