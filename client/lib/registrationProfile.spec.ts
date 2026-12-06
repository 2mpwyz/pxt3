import { describe, expect, it } from "vitest";
import { isRegistrationProfileComplete, type RegistrationProfile } from "./registrationProfile";

const baseProfile: RegistrationProfile = {
  role: "guest",
  email: "guest@example.com",
  first_name: "Ada",
  last_name: "Lovelace",
  phone: "+123456789",
  organization_name: null,
  service_type: null,
  service_category: null,
};

describe("isRegistrationProfileComplete", () => {
  it("accepts complete guest profiles", () => {
    expect(isRegistrationProfileComplete(baseProfile)).toBe(true);
  });

  it("requires contact and identity details", () => {
    expect(isRegistrationProfileComplete({ ...baseProfile, phone: " " })).toBe(false);
    expect(isRegistrationProfileComplete({ ...baseProfile, last_name: "" })).toBe(false);
  });

  it("requires organization details for managers", () => {
    expect(isRegistrationProfileComplete({ ...baseProfile, role: "manager" })).toBe(false);
    expect(isRegistrationProfileComplete({ ...baseProfile, role: "manager", organization_name: "Hotel" })).toBe(true);
  });

  it("requires service details for workers", () => {
    expect(isRegistrationProfileComplete({ ...baseProfile, role: "worker" })).toBe(false);
    expect(isRegistrationProfileComplete({
      ...baseProfile,
      role: "worker",
      service_type: "Housekeeping",
      service_category: "internal",
    })).toBe(true);
  });

  it("treats missing and unsupported profiles as incomplete", () => {
    expect(isRegistrationProfileComplete(null)).toBe(false);
    expect(isRegistrationProfileComplete({ ...baseProfile, role: "unknown" })).toBe(false);
  });
});
