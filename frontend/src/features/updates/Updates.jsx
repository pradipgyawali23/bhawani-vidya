import React from "react";
import { CalendarDays, Megaphone, Newspaper, Rss, SearchX } from "lucide-react";
import { NavDropdown } from "../../shared/components/NavDropdown";
import { nepali, t } from "../../i18n/i18n";

const label = nepali ? "सूचना र कार्यक्रम" : "Notices & Events";
const pages = [
  {
    key: "Notices",
    photo: "/school-life/13.webp",
    icon: Megaphone,
    name: nepali ? "सूचना" : "Notices",
    title: t("Notice board"),
    description: nepali
      ? "परीक्षा, भर्ना र बिदासम्बन्धी आधिकारिक सूचना।"
      : "Official announcements about exams, admissions and school holidays.",
    empty: nepali ? "हाल कुनै सूचना छैन" : "No notices published yet",
  },
  {
    key: "Events",
    photo: "/school-life/11.webp",
    icon: CalendarDays,
    name: nepali ? "कार्यक्रम" : "Events",
    title: nepali ? "विद्यालयका कार्यक्रम" : "School events",
    description: nepali
      ? "विद्यालयका गतिविधि, समारोह र प्रतियोगिता।"
      : "School activities, celebrations and competitions.",
    empty: nepali ? "हाल कुनै कार्यक्रम छैन" : "No events published yet",
  },
  {
    key: "News",
    photo: "/school-life/9.webp",
    icon: Newspaper,
    name: nepali ? "समाचार" : "News",
    title: nepali ? "विद्यालयका समाचार" : "School news",
    description: nepali
      ? "विद्यालयका समाचार र विद्यार्थीका उपलब्धि।"
      : "Stories from campus and achievements from our school community.",
    empty: nepali ? "हाल कुनै समाचार छैन" : "No news published yet",
  },
];
const findPage = (page) => pages.find((entry) => entry.key === page);
export const isUpdate = (page) => Boolean(findPage(page));

function Links({ page }) {
  return pages.map(({ key, icon: Icon, name }) => (
    <a
      key={key}
      href={"#" + key}
      aria-current={page === key ? "page" : undefined}
    >
      <Icon size={18} aria-hidden="true" />
      {name}
    </a>
  ));
}
export function UpdatesMenu({ page, close }) {
  return (
    <NavDropdown
      active={isUpdate(page)}
      close={close}
      label={label}
      id="updates-links"
    >
      <Links page={page} />
    </NavDropdown>
  );
}
export function UpdatesHeader({ page }) {
  const { title, description, photo, icon: Icon } = findPage(page);
  return (
    <>
      <div className="updates-banner">
        <img src={photo} alt="" fetchPriority="high" />
        <div className="updates-copy">
          <Icon size={28} aria-hidden="true" />
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      <div className="updates-row">
        <nav aria-label={label}>
          <Links page={page} />
        </nav>
        {page === "Notices" ? (
          <a href="/rss.xml">
            <Rss size={16} />
            RSS
          </a>
        ) : (
          <a href="#Calendar">
            <CalendarDays size={16} />
            {t("Academic calendar")}
          </a>
        )}
      </div>
    </>
  );
}
export function EmptyUpdates({ page, filtered, reset }) {
  const { icon, empty } = findPage(page);
  const Icon = filtered ? SearchX : icon;
  return (
    <section className="updates-empty" role="status">
      <Icon size={28} aria-hidden="true" />
      <h2>{filtered ? t("No matching items") : empty}</h2>
      {filtered ? (
        <button className="ghost" onClick={reset}>
          {nepali ? "फिल्टर हटाउनुहोस्" : "Clear filters"}
        </button>
      ) : (
        <a href="#Calendar">{t("Academic calendar")} →</a>
      )}
    </section>
  );
}
