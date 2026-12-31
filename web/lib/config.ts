// Where the FastAPI service lives. Set NEXT_PUBLIC_API_URL in .env.local for
// development and in the Vercel project for deployments.
const DEFAULT_API_URL = "http://localhost:8000";

export function apiBaseUrl(value: string | undefined = process.env.NEXT_PUBLIC_API_URL): string {
  const url = (value ?? "").trim() || DEFAULT_API_URL;
  return url.replace(/\/+$/, "");
}
