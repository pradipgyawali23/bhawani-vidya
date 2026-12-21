import { UpdatesHeader, EmptyUpdates, isUpdate } from "../updates/Updates";
import Gallery from "../gallery/Gallery";
import { ShareLinks } from "../community/Social";
import { Share2 } from "lucide-react";
import React, { useEffect, useRef, useState, lazy, Suspense } from "react";
import { Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { t, translated } from "../../i18n/i18n";
import { api } from "../../services/api";
import { Photo, DatePair, bytes, fileUrl, imagesOf } from "../../shared/components/Widgets";
const PdfPreview = lazy(() => import("./PdfPreview"));
const routes = {
  Notices: "notices",
  News: "news",
  Events: "news",
  Downloads: "downloads",
  Results: "notices",
  Routines: "notices",
};
const groups = ["General", "Exam", "Result", "Admission", "Holiday"];
const shortName = {
  News: "News",
  Events: "Events",
  Notices: "Notice board",
  Results: "Results",
  Routines: "Exam routines",
  Downloads: "Downloads",
};
function Overlay({ children, close, title, keys }) {
  const ref = useRef();
  useEffect(() => {
    const box = ref.current;
    box.showModal();
    return () => box.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className="viewer"
      onCancel={close}
      onKeyDown={keys}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="viewer-top">
          <strong>{title}</strong>
          <button autoFocus onClick={close} aria-label={t("Close")}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function GalleryViewer({ photos, initial, title, close }) {
  const [current, set] = useState(initial);
  const file = photos[current],
    start = useRef(null);
  const slide = (n) => set((current + n + photos.length) % photos.length);
  function keys(e) {
    if (e.key === "ArrowLeft") slide(-1);
    if (e.key === "ArrowRight") slide(1);
  }
  return (
    <Overlay title={title} close={close} keys={keys}>
      <div
        className="lightbox"
        onTouchStart={(e) => {
          start.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - start.current;
          if (Math.abs(delta) > 60) slide(delta < 0 ? 1 : -1);
        }}
      >
        <Photo file={file} large />
        {photos.length > 1 && (
          <>
            <button aria-label={t("Previous photo")} onClick={() => slide(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label={t("Next photo")} onClick={() => slide(1)}>
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      <div className="caption" aria-live="polite">
        <span>{file.caption || file.alt}</span>
        <span>
          {current + 1} / {photos.length}
        </span>
      </div>
    </Overlay>
  );
}
function shareUrl(p) {
  return (
    location.origin +
    location.pathname +
    "#" +
    (p.section === "Event" ? "Events" : p.section) +
    "/" +
    p.id
  );
}
function Share({ post }) {
  const [open, toggle] = useState(false);
  return (
    <div className="share">
      <button
        className="ghost"
        onClick={() => toggle(!open)}
        aria-expanded={open}
      >
        <Share2 size={18} />
        {t("Share")}
      </button>
      {open && (
        <div className="share-options">
          <ShareLinks
            key={post.id}
            url={location.origin + "/publication/" + post.id}
            title={(post.demo ? "[" + t("Demo") + "] " : "") + post.title}
          />
        </div>
      )}
    </div>
  );
}
function FileRow({ file }) {
  const [open, set] = useState(false);
  const url = fileUrl(file);
  const download = (
    <a className="btn" href={url + "?download=true"} download={file.name}>
      {t("Download")}
    </a>
  );
  return (
    <div className="file-row">
      <span>
        {file.name} <small>PDF · {bytes(file.bytes)}</small>
      </span>
      <button className="ghost" onClick={() => set(true)}>
        {t("Preview")}
      </button>
      {download}
      {open && (
        <Overlay title={file.name} close={() => set(false)}>
          <div className="reader">
            <Suspense fallback={<p>{t("Loading document…")}</p>}>
              <PdfPreview url={url} />
            </Suspense>
            <div className="reader-download">{download}</div>
          </div>
        </Overlay>
      )}
    </div>
  );
}

function Meta({ post }) {
  return (
    <div className="meta">
      <span className="badge">
        {t(
          post.section === "Notices"
            ? post.details.category || "General"
            : post.section,
        )}
      </span>
      {post.details.pinned && (
        <span className="badge pinned">{t("Pinned")}</span>
      )}
      {post.new && <span className="badge fresh">{t("New")}</span>}
      <DatePair post={post} />
    </div>
  );
}
function Story({ post, detail = false, downloads = false }) {
  const [current, set] = useState(null);
  const photos = imagesOf(post);
  const url = shareUrl(post);
  const Head = detail ? "h1" : "h2";
  return (
    <article className={detail ? "story reading" : "story"}>
      <Meta post={post} />
      <Head>
        {detail || downloads ? post.title : <a href={url}>{post.title}</a>}
      </Head>
      {detail && photos.length > 0 && (
        <div className="story-images">
          {photos.map((file, i) => (
            <button key={file.id} onClick={() => set(i)}>
              <Photo file={file} />
            </button>
          ))}
        </div>
      )}
      {current !== null && (
        <GalleryViewer
          title={post.title}
          photos={photos}
          initial={current}
          close={() => set(null)}
        />
      )}
      {post.body && !downloads && (
        <p>
          {detail || post.body.length <= 240
            ? post.body
            : post.body.slice(0, 240) + "…"}
        </p>
      )}
      {post.files
        .filter((f) => f.kind === "pdf")
        .map((f) => (
          <FileRow key={f.id} file={f} />
        ))}
      <div className="story-links">
        {post.link && (
          <a href={post.link} target="_blank" rel="noreferrer">
            {" "}
            {t(downloads ? "Open document" : "Open attachment")}
          </a>
        )}
        {!downloads && <Share post={post} />}
      </div>
    </article>
  );
}
const newsPreviews = [
  {
    title: "A closer look at school assembly",
    image: "/assembly.png",
    summary: "See how a photo-led story could introduce families to a day on campus.",
    body: "A full story could explain who led the assembly, what students shared, and which announcements families should look out for.",
  },
  {
    title: "Inside an interschool quiz",
    image: "/district-quiz.jpg",
    summary: "Preview a school news story built around a student competition.",
    body: "An official recap could include the venue, participating schools, and results confirmed by the organisers.",
  },
  {
    title: "Planning a visit to the school",
    image: "/school-gate.jpg",
    summary: "Preview a practical update for families visiting the campus in Khanigaun.",
    body: "The school could use this format to publish confirmed visiting hours, directions to the office, and information families should bring.",
  },
];

function NewsPreview({ story }) {
  return (
    <article className="album news-story">
      <div className="cover">
        <img src={story.image} alt="" loading="lazy" />
      </div>
      <div className="album-info">
        <small className="news-preview-label">Demo story</small>
        <h2>{story.title}</h2>
        <p>{story.summary}</p>
        <details>
          <summary>{t("Read more")}</summary>
          <p>{story.body}</p>
        </details>
      </div>
    </article>
  );
}

function News({ post }) {
  const photo = imagesOf(post)[0];
  return (
    <article className="album news-story">
      <a href={(post.section === "Event" ? "#Events/" : "#News/") + post.id}>
        {photo ? (
          <div className="cover">
            <Photo file={photo} />
          </div>
        ) : (
          <div className="empty-cover">
            <DatePair post={post} />
          </div>
        )}
        <div className="album-info">
          <Meta post={post} />
          <h2>{post.title}</h2>
          <p>{post.body}</p>
          <strong>{t("Read more")}</strong>
        </div>
      </a>
    </article>
  );
}

function NewsSlider({ children }) {
  const cards = React.Children.toArray(children).filter(Boolean);
  const [position, setPosition] = useState(0);
  const last = Math.max(0, cards.length - 2);
  const current = Math.min(position, last);
  return (
    <div className="news-slider">
      <div className="news-slider-window">
        <div className="news-slider-track" data-single={cards.length === 1}
          style={{ "--news-position": -current }}>
          {cards.map((card, index) => (
            <div key={card.key} inert={index < current || index >= current + 2}>
              {card}
            </div>
          ))}
        </div>
      </div>
      {last > 0 && (
        <div className="news-slider-controls">
          <button type="button" disabled={current === 0} onClick={() => setPosition(current - 1)}>
            {t("Previous page")}
          </button>
          <span aria-live="polite">{current + 1}–{current + 2} / {cards.length}</span>
          <button type="button" disabled={current === last} onClick={() => setPosition(current + 1)}>
            {t("More")}
          </button>
        </div>
      )}
    </div>
  );
}

function Archive({ page, id }) {
  const route = routes[page],
    detail = !!id && ["news", "notices"].includes(route);
  const [filter, set] = useState({
    category: { Results: "Result", Routines: "Exam" }[page] || "",
    q: "",
    start: "",
    end: "",
  });
  const [number, go] = useState(1),
    [data, update] = useState(null),
    [error, fail] = useState(false),
    [retry, refresh] = useState(0);
  const size = route === "news" ? 6 : 8;
  const updates = isUpdate(page);
  const url = detail
    ? route + "/" + encodeURIComponent(id)
    : route +
      "?" +
      new URLSearchParams({
        ...Object.fromEntries(Object.entries(filter).filter(([, v]) => v)),
        ...(route === "news"
          ? { category: page === "Events" ? "Event" : "News" }
          : {}),
        page: number,
        limit: size,
      });
  useEffect(() => {
    let active = true;
    fail(false);
    const timer = setTimeout(
      async () => {
        try {
          const result = await api(url);
          if (!active) return;
          update(
            detail
              ? { items: [translated(result)], total: 1 }
              : { ...result, items: result.items.map(translated) },
          );
          if (detail && route === "notices")
            api(url + "/view", "POST").catch(() => {});
        } catch {
          if (active) fail(true);
        }
      },
      filter.q ? 220 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [url, retry, detail, route, filter.q]);
  function change(values) {
    set({ ...filter, ...values });
    go(1);
  }
  function jump(n) {
    go(n);
    window.scrollTo({ top: 0 });
  }
  const items = data?.items || [],
    total = data?.total || 0;
  const options = route === "notices" ? groups : [];
  const categories = route === "notices" || route === "news";
  const cards = route === "news";
  const showPreviews = page === "News" && number === 1 &&
    !Object.values(filter).some(Boolean);
  const title = t(shortName[page]);
  return (
    <main
      data-sample={items.some((p) => p.demo) || undefined}
      className={"wrap block archive" + (updates && !detail ? " updates" : "")}
      id="main"
      tabIndex={-1}
    >
      {!detail && (
        <>
          {updates ? (
            <UpdatesHeader page={page} />
          ) : (
            <div className="section-top">
              <h1>{title}</h1>
              {route === "notices" && (
                <a href="/rss.xml" className="rss">
                  RSS
                </a>
              )}
              {route === "news" && (
                <a href="#Calendar">{t("Academic calendar")}</a>
              )}
              {route === "downloads" && (
                <a href="#Notices">{t("Notice board")}</a>
              )}
            </div>
          )}
          <div className="toolbox">
            <label className="searchbox">
              <Search />
              <input
                type="search"
                maxLength={120}
                aria-label={t("Search")}
                placeholder={t("Search by title or keyword")}
                value={filter.q}
                onChange={(e) => change({ q: e.target.value })}
              />
            </label>
            {categories && (
              <>
                <label>
                  {t("From")}
                  <input
                    aria-label={t("From")}
                    type="date"
                    value={filter.start}
                    max={filter.end}
                    onChange={(e) => change({ start: e.target.value })}
                  />
                </label>
                <label>
                  {t("To")}
                  <input
                    aria-label={t("To")}
                    type="date"
                    value={filter.end}
                    min={filter.start}
                    onChange={(e) => change({ end: e.target.value })}
                  />
                </label>
              </>
            )}
            <button
              className="ghost"
              onClick={() =>
                change({ q: "", category: "", start: "", end: "" })
              }
            >
              {t("Reset")}
            </button>
          </div>
          <div className="section-top">
            {!!options.length && (
              <div className="filters">
                {["", ...options].map((key) => (
                  <button
                    key={key}
                    aria-pressed={filter.category === key}
                    onClick={() => change({ category: key })}
                  >
                    {t(key || "All")}
                  </button>
                ))}
              </div>
            )}
            {data && (
              <small aria-live="polite">
                {total} {t(total === 1 ? "item" : "items")}
                {showPreviews && " · " + newsPreviews.length + " demo stories"}
              </small>
            )}
          </div>
        </>
      )}
      {error ? (
        <div role="alert">
          <p>
            {t(detail ? "This item is unavailable." : "Updates unavailable")}
          </p>
          <button onClick={() => refresh(retry + 1)}>{t("Retry")}</button>
        </div>
      ) : !data ? (
        <p role="status">{t("Loading…")}</p>
      ) : detail ? (
        <Story post={items[0]} detail />
      ) : (
        <>
          {cards ? (
            <NewsSlider key={url}>
              {items.map((post) => <News post={post} key={post.id} />)}
              {showPreviews && newsPreviews.map((story) => (
                <NewsPreview key={story.title} story={story} />
              ))}
            </NewsSlider>
          ) : (
            <div className="results">
              {items.map((post) => (
                <Story post={post} key={post.id} downloads={route === "downloads"} />
              ))}
            </div>
          )}
          {!total && !showPreviews && updates && (
            <EmptyUpdates
              page={page}
              filtered={Object.values(filter).some(Boolean)}
              reset={() => change({ q: "", start: "", end: "", category: "" })}
            />
          )}
          {!total && !updates && (
            <div className="empty">
              <h2>{t("No matching items")}</h2>
              <p>{t("Try a different search or check again later.")}</p>
            </div>
          )}
          {total > size && (
            <div className="pager">
              <button
                aria-label={t("Previous page")}
                disabled={number <= 1}
                onClick={() => jump(number - 1)}
              >
                <ChevronLeft />
              </button>
              {number} / {Math.ceil(total / size)}
              <button
                aria-label={t("Next page")}
                disabled={number * size >= total}
                onClick={() => jump(number + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
export default function Publications(props) {
  return props.page === "Gallery" ? (
    <Gallery Viewer={GalleryViewer} />
  ) : (
    <Archive {...props} />
  );
}
