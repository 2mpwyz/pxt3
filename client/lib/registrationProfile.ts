export type RegistrationProfile = {
  role: string | null;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  organization_name: string | null;
  service_type: string | null;
  service_category: string | null;
};

const hasText = (value: string | null) => Boolean(value?.trim());

export const isRegistrationProfileComplete = (profile: RegistrationProfile | null) => {
  if (
    !profile ||
    !hasText(profile.email) ||
    !hasText(profile.first_name) ||
    !hasText(profile.last_name) ||
    !hasText(profile.phone)
  ) {
    return false;
  }

  if (profile.role === "manager") return hasText(profile.organization_name);
  if (profile.role === "worker") {
    return hasText(profile.service_type) && hasText(profile.service_category);
  }

  return profile.role === "guest";
};
