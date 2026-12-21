import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { t } from "../../i18n/i18n";

const interval = 6000;
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

export default function BannerPhotos({ posts }) {
  const schoolEntrance = "https://i0.wp.com/bahinieducationproject.org/wp-content/uploads/2024/06/4E5D0128-5243-4535-B20E-16546C40B597_1_201_a-1.jpeg?fit=1024%2C1024&ssl=1";
  const slides = [
    { title: t("School entrance · Bahini Education Project"), link: schoolEntrance },
    { title: t("Morning assembly"), link: "/campus-680.webp" },
    ...posts.filter((p) => p.section === "Banner" && p.link),
    ...posts
      .filter((p) => p.demo && p.section === "News" && p.files[0])
      .map((p) => ({
        title: p.files[0].alt,
        link: "/api/media/" + p.files[0].id + "?size=medium",
      })),
  ]
    .filter(
      (slide, i, all) => all.findIndex((s) => s.link === slide.link) === i,
    )
    .slice(0, 5);
  const [loaded, setLoaded] = useState([]);
  const gesture = useRef(null);
  const [paused, setPaused] = useState(motion.matches);
  const [{ current, previous }, show] = useState({});

  // Only rotate through photos that have loaded successfully.
  const ready = slides.filter((s) => loaded.includes(s.link));
  const active = ready.find((s) => s.link === current) || ready[0] || slides[0];
  const index = ready.indexOf(active);
  const next = (ready[index + 1] || ready[0])?.link;
  const back = ready.at(index - 1)?.link;

  useEffect(() => {
    const update = () => setPaused(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || !next || next === active.link) return;
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (!document.hidden) {
        timer = setTimeout(
          () => show({ previous: active.link, current: next }),
          interval,
        );
      }
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [paused, active.link, next]);

  return (
    <div
      className="photo"
      onTouchStart={(event) => {
        gesture.current =
          event.touches.length === 1 && !event.target.closest(".slidebar")
            ? event.touches[0]
            : null;
      }}
      onTouchEnd={(event) => {
        const start = gesture.current;
        gesture.current = null;
        if (!start || ready.length < 2) return;
        const end = event.changedTouches[0];
        const dx = end.clientX - start.clientX;
        const dy = end.clientY - start.clientY;
        if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5)
          show({ previous: active.link, current: dx < 0 ? next : back });
      }}
    >
      {slides.map(({ link, title }, i) => (
        <img
          key={link}
          src={link}
          alt={title}
          aria-hidden={link !== active.link}
          className={
            link === previous && link !== active.link ? "leaving" : undefined
          }
          fetchPriority={i === 0 ? "high" : "low"}
          srcSet={
            link === "/campus-680.webp"
              ? "/campus-360.webp 360w, /campus-520.webp 520w, /campus-680.webp 680w"
              : undefined
          }
          sizes="(max-width:760px) 100vw,60vw"
          onLoad={() =>
            setLoaded((urls) => (urls.includes(link) ? urls : [...urls, link]))
          }
        />
      ))}
      {ready.length > 1 && (
        <div className="slidebar">
          <button
            aria-label={t("Previous photo")}
            onClick={() => show({ previous: active.link, current: back })}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={t(paused ? "Play slideshow" : "Pause slideshow")}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <span aria-live={paused ? "polite" : "off"}>
            {active.title} · {index + 1}/{ready.length}
          </span>
          <button
            aria-label={t("Next photo")}
            onClick={() => show({ previous: active.link, current: next })}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}
