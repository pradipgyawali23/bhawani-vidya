export const dates = ["Event", "Exam", "Holiday", "Term date"];
export const publishing = [
  ...dates,
  "Calendar PDF",
  "Welcome",
  "Vision",
  "Mission",
  "Principal message",
  "School email",
  "Committee",
  "Staff",
  "Banner",
  "History",
  "School phone",
  "Office hours",
  "Social link",
  "Education subjects",
  "Management subjects",
];
export const sections = [
  "Notices",
  "News",
  "Programs",
  "About",
  "Gallery",
  "Clubs",
  "Alumni",
  "Achievements",
  "Scholarships",
  "Career",
  "Admissions",
  "Downloads",
  "Useful links",
  "Social share",
  "Contact",
];

const configuredBase = (import.meta.env.VITE_API_BASE_URL || "/api").trim();
const API_BASE = configuredBase.replace(/\/$/, "");
const endpoint = (path) => `${API_BASE}/${String(path).replace(/^\/+/, "")}`;

export async function api(path, method = "GET", data, options = {}) {
  const isForm = typeof FormData !== "undefined" && data instanceof FormData;
  const headers = new Headers(options.headers || {});
  if (data !== undefined && data !== null && !isForm && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  const response = await fetch(endpoint(path), {
    method,
    headers,
    credentials: "include",
    signal: options.signal,
    body: data === undefined || data === null
      ? undefined
      : isForm
        ? data
        : JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401 && !String(path).startsWith("auth/"))
      window.dispatchEvent(new Event("session-ended"));
    const info = await response.json().catch(async () => ({ detail: await response.text().catch(() => "") }));
    const detail = info?.detail;
    const message = typeof detail === "string"
      ? detail
      : Array.isArray(detail) && detail[0]?.msg
        ? detail[0].msg
        : response.status === 401
          ? "Your session has expired or your sign-in details are incorrect."
          : response.status === 403
            ? "You do not have permission to perform this action."
            : response.status === 404
              ? "This feature is not available on the connected school server yet."
              : response.status === 422
                ? "Please check the required fields and try again."
                : "The school server could not complete this request. Please try again.";
    throw Object.assign(new Error(message), { status: response.status, detail });
  }
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  return type.includes("application/json") ? response.json() : response.text();
}

export const apiUpload = (path, method, formData, options) =>
  api(path, method, formData, options);
