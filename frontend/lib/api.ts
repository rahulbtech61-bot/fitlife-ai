
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000/api"
).replace(/\/$/, "");

export async function apiFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("fitlife-token")
      : null;

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE}${endpoint}`;

  const headers = new Headers(options.headers);

  if (token && url.startsWith(API_BASE)) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (
    response.status === 401 &&
    !endpoint.startsWith("/auth/")
  ) {
    localStorage.removeItem("fitlife-token");
    localStorage.removeItem("fitlife-user");
    window.location.href = "/login";
  }

  return response;
}
