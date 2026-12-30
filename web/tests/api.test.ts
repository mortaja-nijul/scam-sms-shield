import { describe, expect, it, vi } from "vitest";

import { ApiError, analyzeMessage } from "@/lib/api";

function reply(status: number, body: unknown) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe("analyzeMessage", () => {
  it("posts the message and language to /api/v1/analyze", async () => {
    const fetcher = reply(200, { verdict: "SAFE" });
    const result = await analyzeMessage("hello", "english", { fetcher });
    expect(result.verdict).toBe("SAFE");
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/analyze$/);
    expect(JSON.parse(init.body)).toEqual({ message: "hello", language: "english" });
  });

  it.each([
    [413, "too_long"],
    [422, "invalid"],
    [429, "busy"],
    [500, "server"],
  ])("turns HTTP %i into the %s error", async (status, code) => {
    const fetcher = reply(status, { error: { code: "x", message: "From the API" } });
    const error = await analyzeMessage("hi", "auto", { fetcher }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe(code);
    expect((error as ApiError).message).toBe("From the API");
  });

  it("reports a network failure as offline", async () => {
    const fetcher = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(analyzeMessage("hi", "auto", { fetcher })).rejects.toMatchObject({ code: "offline" });
  });
});
