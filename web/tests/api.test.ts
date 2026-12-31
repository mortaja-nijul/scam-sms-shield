import { describe, expect, it, vi } from "vitest";

import {
  ANALYZE_TIMEOUT_MS,
  ApiError,
  analyzeMessage,
  clearHistory,
  deleteHistoryItem,
  fetchHistory,
  fetchStatistics,
  warmUp,
} from "@/lib/api";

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
    expect(JSON.parse(init.body)).toEqual({ message: "hello", language: "english", save: false });
    expect(new Headers(init.headers).get("X-Client-Id")).toBeNull();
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

describe("history and statistics calls", () => {
  const ID = "0f9c1d2e-3a4b-4c5d-8e7f-001122334455";

  it("sends the client id and saves only when asked", async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ verdict: "SAFE" })));
    await analyzeMessage("hello", "auto", { fetcher, clientId: ID, save: true });
    await analyzeMessage("hello", "auto", { fetcher, clientId: ID });
    const [[, saved], [, plain]] = fetcher.mock.calls;
    expect(new Headers(saved.headers).get("X-Client-Id")).toBe(ID);
    expect(JSON.parse(saved.body).save).toBe(true);
    expect(JSON.parse(plain.body).save).toBe(false);
  });

  it("asks for a page of history with a verdict filter", async () => {
    const fetcher = reply(200, { items: [], total: 0, limit: 5, offset: 10 });
    await fetchHistory(ID, { limit: 5, offset: 10, verdict: "SCAM" }, { fetcher });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/history\?limit=5&offset=10&verdict=SCAM$/);
    expect(new Headers(init.headers).get("X-Client-Id")).toBe(ID);
  });

  it("deletes one scan and accepts the empty 204 answer", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await expect(deleteHistoryItem(ID, "abc", { fetcher })).resolves.toBeUndefined();
    expect(fetcher.mock.calls[0][0]).toMatch(/\/api\/v1\/history\/abc$/);
    expect(fetcher.mock.calls[0][1].method).toBe("DELETE");
  });

  it("clears history and reads statistics", async () => {
    await expect(clearHistory(ID, { fetcher: reply(200, { deleted: 3 }) })).resolves.toEqual({ deleted: 3 });
    const fetcher = reply(200, { scope: "all", total: 0 });
    await fetchStatistics("all", null, { fetcher });
    expect(fetcher.mock.calls[0][0]).toMatch(/\/api\/v1\/statistics\?scope=all$/);
  });

  it("reports a missing scan as not_found", async () => {
    const error = await deleteHistoryItem(ID, "gone", {
      fetcher: reply(404, { error: { message: "No" } }),
    }).catch((e: unknown) => e);
    expect((error as ApiError).code).toBe("not_found");
  });
});

describe("timeouts and warm-up", () => {
  it("reports a scan that takes too long as a timeout", async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
          }),
      );
      const pending = analyzeMessage("Share your OTP", "auto", {
        fetcher: fetcher as unknown as typeof fetch,
      });
      const check = expect(pending).rejects.toMatchObject({ code: "timeout" });
      await vi.advanceTimersByTimeAsync(ANALYZE_TIMEOUT_MS + 1);
      await check;
    } finally {
      vi.useRealTimers();
    }
  });

  it("still lets the caller cancel a scan", async () => {
    const outer = new AbortController();
    const fetcher = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
    );
    const pending = analyzeMessage("Share your OTP", "auto", {
      fetcher: fetcher as unknown as typeof fetch,
      signal: outer.signal,
    });
    outer.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("wakes the service with a health check and ignores failures", async () => {
    const ok = vi.fn().mockResolvedValue(new Response("{}"));
    await warmUp(ok as unknown as typeof fetch);
    expect(ok.mock.calls[0][0]).toMatch(/\/api\/v1\/health$/);
    const down = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(warmUp(down as unknown as typeof fetch)).resolves.toBeUndefined();
  });
});
