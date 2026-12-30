import { apiBaseUrl } from "./config";
import type { AnalyzeResult, ApiErrorBody, LanguageChoice } from "./types";

export const MAX_CHARS = 2000;

export type ApiErrorCode = "offline" | "too_long" | "invalid" | "busy" | "server";

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function codeForStatus(status: number): ApiErrorCode {
  if (status === 413) return "too_long";
  if (status === 422) return "invalid";
  if (status === 429) return "busy";
  return "server";
}

export async function analyzeMessage(
  message: string,
  language: LanguageChoice = "auto",
  init: { signal?: AbortSignal; fetcher?: typeof fetch } = {},
): Promise<AnalyzeResult> {
  const fetcher = init.fetcher ?? fetch;
  let response: Response;
  try {
    response = await fetcher(`${apiBaseUrl()}/api/v1/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, language }),
      signal: init.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("offline", "The checking service could not be reached.");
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
  return (await response.json()) as AnalyzeResult;
}
