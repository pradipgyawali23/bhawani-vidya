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

export async function api(path, method = "GET", data) {
  const res = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("auth/"))
      window.dispatchEvent(new Event("session-ended"));
    const info = await res.json().catch(() => ({}));
    if (typeof info.detail === "string") throw Object.assign(Error(info.detail), {status: res.status});
    if (info.detail?.[0]?.msg) throw Error(info.detail[0].msg);
    throw Error(
      res.status === 401
        ? "Invalid administrator key."
        : res.status === 422
          ? "Check all required fields and URLs."
          : "Server error. Please try again.",
    );
  }
  return res.status === 204 ? null : res.json();
}
