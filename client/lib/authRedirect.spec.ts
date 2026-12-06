import { describe, expect, it } from "vitest";
import { getSafeReturnPath, wasOAuthAccountCreatedDuringSignIn } from "./authRedirect";

const origin = "https://mxmxza5-8-22.vercel.app";

describe("wasOAuthAccountCreatedDuringSignIn", () => {
  const startedAt = Date.parse("2026-11-29T12:00:00.000Z");

  it("identifies accounts created during the current Google sign-in", () => {
    expect(wasOAuthAccountCreatedDuringSignIn("2026-11-29T12:00:01.000Z", startedAt)).toBe(true);
  });

  it("tolerates small server and browser clock differences", () => {
    expect(wasOAuthAccountCreatedDuringSignIn("2026-11-29T11:59:00.000Z", startedAt)).toBe(true);
  });

  it("does not treat established accounts as new", () => {
    expect(wasOAuthAccountCreatedDuringSignIn("2026-11-20T12:00:00.000Z", startedAt)).toBe(false);
    expect(wasOAuthAccountCreatedDuringSignIn("invalid", startedAt)).toBe(false);
    expect(wasOAuthAccountCreatedDuringSignIn("2026-11-29T12:00:01.000Z", null)).toBe(false);
  });
});

describe("getSafeReturnPath", () => {
  it("preserves safe in-app paths with query and hash", () => {
    expect(getSafeReturnPath("/events?eventId=123#tickets", origin)).toBe(
      "/events?eventId=123#tickets",
    );
  });

  it.each(["//attacker.example/path", "/\\attacker.example", "https://attacker.example/path", null])(
    "falls back for unsafe destinations: %s",
    (candidate) => {
      expect(getSafeReturnPath(candidate, origin)).toBe("/profile");
    },
  );
});
