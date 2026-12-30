import { describe, expect, it } from "vitest";
import { apiBaseUrl } from "@/lib/config";

describe("apiBaseUrl", () => {
  it("falls back to the local API", () => {
    expect(apiBaseUrl(undefined)).toBe("http://localhost:8000");
    expect(apiBaseUrl("   ")).toBe("http://localhost:8000");
  });

  it("drops trailing slashes", () => {
    expect(apiBaseUrl("https://api.example.com//")).toBe("https://api.example.com");
  });
});
