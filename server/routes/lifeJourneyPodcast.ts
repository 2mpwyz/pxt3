import type { Request, RequestHandler } from "express";

type RouteError = Error & { status?: number };
type SupabaseConfig = { url: string; anonKey: string; serviceRoleKey: string };
type Episode = {
  id: string;
  title: string;
  description: string | null;
  media_type: "audio" | "video";
  media_attachment_id: string;
  thumbnail_url: string | null;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  created_at: string;
};
type Attachment = {
  id: string;
  user_id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  file_type: string;
  is_public: boolean;
};

const fail = (message: string, status: number): RouteError => Object.assign(new Error(message), { status });
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const configuration = (): SupabaseConfig => {
  const url = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceRoleKey) throw fail("Podcast service configuration is incomplete", 503);
  return { url: url.replace(/\/$/, ""), anonKey, serviceRoleKey };
};

const getAuthenticatedUserId = async (authorization: string | undefined) => {
  if (!authorization?.startsWith("Bearer ")) throw fail("Authentication is required", 401);
  const { url, anonKey } = configuration();
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: authorization },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw fail("Your sign-in session has expired", 401);
  const user = await response.json() as { id?: string };
  if (!user.id || !uuidPattern.test(user.id)) throw fail("Your sign-in session could not be verified", 401);
  return user.id;
};

const serviceRequest = async <T>(table: string, query: Record<string, string>, init?: RequestInit): Promise<T> => {
  const { url, anonKey, serviceRoleKey } = configuration();
  const params = new URLSearchParams(query);
  const response = await fetch(`${url}/rest/v1/${table}?${params}`, {
    ...init,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(init?.headers || {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json().catch(() => null) as T | { message?: string } | null;
  if (!response.ok) {
    throw fail(body && typeof body === "object" && "message" in body && body.message
      ? body.message
      : "Podcast data could not be loaded", response.status >= 500 ? 500 : 400);
  }
  return body as T;
};

const requirePlatformAdmin = async (request: Request) => {
  const userId = await getAuthenticatedUserId(request.headers.authorization);
  const admins = await serviceRequest<Array<{ user_id: string }>>("platform_admins", {
    user_id: `eq.${userId}`,
    select: "user_id",
    limit: "1",
  });
  if (admins.length !== 1) throw fail("Podcast administrator access is required", 403);
  return userId;
};

const noStore = (response: Parameters<RequestHandler>[1]) => response.setHeader("Cache-Control", "private, no-store");

const sendError = (response: Parameters<RequestHandler>[1], error: unknown) => {
  const status = error && typeof error === "object" && "status" in error
    ? Number((error as RouteError).status) || 500
    : 500;
  response.status(status).json({ error: error instanceof Error ? error.message : "Podcast request failed" });
};

const loadAssignedEpisodes = async (userId: string) => {
  const assignments = await serviceRequest<Array<{ episode_id: string }>>("life_journey_episode_assignments", {
    guest_user_id: `eq.${userId}`,
    revoked_at: "is.null",
    select: "episode_id",
  });
  const episodeIds = [...new Set(assignments.map(({ episode_id }) => episode_id).filter((id) => uuidPattern.test(id)))];
  if (!episodeIds.length) return [] as Episode[];
  return serviceRequest<Episode[]>("life_journey_episodes", {
    id: `in.(${episodeIds.join(",")})`,
    status: "eq.published",
    select: "id,title,description,media_type,media_attachment_id,thumbnail_url,status,published_at,created_at",
    order: "published_at.desc",
  });
};

export const getLifeJourneyEpisodes: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const userId = await getAuthenticatedUserId(request.headers.authorization);
    const episodes = await loadAssignedEpisodes(userId);
    response.json({ episodes });
  } catch (error) {
    sendError(response, error);
  }
};

export const getLifeJourneyAdminGuests: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    await requirePlatformAdmin(request);
    const guests = await serviceRequest<Array<{ user_id: string; email: string; first_name: string | null; last_name: string | null }>>("user_profiles", {
      role: "eq.guest",
      select: "user_id,email,first_name,last_name",
      order: "first_name.asc,email.asc",
      limit: "500",
    });
    response.json({ guests });
  } catch (error) {
    sendError(response, error);
  }
};

