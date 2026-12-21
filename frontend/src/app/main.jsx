import { applyTheme } from "../theme/theme";
import SiteSearch from "../features/search/SiteSearch";
import { UpdatesMenu } from "../features/updates/Updates";
import { AboutMenu } from "../features/about/AboutSections";
import { ShareLinks, Profiles } from "../features/community/Social";
import { AdmissionLinks } from "../features/home/Showcase";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Languages, MapPin, LockKeyhole, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { Inquiry } from "../features/community/Forms";
import { api, sections } from "../services/api";
import "../shared/styles/style.css";
import "../features/school/school.css";
import "../features/home/banner.css";
import "../features/publications/publications.css";
import "../features/about/about.css";
import "../features/community/community.css";
import "../shared/styles/mobile.css";
import "../features/updates/updates.css";
const Admin = React.lazy(() => import("../features/portal/layout/Portal"));
const Publications = React.lazy(() => import("../features/publications/Publications"));
const library = [
  "Notices",
  "News",
  "Events",
  "Gallery",
  "Results",
  "Routines",
  "Downloads",
];
import { Calendar } from "../features/school/School";
import { Academics, AcademicMenu } from "../features/academics/Academics";
import { Home, Banner, About, ContactInfo, address, map } from "../features/home/Core";
import { t, nepali, changeLanguage, translated } from "../i18n/i18n";
const profile =
  "https://edusanjal.com/school/bhawani-bidya-pith-higher-secondary/";
const nav = [
  "Home",
  "About",
  "Programs",
  "Updates",
  "Gallery",
  "Contact",
];
const href = (s) => "#" + s.replace(" ", "-");
const pageName = () =>
  [...sections, "Events", "Results", "Routines", "Admin", "Calendar"].find(
    (s) => href(s) === location.hash.split("/")[0],
  ) || "Home";
const label = (s) =>
  t(
    { Programs: "Academics", About: "About us", Routines: "Exam routines" }[
      s
    ] || s,
  );
