import { describe, expect, it } from "vitest";

import { securityHeaders } from "../next.config";

const header = (name: string) => securityHeaders.find((h) => h.key === name)?.value ?? "";

describe("security headers", () => {
  it("only lets the page talk to itself and the API", () => {
    const csp = header("Content-Security-Policy");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/connect-src 'self' http:\/\/localhost:8000/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("blocks framing, sniffing and device access", () => {
    expect(header("X-Frame-Options")).toBe("DENY");
    expect(header("X-Content-Type-Options")).toBe("nosniff");
    expect(header("Permissions-Policy")).toContain("camera=()");
  });
});