export const getLifeJourneyAdminEpisodes: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    await requirePlatformAdmin(request);
    const episodes = await serviceRequest<Episode[]>("life_journey_episodes", {
      select: "id,title,description,media_type,media_attachment_id,thumbnail_url,status,published_at,created_at",
      order: "created_at.desc",
    });
    const assignments = await serviceRequest<Array<{ id: string; episode_id: string; guest_user_id: string; revoked_at: string | null }>>("life_journey_episode_assignments", {
      revoked_at: "is.null",
      select: "id,episode_id,guest_user_id,revoked_at",
    });
    const privatePlayback = await serviceRequest<Array<{ episode_id: string }>>("life_journey_episode_playback", {
      select: "episode_id",
    });
    const mediaAttachmentIds = [...new Set(episodes.map(({ media_attachment_id }) => media_attachment_id).filter((id) => uuidPattern.test(id)))];
    const attachments = mediaAttachmentIds.length
      ? await serviceRequest<Array<{ id: string; filename: string; file_type: string; is_public: boolean }>>("attachments", {
        id: `in.(${mediaAttachmentIds.join(",")})`,
        select: "id,filename,file_type,is_public",
      })
      : [];
    const attachmentById = new Map(attachments.map((attachment) => [attachment.id, attachment]));
    const videoStatuses = Object.fromEntries(await Promise.all(episodes
      .filter((episode) => episode.media_type === "video")
      .map(async (episode) => {
        const attachment = attachmentById.get(episode.media_attachment_id);
        if (!attachment || attachment.file_type !== "video" || attachment.is_public !== false || !attachment.filename.startsWith("life-journey-podcast/")) {
          return [episode.id, null];
        }
        const videos = await serviceRequest<Array<{ status: string }>>("video_uploads", {
          filename: `eq.${attachment.filename}`,
          select: "status",
          limit: "1",
        });
        return [episode.id, videos[0]?.status || null];
      })));
    response.json({ episodes, assignments, privatePlaybackEpisodeIds: privatePlayback.map(({ episode_id }) => episode_id), videoStatuses });
  } catch (error) {
    sendError(response, error);
  }
};

export const createLifeJourneyEpisode: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const userId = await requirePlatformAdmin(request);
    const body = request.body as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : null;
    const mediaAttachmentId = body.mediaAttachmentId;
    const thumbnailUrl = body.thumbnailUrl;
    if (body.rightsAttested !== true) throw fail("Confirm you have permission to share this conversation with its assigned guest", 400);
    if (!title || title.length > 200 || (description && description.length > 5000)
      || typeof mediaAttachmentId !== "string" || !uuidPattern.test(mediaAttachmentId)) {
      throw fail("Add a title and a valid uploaded media file", 400);
    }
    if (thumbnailUrl !== null && thumbnailUrl !== undefined && (typeof thumbnailUrl !== "string" || !/^https:\/\//.test(thumbnailUrl))) {
      throw fail("Thumbnail URL must use HTTPS", 400);
    }
    const attachments = await serviceRequest<Attachment[]>("attachments", {
      id: `eq.${mediaAttachmentId}`,
      user_id: `eq.${userId}`,
      select: "id,user_id,file_type,is_public",
      limit: "1",
    });
    const attachment = attachments[0];
    if (!attachment || attachment.is_public !== false || !["audio", "video"].includes(attachment.file_type)) {
      throw fail("Upload an audio or video file before creating an episode", 400);
    }
    const created = await serviceRequest<Episode[]>("life_journey_episodes", {}, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        title,
        description,
        media_type: attachment.file_type,
        media_attachment_id: mediaAttachmentId,
        thumbnail_url: thumbnailUrl || null,
        created_by: userId,
        rights_attested_by: userId,
        rights_attested_at: new Date().toISOString(),
        status: "draft",
      }),
    });
    response.status(201).json({ episode: created[0] });
  } catch (error) {
    sendError(response, error);
  }
};