function Brand() {
  return (
    <a className="brand" href="#Home">
      <span className="mark">
        <img src="/school-emblem.svg" alt="" />
      </span>
      <span>
        {t("Shree Bhawani Vidyapeeth")}
        <small>{t("Secondary School")}</small>
      </span>
    </a>
  );
}
const roles = ["Admin", "Student", "Teacher", "Parent"];
function portalUrl(user) {
  return "#Admin/" + (roles.find(role => role.toLowerCase() === user.role) || "Admin");
}
function Header({ page, user, signOut, dark, switchMode }) {
  const [open, toggle] = useState(false);
  const header = React.useRef(null);
  React.useLayoutEffect(() => {
    const bar = header.current;
    const upper = bar.querySelector(".top");
    const lower = bar.querySelector(".head");
    const root = bar.parentElement;
    function syncScroll() {
      bar.toggleAttribute("data-scrolled", window.scrollY > upper.offsetHeight);
    }
    function measure() {
      root.style.setProperty("--nav-height", lower.offsetHeight + "px");
      root.style.setProperty("--site-width", bar.clientWidth + "px");
      syncScroll();
      bar.style.top = -upper.offsetHeight + "px";
      document.documentElement.style.scrollPaddingTop = lower.offsetHeight + "px";
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    window.addEventListener("scroll", syncScroll, { passive: true });
    observer.observe(upper);
    observer.observe(lower);
    return () => {
      window.removeEventListener("scroll", syncScroll);
      root.style.removeProperty("--nav-height");
      root.style.removeProperty("--site-width");
      observer.disconnect();
      document.documentElement.style.removeProperty("scroll-padding-top");
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 1121px)");
    const close = () => toggle(false);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [open]);
  useEffect(() => toggle(false), [page]);
  return (
    <header
      ref={header}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          toggle(false);
          document.querySelector(".burger").focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main").focus();
        }}
      >
        {t("Skip to content")}
      </a>
      <div className="top">
        <div className="wrap row">
          <a className="school-directions" href={map} target="_blank" rel="noopener noreferrer">
            <MapPin size={17} aria-hidden="true" />
            <span>{address}, {nepali ? "नेपाल" : "Nepal"}</span>
          </a>
          <small className="preview-note">{t("Includes sample content")}</small>
          <a className="community-link" href="#Alumni">
            {t("Alumni")}
          </a>
          <a className="community-link" href="#Clubs">
            {t("Clubs")}
          </a>
          <a href="#Career">{t("Career")}</a>
          <a href="#Downloads">{t("Downloads")}</a>
          {user ? <>
            <a className="portal-link" href={portalUrl(user)}>My portal</a>
            <button className="login-link" onClick={signOut}><LogOut size={16} />Sign out</button>
          </> : <a className="login-link" href="#Admin/Login">
            <LockKeyhole size={16} aria-hidden="true" />
            Login
          </a>}
          <div className="navbar-tools">
            <button
              type="button"
              className="language-toggle"
              aria-label={nepali ? "Switch to English" : "नेपालीमा बदल्नुहोस्"}
              onClick={changeLanguage}
            >
              <Languages size={18} aria-hidden="true" />
              <span lang={nepali ? "en" : "ne"}>{nepali ? "English" : "नेपाली"}</span>
            </button>
            <SiteSearch />
          <button className="mode-toggle" type="button" aria-pressed={dark}
              aria-label={nepali ? "गाढा मोड" : "Dark mode"}
              title={dark ? "Light mode" : "Dark mode"} onClick={switchMode}>
              {dark ? <Sun size={18}/> : <Moon size={18}/>}
            </button>
          </div>
        </div>
      </div>
      <div className="wrap row head">
        <Brand />
        <button
          className="burger"
          aria-label={t("Toggle navigation")}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="navigation" className={open ? "open" : ""}>
          {[
            ...nav,
            ...(open
              ? [
                  "Alumni",
                  "Clubs",
                  "Achievements",
                  "Scholarships",
                  "Career",
                  "Downloads",
                  "Admin",
                ]
              : []),
          ].map((s) => s === "Programs" ? (
            <AcademicMenu key={s} active={page === s} close={() => toggle(false)} />
          ) : s === "Updates" ? (
            <UpdatesMenu key={s} page={page} close={() => toggle(false)} />
          ) : s==="About" ? <AboutMenu key={s} active={page===s} close={()=>toggle(false)}/> : (
            <a
              className={page === s ? "active" : ""}
              aria-current={page === s ? "page" : undefined}
              onClick={() => toggle(false)}
              key={s}
              href={s === "Admin" ? (user ? portalUrl(user) : "#Admin/Login") : href(s)}
            >
              {s === "Admin" ? (user ? "My portal" : t("Login")) : label(s)}
            </a>
          ))}
          <a className={page === "Admissions" ? "btn active" : "btn"} aria-current={page === "Admissions" ? "page" : undefined} href="#Admissions" onClick={() => toggle(false)}>
            {t("Admissions")}
          </a>
        </nav>
      </div>
    </header>
  );
}
function Content({ page, posts, reload, session }) {
  if (library.includes(page))
    return (
      <React.Suspense
        fallback={
          <main className="wrap block" aria-busy="true">
            …
          </main>
        }
      >
        <Publications page={page} id={location.hash.split("/")[1]} />
      </React.Suspense>
    );
  const list = posts.filter((p) => p.section === page);
  return (
    <main
      className={
        page === "About"
          ? "wrap block about-page"
          : page === "Programs" ? undefined
          : page === "Admin"
            ? "wrap block staff-portal"
            : "wrap block"
      }
      id="main"
      tabIndex={-1}
    >
      {page === "Programs" ? (
        <>
          <Banner posts={posts} academic />
          <div className="wrap block academic-page">
            <Academics posts={posts} />
          </div>
        </>
      ) : page === "About" ? (
        <About posts={posts} />
      ) : (
        <h1>
            {page === "Admin"
              ? roles.includes(location.hash.split("/")[1])
                ? location.hash.split("/")[1] + " portal"
                : "Staff portal"
              : label(page)}
        </h1>
      )}
      {page === "Calendar" && <Calendar posts={posts} />}

      {page === "Useful links" && (
        <article>
          <a href="https://neb.gov.np/">{t("National Examination Board")}</a>
          <p />
          <a href={profile}>{t("Edusanjal school profile")}</a>
          <p />
          <a href="https://phalewasmun.gov.np/">{t("Phalewas Municipality")}</a>
        </article>
      )}
      {page === "Social share" && (
        <>
          <Profiles posts={posts} />
          <ShareLinks />
        </>
      )}
      {["Alumni", "Clubs", "Achievements", "Scholarships"].includes(page) && (
        <>
          <div className="community-menu">
            {["Alumni", "Clubs", "Achievements", "Scholarships"].map((s) => (
              <a
                key={s}
                href={href(s)}
                aria-current={page === s ? "page" : undefined}
              >
                {t(s)}
              </a>
            ))}
          </div>
          {page === "Alumni" ? (
            <div className="community-grid">
              <div>
                <img src="/campus-680.webp" alt={t("Morning assembly")} />
                <h2>{t("Stay connected with your school")}</h2>
                <p>
                  {t(
                    "Tell us when you studied in Khanigaun and what you have been doing since. You can offer career guidance, share a memory or help organise a reunion.",
                  )}
                </p>
                <p>
                  {t(
                    "Only school staff can see your registration. Contact the office to change or remove it.",
                  )}
                </p>
                <a href="#Contact">{t("Contact the school office")}</a>
              </div>
              <Inquiry page="Alumni" />
            </div>
          ) : null}
          {page === "Alumni" && list.length > 0 && (
            <h2>{t("Alumni news and stories")}</h2>
          )}
          {page === "Achievements" && !list.length && (
            <p>
              {t("No achievements have been published yet.")}{" "}
              <a href="#Gallery">{t("Photo gallery")}</a>
            </p>
          )}
          {page === "Scholarships" && (
            <p>
              {t(
                "Ask the school office about eligibility, required documents and application dates.",
              )}{" "}
              <a href="#Contact">{t("Contact the school office")}</a>
            </p>
          )}
        </>
      )}
      {page === "Clubs" && (
        <p>
          {t("Interested in sports, music or dance?")}{" "}
          <a href="#Contact">
            {t("Ask the office about activities and meeting times.")}
          </a>
        </p>
      )}
      {list.map((p) => (
        <article className={page === "Programs" ? "wrap block" : undefined} key={p.id}>
          <small>{new Date(p.created).toLocaleDateString("en-GB")}</small>
          <h2>{p.title}</h2>
          <p>{p.body}</p>
          {p.link && <a href={p.link}>{t("Open link")}</a>}
        </article>
      ))}
      {!list.length && page === "Career" && (
        <p>{t("No vacancies published yet.")}</p>
      )}
      {["Contact", "Admissions", "Career"].includes(page) && (
        <div className="cols">
          <div>
            <h2>{t("School office")}</h2>
            <ContactInfo posts={posts} />
            {page === "Admissions" && (
              <>
                <p>
                  {t(
                    "Ask about available places, subjects and scholarships. An enquiry does not reserve a place.",
                  )}
                </p>
                <AdmissionLinks posts={posts} />
                <h3>{t("How to enquire")}</h3>
                <ol>
                  <li>
                    {t("Choose a grade and enter a guardian’s phone number.")}
                  </li>
                  <li>{t("Send your questions to the school office.")}</li>
                  <li>
                    {t(
                      "Ask the office to confirm availability and the documents needed before you visit.",
                    )}
                  </li>
                </ol>
                <p>
                  {t("You can make an enquiry without uploading a document.")}
                </p>
              </>
            )}
          </div>
          <Inquiry page={page} />
        </div>
      )}
      {page === "Admin" && (
        <React.Suspense fallback={<p>Loading staff portal…</p>}>
          <Admin key={session.user?.email || session.user?.role || "guest"} reload={reload} {...session} />
        </React.Suspense>
      )}
    </main>
  );
}
function App() {
  const [{user, local, ready}, setSession] = useState({user:null, ready:false});
  const [authError, report] = useState("");
  const revision = React.useRef(0);
  function setUser(next) {
    revision.current++;
    report("");
    setSession(old => ({...old, ready:true, user:next}));
  }
  async function signOut() {
    try {
      await api("auth/logout", "POST");
      setUser(null);
    } catch (error) {
      report(error.message);
    }
  }
  useEffect(() => {
    async function refresh() {
      const id = ++revision.current;
      try {
        const current = await api("auth/me");
        if (id === revision.current) {
          setSession({...current, ready:true});
          report("");
        }
      } catch (error) {
        if (id === revision.current) {
          setSession({user:null, ready:true});
          report(error.message);
        }
      }
    }
    function expired() {
      setUser(null);
      report("Your session ended. Sign in again.");
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("session-ended", expired);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("session-ended", expired);
    };
  }, []);
  const [site, configure] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem("school-mode") === "dark");
  function switchMode() {
    localStorage.setItem("school-mode", dark ? "light" : "dark");
    setDark(!dark);
  }
  React.useLayoutEffect(() => applyTheme(site?.theme, dark), [site?.theme, dark]);
  useEffect(() => {
    function refreshTheme() {
      api("settings/public").then(configure).catch(() => {});
    }
    window.addEventListener("focus", refreshTheme);
    return () => window.removeEventListener("focus", refreshTheme);
  }, []);
  const [route, set] = useState(location.hash),
    [records, update] = useState([]),
    [error, warn] = useState(false);
  const page = pageName();
  useEffect(() => {
    if (user && page === "Admin" && route !== portalUrl(user))
      location.replace(portalUrl(user));
  }, [user, page, route]);
  const posts =
    page === "Admin"
      ? records
      : records
          .map(translated)
          .sort(
            (a, b) => Number(!!b.details?.pinned) - Number(!!a.details?.pinned),
          );
  async function reload() {
    try {
      const [core, meta] = await Promise.all([
        api("posts?core=true"),
        api("settings/public"),
      ]);
      update(core);
      configure(meta);
      warn(false);
    } catch {
      warn(true);
    }
  }
  useEffect(() => {
    document.title =
      label(page) +
      " | " +
      (site?.site_title || "Shree Bhawani Vidyapeeth Secondary School");
    if (site)
      document.querySelector('meta[name="description"]').content =
        site.description;
  }, [page, site]);
  useEffect(() => {
    reload();
    window.onhashchange = () => {
      set(location.hash);
      window.scrollTo(0, 0);
      reload();
    };
  }, []);
  return (
    <>
      <Header {...{page,user,signOut,dark,switchMode}} />
      {authError && <p role="alert">{authError}</p>}
      {error && (
        <center>
          {t("Updates unavailable")}.{" "}
          <button onClick={reload}>{t("Retry")}</button>
        </center>
      )}
      {page === "Home" ? (
        <Home posts={posts} />
      ) : (
        <Content session={{user,local,ready,setUser,signOut}} key={route} {...{ page, posts, reload }} />
      )}
      <footer>
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <Brand />
              <ContactInfo posts={posts} footer />
            </div>
            {[
              [
                "Explore the school",
                ["About", "Programs", "Admissions", "Gallery", "Clubs"],
              ],
              [
                "Student resources",
                ["Notices", "Results", "Routines", "Downloads", "Calendar"],
              ],
              [
                "Stay connected",
                ["News", "Contact", "Career", "Useful links", "Admin"],
              ],
            ].map(([title, links]) => (
              <div key={title}>
                <strong>{t(title)}</strong>
                {links.map((s) => (
                  <a key={s} href={s === "Admin" ? (user ? portalUrl(user) : "#Admin/Login") : href(s)}>
                    {s === "Admin" ? (user ? "My portal" : t("Login")) : label(s)}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className="social-widget school-share">
            <strong>{t("Share this school")}</strong>
            <ShareLinks />
          </div>
          <small>
            © {new Date().getFullYear()} Shree Bhawani Vidyapeeth Secondary
            School. · {t("Website by DhamiPlus")} ·{" "}
            <a href={profile}>{t("School profile")}</a>
          </small>
        </div>
      </footer>
    </>
  );
}
// A tab left open across deployments may request a retired Vite chunk.
window.addEventListener("vite:preloadError", () => {
  const key = "school-last-chunk-retry";
  try {
    const last = Number(sessionStorage.getItem(key));
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return;
  }
  location.reload();
});

class PageBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="wrap block" role="alert">
        <h2>We couldn't load this page.</h2>
        <button onClick={() => location.reload()}>Reload page</button>
      </main>
    );
  }
}
createRoot(document.getElementById("root")).render(
  <PageBoundary><App /></PageBoundary>,
);
