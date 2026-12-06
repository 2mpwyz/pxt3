import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  acceptLifeJourneyGuestInvitation,
  assignLifeJourneyEpisode,
  getLifeJourneyEpisodes,
  getLifeJourneyAdminEpisodes,
  updateLifeJourneyEpisode,
} from "./lifeJourneyPodcast";

const guestA = "f4a136aa-98b5-4ab3-85ef-1dc18a2f0510";
const episodeA = "84d33ac1-a42d-44f6-9f3f-8677731cc1ec";
const episodeB = "e1d8849e-faaa-4d43-b09b-a2ddbc059765";
const showId = "e786d17a-d462-44cc-bd60-92dab8a786e6";
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const invoke = async (
  handler: typeof getLifeJourneyEpisodes | typeof getLifeJourneyAdminEpisodes | typeof updateLifeJourneyEpisode | typeof assignLifeJourneyEpisode | typeof acceptLifeJourneyGuestInvitation,
  options: { headers?: Record<string, string>; params?: Record<string, string>; body?: unknown } = {},
) => {
  const result = { statusCode: 200, body: null as unknown, headers: new Map<string, string>() };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); return this; },
    status(code: number) { result.statusCode = code; return this; },
    json(value: unknown) { result.body = value; return this; },
  };
  await handler({ headers: options.headers ?? {}, params: options.params ?? {}, body: options.body ?? {} } as unknown as Parameters<typeof handler>[0], response as unknown as Parameters<typeof handler>[1], (() => undefined) as Parameters<typeof handler>[2]);
  return result;
};

describe("Life Journey podcast access", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://supabase.example.test");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-key");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns only published episodes assigned to the signed-in guest", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA, email: "guest@example.com" });
      if (url.pathname.endsWith("/life_journey_podcast_shows")) return jsonResponse([{ id: showId }]);
      if (url.pathname.endsWith("/life_journey_episode_invitations")) {
        expect(url.searchParams.get("normalized_email")).toBe("eq.guest@example.com");
        return jsonResponse([{ id: "89a34acd-4b23-4a32-9d96-c54cbd0b211a" }]);
      }
      if (url.pathname.endsWith("/life_journey_episode_assignments")) {
        expect(url.searchParams.get("guest_user_id")).toBe(`eq.${guestA}`);
        expect(url.searchParams.get("revoked_at")).toBe("is.null");
        return jsonResponse([{ episode_id: episodeA }]);
      }
      if (url.pathname.endsWith("/life_journey_episodes")) {
        expect(url.searchParams.get("id")).toBe(`in.(${episodeA})`);
        expect(url.searchParams.get("show_id")).toBe(`eq.${showId}`);
        expect(url.searchParams.get("status")).toBe("eq.published");
        return jsonResponse([{ id: episodeA, title: "A private story", media_type: "audio" }]);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await invoke(getLifeJourneyEpisodes, { headers: { authorization: "Bearer guest-token" } });

    expect(result.statusCode).toBe(200);
    expect(result.headers.get("Cache-Control")).toBe("private, no-store");
    expect(result.body).toMatchObject({ episodes: [{ id: episodeA, title: "A private story" }] });
    expect(JSON.stringify(result.body)).not.toContain(episodeB);
  });

  it("blocks publishing a video until Mux processing is ready", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA });
      if (url.pathname.endsWith("/life_journey_podcast_shows")) return jsonResponse([{ id: showId }]);
      if (url.pathname.endsWith("/life_journey_show_admins")) return jsonResponse([{ user_id: guestA }]);
      if (url.pathname.endsWith("/life_journey_episodes")) {
        if (init?.method === "PATCH") throw new Error("An unprocessed video must not be published");
        return jsonResponse([{ rights_attested_at: "2026-01-01T00:00:00.000Z", media_type: "video", media_attachment_id: "a61f28e0-41a2-4dc2-9d2f-192309a5c376" }]);
      }
      if (url.pathname.endsWith("/attachments")) {
        return jsonResponse([{ filename: "life-journey-podcast/ef987e68-bdb2-4efb-9e34-8e27867b0dd7.mp4", file_type: "video", is_public: false }]);
      }
      if (url.pathname.endsWith("/video_uploads")) return jsonResponse([{ status: "processing", asset_id: null }]);
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await invoke(updateLifeJourneyEpisode, {
      headers: { authorization: "Bearer admin-token" },
      params: { episodeId: episodeA },
      body: { status: "published" },
    });

    expect(result.statusCode).toBe(409);
    expect(result.body).toMatchObject({ error: "Wait for Mux processing to finish before publishing" });
  });

  it("does not allow assignment to a guest without an accepted invitation", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA });
      if (url.pathname.endsWith("/life_journey_podcast_shows")) return jsonResponse([{ id: showId }]);
      if (url.pathname.endsWith("/life_journey_show_admins")) return jsonResponse([{ user_id: guestA }]);
      if (url.pathname.endsWith("/life_journey_episodes")) return jsonResponse([{ id: episodeA }]);
      if (url.pathname.endsWith("/life_journey_episode_invitations")) return jsonResponse([]);
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await invoke(assignLifeJourneyEpisode, {
      headers: { authorization: "Bearer admin-token" },
      body: { episodeId: episodeA, guestUserId: episodeB },
    });

    expect(result.statusCode).toBe(403);
    expect(result.body).toMatchObject({ error: "Guest account must accept a Life Journey Podcast invitation first" });
  });

  it("accepts an invitation only for the matching authenticated email", async () => {
    const invitationId = "f31d5d95-0f3a-4608-8fbb-8a9ef965b46d";
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA, email: "guest@example.com" });
      if (url.pathname.endsWith("/life_journey_episode_invitations")) {
        if (init?.method === "PATCH") {
          expect(JSON.parse(String(init.body))).toMatchObject({ status: "accepted", invitee_user_id: guestA });
          return jsonResponse([{ id: invitationId }]);
        }
        return jsonResponse([{ id: invitationId, normalized_email: "guest@example.com", status: "pending", expires_at: new Date(Date.now() + 60_000).toISOString(), invitee_user_id: guestA }]);
      }
      if (url.pathname.endsWith("/user_profiles")) return jsonResponse([{ role: "guest" }]);
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await invoke(acceptLifeJourneyGuestInvitation, {
      headers: { authorization: "Bearer guest-token" },
      body: { invitationId },
    });

    expect(result.statusCode).toBe(200);
    expect(result.body).toMatchObject({ accepted: true });
  });

  it("does not allow a non-admin to read the studio guest directory", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA });
      if (url.pathname.endsWith("/life_journey_podcast_shows")) return jsonResponse([{ id: showId }]);
      if (url.pathname.endsWith("/life_journey_show_admins")) return jsonResponse([]);
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await invoke(getLifeJourneyAdminEpisodes, { headers: { authorization: "Bearer guest-token" } });

    expect(result.statusCode).toBe(403);
    expect(result.body).toMatchObject({ error: "Podcast administrator access is required" });
  });
});
