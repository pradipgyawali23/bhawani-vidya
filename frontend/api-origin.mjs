// Keep the browser on its own origin for session cookies, downloads and RSS.
export function apiOrigin(value, deployed) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Set VITE_API_BASE_URL to the backend origin");
  }
  if (!["http:", "https:"].includes(url.protocol) ||
      url.origin !== value.replace(/\/$/, "") ||
      (deployed && (url.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))) {
    throw new Error("Use a backend origin without credentials or path, HTTPS on deployment");
  }
  return url.origin;
}
