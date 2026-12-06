import type { Request, RequestHandler } from "express";

import { createHash, randomBytes } from "node:crypto";

type RouteError = Error & { status?: number };
type SupabaseConfig = { url: string; anonKey: string; serviceRoleKey: string };
type Episode = {
  id: string;
  title: string;
  description: string | null;
  media_type: "audio" | "video";
  media_attachment_id: string;
  thumbnail_attachment_id: string | null;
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

const getAuthenticatedUser = async (authorization: string | undefined) => {
  if (!authorization?.startsWith("Bearer ")) throw fail("Authentication is required", 401);
  const { url, anonKey } = configuration();
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: authorization },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw fail("Your sign-in session has expired", 401);
  const user = await response.json() as { id?: string; email?: string };
  if (!user.id || !uuidPattern.test(user.id)) throw fail("Your sign-in session could not be verified", 401);
  return { id: user.id, email: user.email?.trim().toLowerCase() || "" };
};

const getAuthenticatedUserId = async (authorization: string | undefined) => (await getAuthenticatedUser(authorization)).id;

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

const requireLifeJourneyShowAdmin = async (request: Request) => {
  const userId = await getAuthenticatedUserId(request.headers.authorization);
  const shows = await serviceRequest<Array<{ id: string }>>("life_journey_podcast_shows", {
    slug: "eq.life-journey",
    is_active: "eq.true",
    select: "id",
    limit: "1",
  });
  const showId = shows[0]?.id;
  if (!showId) throw fail("Life Journey Podcast is not configured", 503);
  const admins = await serviceRequest<Array<{ user_id: string }>>("life_journey_show_admins", {
    show_id: `eq.${showId}`,
    user_id: `eq.${userId}`,
    select: "user_id",
    limit: "1",
  });
  if (admins.length !== 1) throw fail("Podcast administrator access is required", 403);
  return { userId, showId };
};

const getLifeJourneyShow = async () => {
  const shows = await serviceRequest<Array<{ id: string }>>("life_journey_podcast_shows", {
    slug: "eq.life-journey",
    is_active: "eq.true",
    select: "id",
    limit: "1",
  });
  if (!shows[0]) throw fail("Life Journey Podcast is not configured", 503);
  return shows[0].id;
};

const noStore = (response: Parameters<RequestHandler>[1]) => response.setHeader("Cache-Control", "private, no-store");

const sendError = (response: Parameters<RequestHandler>[1], error: unknown) => {
  const status = error && typeof error === "object" && "status" in error
    ? Number((error as RouteError).status) || 500
    : 500;
  response.status(status).json({ error: error instanceof Error ? error.message : "Podcast request failed" });
};

const loadAssignedEpisodes = async (user: { id: string; email: string }) => {
  const showId = await getLifeJourneyShow();
  if (!user.email) return [] as Episode[];
  const invitations = await serviceRequest<Array<{ id: string }>>("life_journey_episode_invitations", {
    show_id: `eq.${showId}`,
    invitee_user_id: `eq.${user.id}`,
    normalized_email: `eq.${user.email}`,
    status: "eq.accepted",
    revoked_at: "is.null",
    select: "id",
    limit: "1",
  });
  if (!invitations.length) return [] as Episode[];
  const assignments = await serviceRequest<Array<{ episode_id: string }>>("life_journey_episode_assignments", {
    guest_user_id: `eq.${user.id}`,
    revoked_at: "is.null",
    select: "episode_id",
  });
  const episodeIds = [...new Set(assignments.map(({ episode_id }) => episode_id).filter((id) => uuidPattern.test(id)))];
  if (!episodeIds.length) return [] as Episode[];
  return serviceRequest<Episode[]>("life_journey_episodes", {
    id: `in.(${episodeIds.join(",")})`,
    show_id: `eq.${showId}`,
    status: "eq.published",
    select: "id,title,description,media_type,media_attachment_id,thumbnail_attachment_id,status,published_at,created_at",
    order: "published_at.desc",
  });
};

export const getLifeJourneyEpisodes: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const user = await getAuthenticatedUser(request.headers.authorization);
    const episodes = await loadAssignedEpisodes(user);
    response.json({ episodes });
  } catch (error) {
    sendError(response, error);
  }
};

