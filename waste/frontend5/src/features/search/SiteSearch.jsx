import React, { useRef, useState } from "react";
import { Search, X, ArrowUpRight } from "lucide-react";
import { api, sections } from "../../services/api";
import { nepali, t, translated } from "../../i18n/i18n";
import { sections as about, local } from "../about/AboutSections";
import "./site-search.css";

const name = local("Search school website", "विद्यालयको वेबसाइटमा खोज्नुहोस्");
const labels = {
  Programs: "Academics",
  About: "About us",
  Routines: "Exam routines",
  Calendar: "Academic calendar",
  Events: "Events",
  Admin: "Login",
};
const pages = [
  "Notices",
  "Events",
  "Gallery",
  "Admissions",
  "Contact",
  "Home",
  "Calendar",
  "Results",
  "Routines",
  "Admin",
  ...sections.filter((s) => !["Social share", "Useful links"].includes(s)),
];
const links = [...new Set(pages)]
  .map((key) => ({
    title: key === "Events" && nepali ? "कार्यक्रम" : t(labels[key] || key),
    url: key === "Admin" ? "#Admin/Login" : "#" + key,
    text: [
      key,
      labels[key],
      key === "Gallery" ? "photos morning assembly district quiz" : "",
    ].join(" "),
  }))
  .concat(
    about.map(([id, en, ne]) => ({
      title: local(en, ne),
      text: en + " " + ne,
      url: "#About/" + id,
    })),
  );

function publication(record) {
  const { section, id, title, body } = translated(record);
  const route =
    {
      Event: "Events",
      Exam: "Calendar",
      Holiday: "Calendar",
      "Term date": "Calendar",
      "Calendar PDF": "Calendar",
      History: "About/history",
      Staff: "About/team",
      Committee: "About/team",
      Vision: "About/vision",
      Mission: "About/vision",
      "School email": "Contact",
      "School phone": "Contact",
      "Office hours": "Contact",
      "Education subjects": "Programs",
      "Management subjects": "Programs",
      "Principal message": "Home",
      Welcome: "Home",
    }[section] || section;
  const detail = ["News", "Notices", "Events"].includes(route);
  if (!title || (!sections.includes(section) && route === section)) return null;
  return {
    title,
    url: "#" + route + (detail ? "/" + id : ""),
    text: [section, record.title, body, record.body].join(" "),
    category: t(section),
  };
}
export default function SiteSearch() {
  const box = useRef(null),
    field = useRef(null);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  async function open() {
    setQuery("");
    box.current.showModal();
    field.current.focus();
    setStatus("loading");
    try {
      const data = await api("posts");
      setItems(data.map(publication).filter(Boolean));
      setStatus("");
    } catch {
      setStatus("error");
    }
  }
  const words = query.trim().toLowerCase().split(/\s+/);
  const results = query.trim()
    ? [...links, ...items].filter((item) => {
        const content = (item.title + " " + item.text).toLowerCase();
        return words.every((word) => content.includes(word));
      })
    : links.slice(0, 5);
  function handleKey(e) {
    const controls = [field.current, ...box.current.querySelectorAll("a")];
    const i = controls.indexOf(e.target);
    if (i < 0) return;
    if (e.key === "Enter" && i === 0) {
      e.preventDefault();
      controls[1]?.click();
    }
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      controls[
        (i + (e.key === "ArrowDown" ? 1 : -1) + controls.length) %
          controls.length
      ].focus();
    }
  }
  return (
    <>
      <button
        type="button"
        className="site-search-trigger"
        aria-label={name}
        title={name}
        aria-haspopup="dialog"
        onClick={open}
      >
        <Search size={18} />
      </button>
      <dialog
        ref={box}
        className="site-search"
        aria-label={name}
        onKeyDown={handleKey}
        onClick={(e) => {
          if (e.target === box.current) box.current.close();
        }}
      >
        <div>
          <div className="search-entry">
            <Search size={21} />
            <input
              ref={field}
              type="search"
              aria-label={name}
              placeholder={local(
                "Search pages, notices and more…",
                "पृष्ठ, सूचना र अन्य सामग्री खोज्नुहोस्…",
              )}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={120}
            />
            <button
              aria-label={local("Close search", "खोज बन्द गर्नुहोस्")}
              onClick={() => box.current.close()}
            >
              <X size={18} />
            </button>
          </div>
          <div className="search-list" key={query}>
            <strong role="status">
              {!query.trim()
                ? local("Quick links", "द्रुत लिङ्कहरू")
                : results.length
                  ? local("Search results", "खोज परिणाम")
                  : status === "loading"
                    ? t("Loading…")
                    : local(
                        "No matches. Try another keyword.",
                        "अर्को शब्द खोज्नुहोस्।",
                      )}
            </strong>
            {results.map(({ title, url, category }, i) => (
              <a key={url + i} href={url} onClick={() => box.current.close()}>
                <span>
                  {title}
                  {category && <small>{category}</small>}
                </span>
                <ArrowUpRight size={16} />
              </a>
            ))}
            {status === "error" && (
              <p role="alert">
                {local(
                  "Only page links are available right now.",
                  "अहिले पृष्ठका लिङ्कहरू मात्र उपलब्ध छन्।",
                )}
              </p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
