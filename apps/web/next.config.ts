import type { NextConfig } from "next";
import { WebEnvironmentSchema } from "@mailpilot/shared";
import { resolveApiProxyOrigin, resolvePublicApiBaseUrl } from "./src/lib/environment";

const resolvedPublicApiBaseUrl = resolvePublicApiBaseUrl(process.env);
WebEnvironmentSchema.parse({
  NEXT_PUBLIC_API_BASE_URL: resolvedPublicApiBaseUrl
});

const apiOrigin = resolveApiProxyOrigin(process.env);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(resolvedPublicApiBaseUrl
    ? { env: { NEXT_PUBLIC_API_BASE_URL: resolvedPublicApiBaseUrl } }
    : {}),
  async rewrites() {
    if (!apiOrigin) return [];
    return [
      { source: "/v1/:path*", destination: `${apiOrigin}/v1/:path*` },
      { source: "/health/:path*", destination: `${apiOrigin}/health/:path*` }
    ];
  }
};

export default nextConfig;