export const getLifeJourneyAdminGuests: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const { showId } = await requireLifeJourneyShowAdmin(request);
    const invitations = await serviceRequest<Array<{ id: string; invitee_email: string; invitee_user_id: string | null; status: string; expires_at: string }>>("life_journey_episode_invitations", {
      show_id: `eq.${showId}`,
      status: "in.(pending,accepted)",
      revoked_at: "is.null",
      select: "id,invitee_email,invitee_user_id,status,expires_at",
      order: "created_at.desc",
      limit: "500",
    });
    const userIds = [...new Set(invitations.map(({ invitee_user_id }) => invitee_user_id).filter((id): id is string => Boolean(id)))];
    const profiles = userIds.length
      ? await serviceRequest<Array<{ user_id: string; email: string; first_name: string | null; last_name: string | null }>>("user_profiles", {
        user_id: `in.(${userIds.join(",")})`,
        role: "eq.guest",
        select: "user_id,email,first_name,last_name",
        limit: "500",
      })
      : [];
    const profilesByUserId = new Map(profiles.map((profile) => [profile.user_id, profile]));
    const guests = invitations.flatMap((invitation) => {
      if (invitation.status !== "accepted" || !invitation.invitee_user_id) return [];
      const profile = profilesByUserId.get(invitation.invitee_user_id);
      if (!profile) return [];
      return [{ ...profile, invitation_id: invitation.id, invitation_status: invitation.status as "pending" | "accepted" }];
    });
    response.json({ guests, invitations: invitations.filter((invitation) => invitation.status === "pending") });
  } catch (error) {
    sendError(response, error);
  }
};

