import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
export type HotelTenant = {
  organizationId: string;
  domain: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  contactAddress: string | null;
  privacyContactEmail: string | null;
  privacyContactAddress: string | null;
  staffContactPhone: string | null;
  staffContactEmail: string | null;
  staffContactAddress: string | null;
  hotelClassification: number | null;
  onboardedAt: string;
};

type HotelTenantState = {
  tenant: HotelTenant | null;
  loading: boolean;
  error: string | null;
};

const defaultDocumentTitle = "Luxury Hotel - Special Guest Experience";
const tenantCacheKey = (hostname: string) => `hotel-tenant:${hostname}`;
const tenantThemeCacheKey = (hostname: string) => `hotel-theme:${hostname}`;

type HotelTenantResponse = {
  ok: boolean;
  payload: HotelTenant | { error?: string } | null;
};

declare global {
  interface Window {
    hotelTenantRequest?: Promise<HotelTenantResponse | null>;
  }
}

const requestHotelTenant = async (): Promise<HotelTenantResponse> => {
  const response = await fetch("/api/hotel-tenant", { cache: "no-store" });
  const payload = await response.json().catch(() => null) as HotelTenant | { error?: string } | null;
  return { ok: response.ok, payload };
};

const readCachedTenant = (): HotelTenant | null => {
  try {
    return JSON.parse(localStorage.getItem(tenantCacheKey(window.location.hostname)) || "null");
  } catch {
    return null;
  }
};

const tenantThemeVariables = (tenant: HotelTenant) => {
  const primary = tenant.primaryColor ? hexToHsl(tenant.primaryColor) : null;
  const accent = tenant.accentColor ? hexToHsl(tenant.accentColor) : null;
  const variables: Record<string, string> = {};
  if (primary) Object.assign(variables, { "--primary": primary, "--ring": primary, "--sheraton-navy": primary, "--sheraton-navy-light": primary });
  if (accent) Object.assign(variables, { "--sheraton-gold": accent, "--sheraton-gold-light": accent, "--sheraton-gold-dark": accent });
  return variables;
};

const applyThemeVariables = (variables: Record<string, string>) => {
  for (const [name, value] of Object.entries(variables)) document.documentElement.style.setProperty(name, value);
};

const writeCachedTenant = (tenant: HotelTenant | null) => {
  try {
    const hostname = window.location.hostname;
    if (!tenant) {
      localStorage.removeItem(tenantCacheKey(hostname));
      localStorage.removeItem(tenantThemeCacheKey(hostname));
      return;
    }
    localStorage.setItem(tenantCacheKey(hostname), JSON.stringify(tenant));
    localStorage.setItem(tenantThemeCacheKey(hostname), JSON.stringify(tenantThemeVariables(tenant)));
  } catch {
    // Storage can be blocked in embedded frames; the live tenant still loads.
  }
};

const HotelTenantContext = createContext<HotelTenantState>({ tenant: null, loading: true, error: null });

export function HotelTenantProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HotelTenantState>(() => {
    const cachedTenant = readCachedTenant();
    return { tenant: cachedTenant, loading: !cachedTenant, error: null };
  });

  useEffect(() => {
    let active = true;
    const resolveTenant = async () => {
      try {
        const result = await (window.hotelTenantRequest ?? requestHotelTenant());
        if (!active) return;
        const payload = result?.payload;
        if (!result?.ok || !payload || !("organizationId" in payload)) {
          writeCachedTenant(null);
          setState({ tenant: null, loading: false, error: payload && "error" in payload ? payload.error || "This hotel domain is not configured." : "This hotel domain is not configured." });
          return;
        }
        writeCachedTenant(payload);
        setState({ tenant: payload, loading: false, error: null });
      } catch {
        if (active) {
          setState((current) => current.tenant
            ? { ...current, loading: false }
            : { tenant: null, loading: false, error: "This hotel domain is not configured." });
        }
      }
    };

    void resolveTenant();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (state.loading) return;
    document.title = state.tenant?.name ? `${state.tenant.name} Special Guest Experience` : defaultDocumentTitle;
  }, [state.loading, state.tenant]);

  useLayoutEffect(() => {
    if (state.tenant) applyThemeVariables(tenantThemeVariables(state.tenant));
  }, [state.tenant]);

  if (state.loading) return <div className="min-h-screen bg-background" />;

  return <HotelTenantContext.Provider value={state}>{children}</HotelTenantContext.Provider>;
}

const hexToHsl = (hex: string) => {
  const normalized = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return null;
  const [red, green, blue] = [0, 2, 4].map((index) => parseInt(normalized.slice(index, index + 2), 16) / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const lightness = (maximum + minimum) / 2;
  const delta = maximum - minimum;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  const hue = delta === 0 ? 0 : maximum === red ? 60 * (((green - blue) / delta) % 6) : maximum === green ? 60 * ((blue - red) / delta + 2) : 60 * ((red - green) / delta + 4);
  return `${Math.round((hue + 360) % 360)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%`;
};

export function useHotelTenant() {
  return useContext(HotelTenantContext);
}