export const assignLifeJourneyEpisode: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const userId = await requirePlatformAdmin(request);
    const body = request.body as Record<string, unknown>;
    const episodeId = body.episodeId;
    const guestUserId = body.guestUserId;
    if (typeof episodeId !== "string" || !uuidPattern.test(episodeId)
      || typeof guestUserId !== "string" || !uuidPattern.test(guestUserId)) {
      throw fail("Choose an episode and a guest account", 400);
    }
    const guests = await serviceRequest<Array<{ user_id: string }>>("user_profiles", {
      user_id: `eq.${guestUserId}`,
      role: "eq.guest",
      select: "user_id",
      limit: "1",
    });
    if (!guests.length) throw fail("Guest account was not found", 404);
    const existingAssignments = await serviceRequest<Array<{ id: string }>>("life_journey_episode_assignments", {
      episode_id: `eq.${episodeId}`,
      guest_user_id: `eq.${guestUserId}`,
      revoked_at: "is.null",
      select: "id",
      limit: "1",
    });
    if (existingAssignments[0]) {
      response.json({ assignment: existingAssignments[0] });
      return;
    }
    const assignments = await serviceRequest<Array<{ id: string }>>("life_journey_episode_assignments", {}, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ episode_id: episodeId, guest_user_id: guestUserId, assigned_by: userId, revoked_at: null }),
    });
    response.status(201).json({ assignment: assignments[0] || null });
  } catch (error) {
    sendError(response, error);
  }
};

export const updateLifeJourneyEpisode: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    await requirePlatformAdmin(request);
    const { episodeId } = request.params;
    if (!uuidPattern.test(episodeId)) throw fail("Episode was not found", 404);
    const status = request.body?.status;
    if (status !== "published" && status !== "archived" && status !== "draft") {
      throw fail("Choose a valid episode status", 400);
    }
    if (status === "published") {
      const episodes = await serviceRequest<Array<{ rights_attested_at: string | null; media_type: "audio" | "video"; media_attachment_id: string }>>("life_journey_episodes", {
        id: `eq.${episodeId}`,
        select: "rights_attested_at,media_type,media_attachment_id",
        limit: "1",
      });
      if (!episodes[0]) throw fail("Episode was not found", 404);
      if (!episodes[0].rights_attested_at) throw fail("Confirm the content rights before publishing", 400);
      const attachments = await serviceRequest<Array<{ filename: string; file_type: string; is_public: boolean }>>("attachments", {
        id: `eq.${episodes[0].media_attachment_id}`,
        select: "filename,file_type,is_public",
        limit: "1",
      });
      const attachment = attachments[0];
      if (!attachment || attachment.is_public !== false || attachment.file_type !== episodes[0].media_type) {
        throw fail("Episode media must remain private before publishing", 400);
      }
      if (episodes[0].media_type === "video") {
        const videos = await serviceRequest<Array<{ asset_id: string | null; status: string }>>("video_uploads", {
          filename: `eq.${attachment.filename}`,
          select: "asset_id,status",
          limit: "1",
        });
        if (videos[0]?.status !== "ready" || !videos[0].asset_id) throw fail("Wait for Mux processing to finish before publishing", 409);
        const playback = await serviceRequest<Array<{ episode_id: string }>>("life_journey_episode_playback", {
          episode_id: `eq.${episodeId}`,
          select: "episode_id",
          limit: "1",
        });
        if (!playback.length) throw fail("Prepare signed video playback before publishing", 400);
      }
      const assignments = await serviceRequest<Array<{ id: string }>>("life_journey_episode_assignments", {
        episode_id: `eq.${episodeId}`,
        revoked_at: "is.null",
        select: "id",
        limit: "1",
      });
      if (!assignments.length) throw fail("Assign the episode to a guest before publishing", 400);
    }
    const updated = await serviceRequest<Episode[]>("life_journey_episodes", {
      id: `eq.${episodeId}`,
      select: "id,title,status,published_at",
    }, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!updated[0]) throw fail("Episode was not found", 404);
    response.json({ episode: updated[0] });
  } catch (error) {
    sendError(response, error);
  }
};

export const revokeLifeJourneyAssignment: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    await requirePlatformAdmin(request);
    const { assignmentId } = request.params;
    if (!uuidPattern.test(assignmentId)) throw fail("Assignment was not found", 404);
    const assignments = await serviceRequest<Array<{ id: string }>>("life_journey_episode_assignments", {
      id: `eq.${assignmentId}`,
      select: "id",
    }, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ revoked_at: new Date().toISOString() }),
    });
    if (!assignments[0]) throw fail("Assignment was not found", 404);
    response.json({ revoked: true });
  } catch (error) {
    sendError(response, error);
  }
};
