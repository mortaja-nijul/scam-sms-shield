import { apiBaseUrl } from "./config";
import type { AnalyzeResult, ApiErrorBody, HistoryPage, LanguageChoice, Statistics, Verdict } from "./types";

export const MAX_CHARS = 2000;

export type ApiErrorCode = "offline" | "timeout" | "too_long" | "invalid" | "busy" | "not_found" | "server";

/** How long a scan may take before the site stops waiting and offers a retry. */
export const ANALYZE_TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface CallOptions {
  signal?: AbortSignal;
  fetcher?: typeof fetch;
  clientId?: string | null;
  /** Give up after this many milliseconds and report a timeout. */
  timeoutMs?: number;
}

function codeForStatus(status: number): ApiErrorCode {
  if (status === 404) return "not_found";
  if (status === 413) return "too_long";
  if (status === 422 || status === 400) return "invalid";
  if (status === 429) return "busy";
  return "server";
}

async function call<T>(path: string, init: RequestInit, options: CallOptions = {}): Promise<T> {
  const fetcher = options.fetcher ?? fetch;
  const headers = new Headers(init.headers);
  if (options.clientId) headers.set("X-Client-Id", options.clientId);
  // One signal that fires when the caller aborts or the time limit passes.
  const controller = new AbortController();
  let timedOut = false;
  const onAbort = () => controller.abort();
  if (options.signal?.aborted) controller.abort();
  options.signal?.addEventListener("abort", onAbort, { once: true });
  const timer = options.timeoutMs
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, options.timeoutMs)
    : undefined;
  let response: Response;
  try {
    response = await fetcher(`${apiBaseUrl()}/api/v1${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) throw new ApiError("timeout", "The checking service took too long to answer.");
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("offline", "The checking service could not be reached.");
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
  if (!response.ok) {
    let text = `The checking service answered ${response.status}.`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body?.error?.message) text = body.error.message;
    } catch {
      // The body was not JSON; keep the status text.
    }
    throw new ApiError(codeForStatus(response.status), text);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function analyzeMessage(
  message: string,
  language: LanguageChoice = "auto",
  options: CallOptions & { save?: boolean } = {},
): Promise<AnalyzeResult> {
  // Saving is opt-in, so nothing is kept unless the caller asks for it.
  const body = { message, language, save: options.save ?? false };
  return call<AnalyzeResult>(
    "/analyze",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    { timeoutMs: ANALYZE_TIMEOUT_MS, ...options },
  );
}

/**
 * Wake the API when the scanner opens. A hosted server that has been idle needs
 * a moment to start, and this lets that happen while the person is still
 * pasting their message. Failures are ignored: the scan itself reports them.
 */
export function warmUp(fetcher: typeof fetch = fetch): Promise<void> {
  return fetcher(`${apiBaseUrl()}/api/v1/health`, { method: "GET", cache: "no-store" })
    .then((response) => response.text()) // read the body so the request closes
    .then(
      () => undefined,
      () => undefined,
    );
}

export function fetchHistory(
  clientId: string,
  params: { limit?: number; offset?: number; verdict?: Verdict | null } = {},
  options: CallOptions = {},
): Promise<HistoryPage> {
  const query = new URLSearchParams({
    limit: String(params.limit ?? 20),
    offset: String(params.offset ?? 0),
  });
  if (params.verdict) query.set("verdict", params.verdict);
  return call<HistoryPage>(`/history?${query}`, { method: "GET" }, { ...options, clientId });
}

export function deleteHistoryItem(clientId: string, id: string, options: CallOptions = {}): Promise<void> {
  return call<void>(`/history/${encodeURIComponent(id)}`, { method: "DELETE" }, { ...options, clientId });
}

export function clearHistory(clientId: string, options: CallOptions = {}): Promise<{ deleted: number }> {
  return call<{ deleted: number }>("/history", { method: "DELETE" }, { ...options, clientId });
}

export function fetchStatistics(
  scope: "mine" | "all",
  clientId: string | null,
  options: CallOptions = {},
): Promise<Statistics> {
  return call<Statistics>(`/statistics?scope=${scope}`, { method: "GET" }, { ...options, clientId });
}
