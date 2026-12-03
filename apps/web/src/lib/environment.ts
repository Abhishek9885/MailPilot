import { WebEnvironmentSchema } from "@mailpilot/shared";

/** Resolve the browser-facing app origin, falling back to Render's external URL when unset. */
export function resolvePublicApiBaseUrl(environment: Record<string, string | undefined>): string | undefined {
  const configured = environment.NEXT_PUBLIC_API_BASE_URL?.trim() || environment.RENDER_EXTERNAL_URL?.trim();
  return configured || undefined;
}

/** Resolve the backend Express origin used by Next.js server rewrites and SSR auth checks. */
export function resolveApiProxyOrigin(environment: Record<string, string | undefined>): string | undefined {
  const internalOrigin = environment.API_INTERNAL_ORIGIN?.trim();
  if (internalOrigin) {
    let parsed: URL;
    try {
      parsed = new URL(internalOrigin);
    } catch {
      throw new Error("Invalid API_INTERNAL_ORIGIN configuration");
    }
    if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.pathname !== "/" || parsed.search || parsed.hash) {
      throw new Error("Invalid API_INTERNAL_ORIGIN configuration");
    }
    return parsed.origin;
  }

  const internalHostport = environment.API_INTERNAL_HOSTPORT?.trim();
  if (!internalHostport) return undefined;
  if (!/^[A-Za-z0-9.-]+:[0-9]{1,5}$/.test(internalHostport)) {
    throw new Error("Invalid API_INTERNAL_HOSTPORT configuration");
  }
  return `http://${internalHostport}`;
}

// Reference NEXT_PUBLIC_API_BASE_URL directly so Next.js inlines it into client bundles.
const publicApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || process.env.RENDER_EXTERNAL_URL?.trim() || undefined;

export const webEnvironment = WebEnvironmentSchema.parse({
  NEXT_PUBLIC_API_BASE_URL: publicApiBaseUrl
});
