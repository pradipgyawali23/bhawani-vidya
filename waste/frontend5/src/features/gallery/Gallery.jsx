import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Images,
  MapPin,
  Search,
  LayoutGrid,
  Rows3,
  Maximize2,
  SlidersHorizontal,
} from "lucide-react";
import { api } from "../../services/api";
import { nepali, translated } from "../../i18n/i18n";
import { Photo, imagesOf } from "../../shared/components/Widgets";
import "./gallery.css";

const l = (en, ne) => (nepali ? ne : en);
const campus = l("Campus", "विद्यालय परिसर"),
  academics = l("Academics", "शैक्षिक गतिविधि");
const assembly = {
  url: "/assembly.png",
  alt: l(
    "Morning assembly in the school courtyard",
    "विद्यालय प्राङ्गणमा बिहानको सभा",
  ),
  caption: l("Morning assembly · Khanigaun", "बिहानको सभा · खानीगाउँ"),
};
const galleryHero = {
  url: "/gallery-play.webp",
  alt: l("Illustration of schoolchildren playing with hoops and skipping ropes", "घेरा र डोरीसँग खेलिरहेका विद्यालयका बालबालिकाको चित्र"),
  caption: l("Playtime · Illustration", "खेल्ने समय · चित्र"),
};
const archive = [
  {
    id: "campus",
    category: campus,
    title: l("Campus life", "विद्यालय जीवन"),
    body: l(
      "From the entrance gate to morning assembly",
      "विद्यालयको प्रवेशद्वारदेखि बिहानको सभासम्म",
    ),
    photos: [
      {
        url: "https://i0.wp.com/bahinieducationproject.org/wp-content/uploads/2024/06/4E5D0128-5243-4535-B20E-16546C40B597_1_201_a-1.jpeg?fit=1024%2C1024&ssl=1",
        alt: l("Shree Bhawani Vidyapeeth entrance, Parbat · Bahini Education Project", "श्री भवानी विद्यापीठ प्रवेशद्वार, पर्वत · बहिनी एजुकेशन प्रोजेक्ट"),
        caption: l("School entrance · Bahini Education Project", "विद्यालय प्रवेशद्वार · बहिनी एजुकेशन प्रोजेक्ट"),
      },
      {
        url: "/school-gate.jpg",
        alt: l(
          "Entrance to Shree Bhawani Vidyapeeth",
          "श्री भवानी विद्यापीठको प्रवेशद्वार",
        ),
        caption: l(
          "School entrance · Radio Parbat, 2016",
          "विद्यालय प्रवेशद्वार · रेडियो पर्वत, २०१६",
        ),
      },
      assembly,
    ],
  },
  {
    id: "quiz",
    category: academics,
    title: l("Science and maths quiz", "विज्ञान तथा गणित हाजिरीजवाफ"),
    body: l(
      "Eleven schools from Parbat competed in the courtyard.",
      "विद्यालय प्राङ्गणमा पर्वतका ११ विद्यालयबीच प्रतिस्पर्धा भयो।",
    ),
    photos: [
      {
        url: "/district-quiz.jpg",
        alt: l(
          "District quiz teams in the courtyard",
          "विद्यालय प्राङ्गणमा हाजिरीजवाफका टोलीहरू",
        ),
        caption: l(
          "District quiz · Lokatantra Online, 2024",
          "जिल्लास्तरीय हाजिरीजवाफ · लोकतन्त्र अनलाइन, २०२४",
        ),
      },
    ],
  },
];
function album(post) {
  const p = translated(post),
    photos = imagesOf(p);
  if (p.link) photos.push({ url: p.link, alt: p.title, caption: p.body });
  return {
    ...p,
    photos,
    category: p.details?.category || l("School life", "विद्यालय गतिविधि"),
  };
}
export default function Gallery({ Viewer }) {
  const [records, setRecords] = useState([]),
    [failed, fail] = useState(false),
    [retry, reload] = useState(0);
  const [query, search] = useState(""),
    [category, filter] = useState(""),
    [all, expand] = useState(false),
    [limit, show] = useState(6),
    [compact, layout] = useState(false),
    [view, open] = useState(null),
    [reverse, sort] = useState(false);
  useEffect(() => {
    let live = true;
    async function load() {
      fail(false);
      const rows = [];
      for (let page = 1; live; page++) {
        const data = await api("albums?limit=30&page=" + page);
        if (!live) return;
        rows.push(...data.items);
        if (!data.items.length || rows.length >= data.total) break;
      }
      if (live) setRecords(rows.map(album).filter((a) => a.photos.length));
    }
    load().catch(() => {
      if (live) fail(true);
    });
    return () => {
      live = false;
    };
  }, [retry]);
  const albums = [...records, ...archive];
  const categories = [...new Set(albums.map((a) => a.category))];
  const q = query.trim().toLowerCase();
  const matches = albums.filter(
    (a) =>
      (!category || category === a.category) &&
      [
        a.title,
        a.category,
        a.body,
        ...a.photos.flatMap((f) => [f.alt, f.caption, f.name]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  if (reverse) matches.sort((a, b) => a.title.localeCompare(b.title));
  const photos = matches.flatMap((a) => a.photos);
  function reset() {
    show(6);
    expand(false);
  }
  function display(title, files, index = 0) {
    open({ title, photos: files, initial: index });
  }
  const title = l("Photo gallery", "फोटो ग्यालरी");
  return (
    <main
      className="wrap school-gallery"
      id="main"
      tabIndex={-1}
      data-sample={records.some((a) => a.demo) || undefined}
    >
      <section className="gallery-hero">
        <div>
          <span>
            <MapPin size={16} />{" "}
            {l("Khanigaun, Phalewas–5, Parbat", "खानीगाउँ, फलेवास–५, पर्वत")}
          </span>
          <h1>{title}</h1>
          <p>
            {l(
              "Explore school life at Bhawani Vidyapeeth, from morning assembly to interschool competitions.",
              "बिहानको सभादेखि अन्तरविद्यालय प्रतियोगितासम्म भवानी विद्यापीठका झलकहरू हेर्नुहोस्।",
            )}
          </p>
          <small>
            <Images />{" "}
            {photosLabel(albums.reduce((n, a) => n + a.photos.length, 0))} <i />{" "}
            {albums.length} {l("albums", "एल्बम")}
          </small>
        </div>
        <button onClick={() => display(title, [galleryHero])}>
          <img src={galleryHero.url} alt={galleryHero.alt} fetchPriority="high" />
          <span>
            {galleryHero.caption}
            <Maximize2 />
          </span>
        </button>
      </section>
      <div className="gallery-controls">
        <label>
          <Search />
          <input
            type="search"
            aria-label={l("Search gallery", "ग्यालरी खोज्नुहोस्")}
            placeholder={l(
              "Search photos, events or albums…",
              "फोटो, कार्यक्रम वा एल्बम खोज्नुहोस्…",
            )}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              reset();
            }}
          />
        </label>
        <button onClick={() => sort(!reverse)} aria-pressed={reverse}>
          <SlidersHorizontal />
          {reverse ? l("A–Z", "वर्णक्रम") : l("Featured", "प्रमुख")}
        </button>
      </div>
      <div className="gallery-chips">
        {["", ...categories].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => {
              filter(c);
              reset();
            }}
          >
            {c || l("All photos", "सबै फोटो")}
          </button>
        ))}
      </div>
      {failed && (
        <p role="alert">
          {l(
            "Published albums could not be loaded.",
            "प्रकाशित एल्बम लोड हुन सकेन।",
          )}{" "}
          <button onClick={() => reload(retry + 1)}>
            {l("Retry", "फेरि प्रयास गर्नुहोस्")}
          </button>
        </p>
      )}
      {!matches.length ? (
        <div className="gallery-empty">
          <p>{l("No matching photos.", "कुनै फोटो भेटिएन।")}</p>
          <button
            onClick={() => {
              search("");
              filter("");
              reset();
            }}
          >
            {l("Clear filters", "फिल्टर हटाउनुहोस्")}
          </button>
        </div>
      ) : (
        <>
          <div className="gallery-heading">
            <h2>
              {q || category || reverse || all
                ? l("Albums", "एल्बम")
                : l("Featured albums", "प्रमुख एल्बम")}
            </h2>
            {matches.length > 4 && (
              <button onClick={() => expand(!all)}>
                {all
                  ? l("Show less", "कम देखाउनुहोस्")
                  : l("View all albums", "सबै एल्बम")}
              </button>
            )}
          </div>
          <div className="gallery-cards">
            {matches.slice(0, all ? undefined : 4).map((a) => (
              <article key={a.id} className="album">
                <button onClick={() => display(a.title, a.photos)}>
                  <div className="gallery-cover">
                    <Photo file={a.photos[0]} />
                    <span>
                      <Images />
                      {photosLabel(a.photos.length)}
                    </span>
                  </div>
                  <div className="gallery-info">
                    <ArrowUpRight />
                    <small>{a.category}</small>
                    <h3>{a.title}</h3>
                    <p>{a.body}</p>
                  </div>
                </button>
              </article>
            ))}
          </div>
          <div className="gallery-heading">
            <h2>{l("Photographs", "तस्बिरहरू")}</h2>
            <div>
              {[LayoutGrid, Rows3].map((Icon, i) => (
                <button
                  key={i}
                  aria-label={
                    i
                      ? l("Large photos", "ठूला फोटो")
                      : l("Photo grid", "फोटो ग्रिड")
                  }
                  aria-pressed={compact === !!i}
                  onClick={() => layout(!!i)}
                >
                  <Icon />
                </button>
              ))}
            </div>
          </div>
          <div className={"gallery-shots" + (compact ? " wide" : "")}>
            {photos.slice(0, limit).map((file, i) => (
              <button
                key={file.id || file.url + i}
                onClick={() => display(title, photos, i)}
              >
                <Photo file={file} />
                <span>{file.alt || file.caption || title}</span>
              </button>
            ))}
          </div>
          {photos.length > limit && (
            <button className="gallery-more" onClick={() => show(limit + 6)}>
              {l("Load more photographs", "थप तस्बिरहरू")}
            </button>
          )}
        </>
      )}
      {view && <Viewer {...view} close={() => open(null)} />}
      <div className="gallery-sources">
        {l("Photo credits", "फोटो स्रोत")} ·{" "}
        <a href="https://bahinieducationproject.org/students/" target="_blank" rel="noreferrer">
          Bahini Education Project
        </a>{" "}
        ·{" "}
        <a href="https://www.collegenp.com/college/bhawani-vidyapeeth-secondary-school" target="_blank" rel="noreferrer">
          CollegeNP
        </a>{" "}
        ·{" "}
        <a href="https://radioparbat.blogspot.com/2016/08/blog-post_8.html" target="_blank" rel="noreferrer">
          Radio Parbat
        </a>{" "}
        ·{" "}
        <a href="https://www.lokatantraonline.com/2024/03/28742/" target="_blank" rel="noreferrer">
          Lokatantra Online
        </a>
      </div>
    </main>
  );
}
function photosLabel(n) {
  return n + " " + l(n === 1 ? "photo" : "photos", "फोटो");
}
