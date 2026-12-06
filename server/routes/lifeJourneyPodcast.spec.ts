import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getLifeJourneyEpisodes,
  getLifeJourneyAdminEpisodes,
} from "./lifeJourneyPodcast";

const guestA = "f4a136aa-98b5-4ab3-85ef-1dc18a2f0510";
const episodeA = "84d33ac1-a42d-44f6-9f3f-8677731cc1ec";
const episodeB = "e1d8849e-faaa-4d43-b09b-a2ddbc059765";
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const invoke = async (
  handler: typeof getLifeJourneyEpisodes | typeof getLifeJourneyAdminEpisodes,
  options: { headers?: Record<string, string>; params?: Record<string, string> } = {},
) => {
  const result = { statusCode: 200, body: null as unknown, headers: new Map<string, string>() };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); return this; },
    status(code: number) { result.statusCode = code; return this; },
    json(value: unknown) { result.body = value; return this; },
  };
  await handler({ headers: options.headers ?? {}, params: options.params ?? {} } as unknown as Parameters<typeof handler>[0], response as unknown as Parameters<typeof handler>[1], (() => undefined) as Parameters<typeof handler>[2]);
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
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA });
      if (url.pathname.endsWith("/life_journey_episode_assignments")) {
        expect(url.searchParams.get("guest_user_id")).toBe(`eq.${guestA}`);
        expect(url.searchParams.get("revoked_at")).toBe("is.null");
        return jsonResponse([{ episode_id: episodeA }]);
      }
      if (url.pathname.endsWith("/life_journey_episodes")) {
        expect(url.searchParams.get("id")).toBe(`in.(${episodeA})`);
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

  it("does not allow a non-admin to read the studio guest directory", async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) return jsonResponse({ id: guestA });
      if (url.pathname.endsWith("/platform_admins")) return jsonResponse([]);
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await invoke(getLifeJourneyAdminEpisodes, { headers: { authorization: "Bearer guest-token" } });

    expect(result.statusCode).toBe(403);
    expect(result.body).toMatchObject({ error: "Podcast administrator access is required" });
  });
});