export const createLifeJourneyGuestInvitation: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const { userId, showId } = await requireLifeJourneyShowAdmin(request);
    const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw fail("Enter a valid guest email address", 400);
    }
    const appUrl = process.env.LIFE_JOURNEY_APP_URL;
    if (!appUrl) throw fail("Podcast invitation links are not configured", 503);
    let invitationUrl: URL;
    try {
      const baseUrl = new URL(appUrl);
      if (baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost") throw new Error("HTTPS required");
      invitationUrl = new URL("/podcast/accept", baseUrl);
    } catch {
      throw fail("Podcast invitation links are not configured correctly", 503);
    }
    const existingProfiles = await serviceRequest<Array<{ user_id: string; role: string }>>("user_profiles", {
      email: `eq.${email}`,
      select: "user_id,role",
      limit: "1",
    });
    const existingGuest = existingProfiles.find((profile) => profile.role === "guest");
    if (existingProfiles.length && !existingGuest) throw fail("Only guest accounts can be invited to this podcast", 409);
    const existingInvitations = await serviceRequest<Array<{ id: string; expires_at: string }>>("life_journey_episode_invitations", {
      show_id: `eq.${showId}`,
      normalized_email: `eq.${email}`,
      status: "eq.pending",
      revoked_at: "is.null",
      select: "id,expires_at",
      limit: "1",
    });
    if (existingInvitations[0] && Date.parse(existingInvitations[0].expires_at) > Date.now()) {
      throw fail("An invitation for this email is already pending", 409);
    }
    if (existingInvitations[0]) {
      await serviceRequest("life_journey_episode_invitations", { id: `eq.${existingInvitations[0].id}` }, {
        method: "PATCH",
        body: JSON.stringify({ status: "revoked", revoked_at: new Date().toISOString() }),
      });
    }
    const invitations = await serviceRequest<Array<{ id: string }>>("life_journey_episode_invitations", {}, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        show_id: showId,
        invitee_email: email,
        normalized_email: email,
        invitee_user_id: existingGuest?.user_id || null,
        status: "pending",
        invited_by: userId,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    });
    const invitationId = invitations[0]?.id;
    if (!invitationId) throw fail("Invitation could not be created", 500);
    invitationUrl.searchParams.set("invitationId", invitationId);
    const { url, anonKey, serviceRoleKey } = configuration();
    const inviteEndpoint = existingGuest ? "otp" : "invite";
    const inviteResponse = await fetch(`${url}/auth/v1/${inviteEndpoint}?redirect_to=${encodeURIComponent(invitationUrl.toString())}`, {
      method: "POST",
      headers: { apikey: anonKey, Authorization: `Bearer ${serviceRoleKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(existingGuest ? { email, create_user: false } : { email, data: { role: "guest" } }),
      signal: AbortSignal.timeout(15_000),
    });
    const inviteData = await inviteResponse.json().catch(() => null) as { id?: string } | null;
    const inviteeUserId = existingGuest?.user_id || inviteData?.id;
    if (!inviteResponse.ok || !inviteeUserId || !uuidPattern.test(inviteeUserId)) {
      await serviceRequest("life_journey_episode_invitations", { id: `eq.${invitationId}` }, {
        method: "PATCH",
        body: JSON.stringify({ status: "failed" }),
      });
      throw fail(inviteResponse.status === 422
        ? "That email already has an account. Select the guest from the existing guest list."
        : "Supabase could not send the invitation email", inviteResponse.status === 422 ? 409 : 502);
    }
    await serviceRequest("life_journey_episode_invitations", { id: `eq.${invitationId}` }, {
      method: "PATCH",
      body: JSON.stringify({ invitee_user_id: inviteeUserId }),
    });
    response.status(201).json({ invitation: { id: invitationId, email, status: "pending" } });
  } catch (error) {
    sendError(response, error);
  }
};

export const acceptLifeJourneyGuestInvitation: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const user = await getAuthenticatedUser(request.headers.authorization);
    const invitationId = request.body?.invitationId;
    if (!user.email || typeof invitationId !== "string" || !uuidPattern.test(invitationId)) {
      throw fail("A valid signed-in invitation is required", 400);
    }
    const invitations = await serviceRequest<Array<{ id: string; normalized_email: string; status: string; expires_at: string; invitee_user_id: string | null }>>("life_journey_episode_invitations", {
      id: `eq.${invitationId}`,
      select: "id,normalized_email,status,expires_at,invitee_user_id",
      limit: "1",
    });
    const invitation = invitations[0];
    if (!invitation || invitation.normalized_email !== user.email || invitation.status !== "pending" || Date.parse(invitation.expires_at) <= Date.now()) {
      throw fail("This invitation is invalid or expired", 403);
    }
    if (invitation.invitee_user_id && invitation.invitee_user_id !== user.id) throw fail("This invitation belongs to another account", 403);
    const profiles = await serviceRequest<Array<{ role: string }>>("user_profiles", {
      user_id: `eq.${user.id}`,
      select: "role",
      limit: "1",
    });
    if (!profiles.length || profiles[0].role !== "guest") throw fail("This account cannot join the podcast as a guest", 403);
    const accepted = await serviceRequest<Array<{ id: string }>>("life_journey_episode_invitations", {
      id: `eq.${invitationId}`,
      status: "eq.pending",
      revoked_at: "is.null",
      expires_at: `gt.${new Date().toISOString()}`,
      select: "id",
    }, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status: "accepted", invitee_user_id: user.id, accepted_at: new Date().toISOString() }),
    });
    if (!accepted.length) throw fail("This invitation has already been used or expired", 409);
    response.json({ accepted: true });
  } catch (error) {
    sendError(response, error);
  }
};

export const revokeLifeJourneyGuestInvitation: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const { showId } = await requireLifeJourneyShowAdmin(request);
    const { invitationId } = request.params;
    if (!uuidPattern.test(invitationId)) throw fail("Invitation was not found", 404);
    const invitations = await serviceRequest<Array<{ id: string }>>("life_journey_episode_invitations", {
      id: `eq.${invitationId}`,
      show_id: `eq.${showId}`,
      status: "eq.pending",
      select: "id",
    }, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status: "revoked", revoked_at: new Date().toISOString() }),
    });
    if (!invitations.length) throw fail("Pending invitation was not found", 404);
    response.json({ revoked: true });
  } catch (error) {
    sendError(response, error);
  }
};

export const getLifeJourneyAdminEpisodes: RequestHandler = async (request, response) => {
  noStore(response);
  try {
    const { showId } = await requireLifeJourneyShowAdmin(request);
    const episodes = await serviceRequest<Episode[]>("life_journey_episodes", {
      show_id: `eq.${showId}`,
      select: "id,title,description,media_type,media_attachment_id,thumbnail_attachment_id,status,published_at,created_at",
      order: "created_at.desc",
    });
    const episodeIds = episodes.map(({ id }) => id);
    const assignments = episodeIds.length
      ? await serviceRequest<Array<{ id: string; episode_id: string; guest_user_id: string; revoked_at: string | null }>>("life_journey_episode_assignments", {
        episode_id: `in.(${episodeIds.join(",")})`,
        revoked_at: "is.null",
        select: "id,episode_id,guest_user_id,revoked_at",
      })
      : [];
    const privatePlayback = episodeIds.length
      ? await serviceRequest<Array<{ episode_id: string }>>("life_journey_episode_playback", {
        episode_id: `in.(${episodeIds.join(",")})`,
        select: "episode_id",
      })
      : [];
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
    const { userId, showId } = await requireLifeJourneyShowAdmin(request);
    const body = request.body as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : null;
    const mediaAttachmentId = body.mediaAttachmentId;
    const thumbnailAttachmentId = body.thumbnailAttachmentId;
    if (body.rightsAttested !== true) throw fail("Confirm you have permission to share this conversation with its assigned guest", 400);
    if (!title || title.length > 200 || (description && description.length > 5000)
      || typeof mediaAttachmentId !== "string" || !uuidPattern.test(mediaAttachmentId)) {
      throw fail("Add a title and a valid uploaded media file", 400);
    }
    if (thumbnailAttachmentId !== null && thumbnailAttachmentId !== undefined
      && (typeof thumbnailAttachmentId !== "string" || !uuidPattern.test(thumbnailAttachmentId))) {
      throw fail("Choose a valid private thumbnail", 400);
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
    if (thumbnailAttachmentId) {
      const thumbnails = await serviceRequest<Array<{ id: string; user_id: string; file_type: string; is_public: boolean }>>("attachments", {
        id: `eq.${thumbnailAttachmentId}`,
        user_id: `eq.${userId}`,
        select: "id,user_id,file_type,is_public",
        limit: "1",
      });
      if (!thumbnails[0] || thumbnails[0].file_type !== "image" || thumbnails[0].is_public !== false) {
        throw fail("Upload a private image for the thumbnail", 400);
      }
    }
    const created = await serviceRequest<Episode[]>("life_journey_episodes", {}, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        show_id: showId,
        title,
        description,
        media_type: attachment.file_type,
        media_attachment_id: mediaAttachmentId,
        thumbnail_url: null,
        thumbnail_attachment_id: thumbnailAttachmentId || null,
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
    const { userId, showId } = await requireLifeJourneyShowAdmin(request);
    const body = request.body as Record<string, unknown>;
    const episodeId = body.episodeId;
    const guestUserId = body.guestUserId;
    if (typeof episodeId !== "string" || !uuidPattern.test(episodeId)
      || typeof guestUserId !== "string" || !uuidPattern.test(guestUserId)) {
      throw fail("Choose an episode and a guest account", 400);
    }
    const episodes = await serviceRequest<Array<{ id: string }>>("life_journey_episodes", {
      id: `eq.${episodeId}`,
      show_id: `eq.${showId}`,
      select: "id",
      limit: "1",
    });
    if (!episodes.length) throw fail("Episode was not found", 404);
    const guests = await serviceRequest<Array<{ invitee_user_id: string }>>("life_journey_episode_invitations", {
      show_id: `eq.${showId}`,
      invitee_user_id: `eq.${guestUserId}`,
      status: "eq.accepted",
      revoked_at: "is.null",
      select: "invitee_user_id",
      limit: "1",
    });
    if (!guests.length) throw fail("Guest account must accept a Life Journey Podcast invitation first", 403);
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
    const { showId } = await requireLifeJourneyShowAdmin(request);
    const { episodeId } = request.params;
    if (!uuidPattern.test(episodeId)) throw fail("Episode was not found", 404);
    const status = request.body?.status;
    if (status !== "published" && status !== "archived" && status !== "draft") {
      throw fail("Choose a valid episode status", 400);
    }
    if (status === "published") {
      const episodes = await serviceRequest<Array<{ rights_attested_at: string | null; media_type: "audio" | "video"; media_attachment_id: string }>>("life_journey_episodes", {
        id: `eq.${episodeId}`,
        show_id: `eq.${showId}`,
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
      show_id: `eq.${showId}`,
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
    const { showId } = await requireLifeJourneyShowAdmin(request);
    const { assignmentId } = request.params;
    if (!uuidPattern.test(assignmentId)) throw fail("Assignment was not found", 404);
    const assignments = await serviceRequest<Array<{ id: string; episode_id: string }>>("life_journey_episode_assignments", {
      id: `eq.${assignmentId}`,
      select: "id,episode_id",
    });
    if (!assignments[0]) throw fail("Assignment was not found", 404);
    const episodes = await serviceRequest<Array<{ id: string }>>("life_journey_episodes", {
      id: `eq.${assignments[0].episode_id}`,
      show_id: `eq.${showId}`,
      select: "id",
      limit: "1",
    });
    if (!episodes.length) throw fail("Assignment was not found", 404);
    await serviceRequest("life_journey_episode_assignments", { id: `eq.${assignmentId}` }, {
      method: "PATCH",
      body: JSON.stringify({ revoked_at: new Date().toISOString() }),
    });
    response.json({ revoked: true });
  } catch (error) {
    sendError(response, error);
  }
};
