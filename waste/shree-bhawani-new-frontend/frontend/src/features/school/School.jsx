import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { t, nepali } from "../../i18n/i18n";
import { DatePair } from "../../shared/components/Widgets";
import { dates } from "../../services/api";

const first = (posts, type) => posts.find((p) => p.section === type);
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kathmandu" }).format(
    new Date(),
  );
const dayLabel = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString(nepali ? "ne-NP" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function schedule(posts) {
  return posts
    .filter((p) => p.event_date)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
}
export function Entry({ p }) {
  return (
    <details className="entry" data-sample={p.demo || undefined}>
      <summary>
        <DatePair post={p} />
        <strong>
          {p.details?.pinned ? t("Pinned") + " · " : ""}
          {p.title}
        </strong>
      </summary>
      <p>{p.body || p.section}</p>
      {["Event", "Notices"].includes(p.section) && (
        <a
          href={"#" + (p.section === "Event" ? "News" : "Notices") + "/" + p.id}
        >
          {t("Read more")}
        </a>
      )}
      {p.link && <a href={p.link}>{t("Open attachment")}</a>}
    </details>
  );
}
export function Calendar({ posts }) {
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7)),
    [filter, setFilter] = useState("All"),
    [selected, pick] = useState("");
  const [year, m] = month.split("-").map(Number);
  const start = new Date(year, m - 1, 1),
    length = new Date(year, m, 0).getDate();
  const move = (delta) => {
    const d = new Date(year, m - 1 + delta, 1);
    setMonth(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"));
    pick("");
  };
  const all = schedule(posts).filter(
    (p) => filter === "All" || filter === p.section,
  );
  const entries = all.filter((p) => p.event_date.startsWith(selected || month));
  const next = all.find(
    (p) => p.event_date >= now && p.event_date.slice(0, 7) > month,
  );
  const pdf = first(posts, "Calendar PDF");
  return (
    <section className="calendar">
      <div className="eyebrow">{t("School dates · Nepal time · AD")}</div>
      <h2>{t("Academic calendar")}</h2>
      {pdf && (
        <a href={pdf.link}>
          <Download /> {pdf.title}
        </a>
      )}
      <div className="filters">
        {["All", ...dates].map((type) => (
          <button
            key={t(type)}
            aria-pressed={filter === type}
            onClick={() => {
              setFilter(type);
              pick("");
            }}
          >
            {t(type)}
          </button>
        ))}
      </div>
      <div className="calendarBody">
        <div>
          <div className="monthbar">
            <button aria-label={t("Previous month")} onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <strong aria-live="polite">
              {start.toLocaleString(nepali ? "ne-NP" : "en-GB", {
                month: "long",
                year: "numeric",
              })}
            </strong>
            <button aria-label={t("Next month")} onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="days">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <small key={d}>
                {nepali
                  ? new Date(
                      2023,
                      0,
                      1 +
                        [
                          "Sun",
                          "Mon",
                          "Tue",
                          "Wed",
                          "Thu",
                          "Fri",
                          "Sat",
                        ].indexOf(d),
                    ).toLocaleDateString("ne-NP", { weekday: "short" })
                  : d}
              </small>
            ))}
            {Array.from({ length: start.getDay() }, (_, i) => (
              <span key={"gap" + i} />
            ))}
            {Array.from({ length }, (_, i) => {
              const date = month + "-" + String(i + 1).padStart(2, "0");
              const count = all.filter((p) => p.event_date === date).length;
              return (
                <button
                  key={date}
                  className={count ? "hasDate" : ""}
                  aria-label={dayLabel(date) + ", " + count + " entries"}
                  aria-current={now === date ? "date" : undefined}
                  aria-pressed={selected === date}
                  onClick={() => pick(selected === date ? "" : date)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
        <aside>
          <div className="filters">
            <button
              onClick={() => {
                setMonth(now.slice(0, 7));
                pick(now);
              }}
            >
              {t("Today")}
            </button>
            {selected && (
              <button onClick={() => pick("")}>{t("Show month")}</button>
            )}
          </div>
          <h3>{selected ? dayLabel(selected) : t("This month")}</h3>
          {entries.length ? (
            entries.map((p) => <Entry key={p.id} p={p} />)
          ) : (
            <p>{t("No dates match this selection.")} </p>
          )}
          {next && (
            <button
              onClick={() => {
                setMonth(next.event_date.slice(0, 7));
                pick(next.event_date);
              }}
            >
              {t("Next scheduled date")} · {dayLabel(next.event_date)}
            </button>
          )}
          <p>
            <a href="#Contact">{t("Ask about a school date")}</a>
          </p>
        </aside>
      </div>
    </section>
  );
}
