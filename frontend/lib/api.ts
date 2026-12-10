
const LOCAL_API_BASE = "http://localhost:5000/api";

const PRODUCTION_API_BASE =
  "https://fitlife-ai-production.up.railway.app/api";

const configuredApiBase = (
  process.env.NEXT_PUBLIC_API_URL || ""
).trim();

const isLocalhostUrl =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
    configuredApiBase
  );

const API_BASE = (
  configuredApiBase && !isLocalhostUrl
    ? configuredApiBase
    : process.env.NODE_ENV === "production"
      ? PRODUCTION_API_BASE
      : LOCAL_API_BASE
).replace(/\/+$/, "");

export async function apiFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("fitlife-token")
      : null;

  const isAbsoluteEndpoint = /^https?:\/\//i.test(endpoint);

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = isAbsoluteEndpoint
    ? endpoint
    : `${API_BASE}${normalizedEndpoint}`;

  const headers = new Headers(options.headers);

  const isApiRequest =
    url === API_BASE || url.startsWith(`${API_BASE}/`);

  if (token && isApiRequest) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const isAuthEndpoint =
    !isAbsoluteEndpoint &&
    normalizedEndpoint.startsWith("/auth/");

  if (
    response.status === 401 &&
    !isAuthEndpoint &&
    typeof window !== "undefined"
  ) {
    localStorage.removeItem("fitlife-token");
    localStorage.removeItem("fitlife-user");

    window.location.href = "/login";
  }

  return response;
}
