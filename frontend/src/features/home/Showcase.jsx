import React from "react";
import { t } from "../../i18n/i18n";
// Illustrative copy is available only while the local demo switch is on.
// A school-published record always replaces its matching sample.
export function Sample({ posts, type }) {
  if (!posts.some((p) => p.demo))
    return t("Contact the office for confirmed details.");
  const sample = {
    "Principal message":
      "Welcome to our school in Khanigaun. Bring your questions to class, make time for a book and help a classmate learn something new. Families are welcome to ask about learning at every grade.",
    Vision:
      "A community where every child can learn close to home and choose a path after Grade 12.",
    Mission:
      "Connect classroom learning with everyday life through reading, experiments and shared projects.",
    "Education subjects":
      "Child development, teaching methods and classroom practice",
    "Management subjects": "Accounting, economics and business studies",
    History:
      "From the arch at the entrance to the assembly courtyard, explore the school’s story through its photographs.",
  };
  return <span data-sample="true">{t(sample[type])}</span>;
}
export function SampleStaff({ level }) {
  return [
    ["Basic", "Reading & languages"],
    ["Basic", "Mathematics"],
    ["Secondary", "Science"],
    ["+2", "Education"],
    ["+2", "Management"],
    ["Other", "Library"],
  ]
    .filter(([s]) => level === "All" || s === level)
    .map(([s, v]) => (
      <article key={v} data-sample="true">
        <h3>{t(v)}</h3>
        <p>{t(s)}</p>
      </article>
    ));
}
export function SampleCommittee() {
  return ["Chairperson", "Parent representative", "Teacher representative"].map(
    (title, index) => (
      <tr key={title} data-sample="true">
        <td>{String(index + 1).padStart(2, "0")}</td>
        <td>{t(title)}</td>
      </tr>
    ),
  );
}
export function AdmissionLinks({ posts }) {
  const notice = posts.find(
    (p) => p.section === "Notices" && p.details.category === "Admission",
  );
  return (
    <div className="admission-links">
      <a href="#Programs">{t("Study options")}</a>
      {notice && (
        <a
          data-sample={notice.demo || undefined}
          href={"#Notices/" + notice.id}
        >
          {notice.title}
        </a>
      )}
      <a href="#Calendar">{t("Academic calendar")}</a>
    </div>
  );
}
