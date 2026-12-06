const OAUTH_ACCOUNT_CLOCK_SKEW_MS = 2 * 60 * 1000;

export const wasOAuthAccountCreatedDuringSignIn = (createdAt: string, signInStartedAt: number | null) => {
  if (!signInStartedAt || !Number.isFinite(signInStartedAt)) return false;
  const createdAtMs = Date.parse(createdAt);
  return Number.isFinite(createdAtMs) && createdAtMs >= signInStartedAt - OAUTH_ACCOUNT_CLOCK_SKEW_MS;
};

export const getSafeReturnPath = (
  candidate: string | null,
  origin: string,
  fallback = "/profile",
): string => {
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
    return fallback;
  }

  try {
    const expectedOrigin = new URL(origin).origin;
    const target = new URL(candidate, expectedOrigin);
    if (target.origin !== expectedOrigin) return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
};
