import { describe, expect, it } from "vitest";
import { WebEnvironmentSchema } from "@mailpilot/shared";
import { resolveApiProxyOrigin, resolvePublicApiBaseUrl } from "./environment";

describe("web environment schema", () => {
  it("accepts a local API URL and supplies its safe development default", () => {
    expect(WebEnvironmentSchema.parse({}).apiBaseUrl).toBe("http://localhost:4000");
  });

  it("rejects malformed API URLs", () => {
    expect(() => WebEnvironmentSchema.parse({ NEXT_PUBLIC_API_BASE_URL: "not-a-url" })).toThrow();
  });

  it("falls back to RENDER_EXTERNAL_URL when NEXT_PUBLIC_API_BASE_URL is unset", () => {
    expect(resolvePublicApiBaseUrl({ RENDER_EXTERNAL_URL: "https://mailpilot-web-1234.onrender.com" }))
      .toBe("https://mailpilot-web-1234.onrender.com");
    expect(resolvePublicApiBaseUrl({
      NEXT_PUBLIC_API_BASE_URL: "https://app.mailpilot.example",
      RENDER_EXTERNAL_URL: "https://mailpilot-web-1234.onrender.com"
    })).toBe("https://app.mailpilot.example");
  });

  it("resolves HTTPS API_INTERNAL_ORIGIN or private API_INTERNAL_HOSTPORT safely", () => {
    expect(resolveApiProxyOrigin({ API_INTERNAL_ORIGIN: "https://mailpilot-api.onrender.com" }))
      .toBe("https://mailpilot-api.onrender.com");
    expect(resolveApiProxyOrigin({ API_INTERNAL_HOSTPORT: "mailpilot-api:10000" }))
      .toBe("http://mailpilot-api:10000");
    expect(() => resolveApiProxyOrigin({ API_INTERNAL_ORIGIN: "https://mailpilot-api.onrender.com/secret" }))
      .toThrow("Invalid API_INTERNAL_ORIGIN configuration");
    expect(() => resolveApiProxyOrigin({ API_INTERNAL_HOSTPORT: "bad host:10000" }))
      .toThrow("Invalid API_INTERNAL_HOSTPORT configuration");
  });
});
