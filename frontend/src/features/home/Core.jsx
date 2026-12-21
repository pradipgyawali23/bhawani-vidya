import { schoolPhoto } from "../gallery/schoolLife";
import { Topic, local, useAboutSection } from "../about/AboutSections";
import { Profiles } from "../community/Social";
import { Sample, SampleStaff, SampleCommittee } from "./Showcase";
import { DatePair } from "../../shared/components/Widgets";
import React, { useState } from "react";
import BannerPhotos from "./BannerPhotos";
import { t, nepali } from "../../i18n/i18n";
import { Entry, schedule, today } from "../school/School";

export const first = (posts, type) => posts.find((p) => p.section === type);
export const address = t("Khanigaun, Phalewas–5, Parbat");
export const map =
  "https://www.google.com/maps/dir/?api=1&destination=28.1677635%2C83.6524773";
export function ContactInfo({ posts, footer = false }) {
  const phone = first(posts, "School phone")?.title,
    email = first(posts, "School email")?.title;
  const hours = first(posts, "Office hours");
  const [showMap, expand] = useState(false);
  return (
    <div className="office">
      <p>
        {address}
        <br />
        {t("Gandaki Province, Nepal")}
      </p>
      {phone && (
        <p>
          <a href={"tel:" + phone}>{phone}</a>
        </p>
      )}
      {email && (
        <p>
          <a href={"mailto:" + email}>{email}</a>
        </p>
      )}
      {hours && (
        <p>
          {t("Office hours")} · {hours.title}
        </p>
      )}
      <Profiles posts={posts} />
      {footer ? (
        <>
          <a href="#Contact">{t("Contact the school office")}</a>
        </>
      ) : (
        <>
          <div className="map-panel">
            {showMap ? (
              <iframe
                loading="lazy"
                title={t("Find us on Google Maps")}
                referrerPolicy="no-referrer-when-downgrade"
                src="https://maps.google.com/maps?q=Bhawani+Vidyapeeth+Secondary+School+Khanigaun+Parbat+Nepal&output=embed"
              />
            ) : (
              <button className="ghost" onClick={() => expand(true)}>
                {t("Open the map")}
              </button>
            )}
            <a href={map}>{t("Find us on Google Maps")}</a>
          </div>
        </>
      )}
    </div>
  );
}
function Principal({ posts, short = false }) {
  const p = first(posts, "Principal message");
  return (
    <section className="letter">
      <h2>{t("Principal’s message")}</h2>
      {p?.link && <img className="portrait" src={p.link} alt={p.title} />}
      <p>
        {short && p?.body.length > 225
          ? p.body.slice(0, 225) + "…"
          : p?.body || <Sample posts={posts} type="Principal message" />}
      </p>
      {p && <strong>{p.title}</strong>}
      {short && (
        <p>
          <a href="#About">{t("About us")}</a>
        </p>
      )}
    </section>
  );
}
export function Banner({ posts, academic = false }) {
  return (
    <section className="hero">
      <BannerPhotos posts={posts} />
      <div className="wrap intro">
        {academic ? (
          <div className="academic-copy">
            <div className="eyebrow">{t("Academics")} · {t("Shree Bhawani Vidyapeeth")}</div>
            <h1>{nepali ? "कक्षा १ देखि" : "From Grade 1"}<br />
              <em>{nepali ? "कक्षा १२ सम्म" : "to Grade 12"}</em>
            </h1>
            <p>{nepali
              ? "खानीगाउँमा आधारभूत तहदेखि कक्षा १० सम्म अध्ययन गरेपछि विद्यार्थीले कक्षा ११ र १२ मा शिक्षा वा व्यवस्थापन रोज्न सक्छन्।"
              : "At our school in Khanigaun, students progress through basic education and prepare for the SEE in Grade 10. For Grades 11 and 12, they choose Education or Management."}</p>
          </div>
        ) : <>
        <div className="eyebrow">{t("Community school · Parbat, Nepal")}</div>
        <h1>
          {t("Shree Bhawani")}
          <br />
          <em>{t("Vidyapeeth")}</em>
          <br />
          {t("Secondary School")}
        </h1>
        <p>
          {t(
            "Grades 1–12 in Khanigaun, with Education and Management at +2 level.",
          )}
        </p>
        </>}
        <div className="actions">
          <a className="btn gold" href={academic ? "#Programs/levels" : "#Programs"}>
            {t("Explore programs")}
          </a>
          <a href={academic ? "#Admissions" : "#About"}>
            {t(academic ? "Admissions" : "Our story")}
          </a>
        </div>
      </div>
    </section>
  );
}
export function Home({ posts }) {
  const welcome = first(posts, "Welcome");
  const notices = posts.filter((p) => p.section === "Notices").slice(0, 5);
  const events = schedule(posts)
    .filter((p) => p.event_date >= today())
    .slice(0, 5);
  return (
    <main id="main" tabIndex={-1}>
      <Banner posts={posts} />
      <div className="wrap updates">
        <div className="quick">
          {["Results", "Routines", "Admissions", "Contact"].map((path) => (
            <a key={path} href={"#" + path}>
              {t(path === "Routines" ? "Exam routines" : path)}
            </a>
          ))}
        </div>
        <div className="boards">
          {[
            [notices, "Latest notices", "Notices", "No notices published yet."],
            [
              events,
              "Upcoming events",
              "Calendar",
              "No upcoming dates announced.",
            ],
          ].map(([items, title, path, empty]) => (
            <section key={path}>
              <h2>{t(title)}</h2>
              {items.length ? (
                items.map((p) => <Entry key={p.id} p={p} />)
              ) : (
                <p>{t(empty)}</p>
              )}
              <a href={"#" + path}>
                {t(path === "Calendar" ? "Academic calendar" : "View all")}
              </a>
            </section>
          ))}
        </div>
        <Stories posts={posts} />
        <section className="welcome">
          <h2>{welcome?.title || t("Welcome to Bhawani Vidyapeeth")}</h2>
          <p>
            {welcome?.body ||
              t(
                "Find school notices, compare +2 streams or send a question to the school office.",
              )}
          </p>
          <a href="#About">{t("About us")}</a>
        </section>
        <div className="facilities">
          <strong>{t("Facilities")}</strong>
          {[
            "Library",
            "Computer lab",
            "Science lab",
            "Sports ground",
            "Hall",
            "Counselling",
            "Scholarships",
          ].map((s) => (
            <span key={s}>{t(s)}</span>
          ))}
        </div>
        <div className="cols">
          <Principal posts={posts} short />
          <section>
            <h2>{t("School office")}</h2>
            <ContactInfo posts={posts} />
          </section>
        </div>
      </div>
    </main>
  );
}
export function About({ posts }) {
  useAboutSection();
  const demo = posts.some((p) => p.demo);
  const [level, choose] = useState("All");
  const staff = posts.filter(
    (p) =>
      p.section === "Staff" && (level === "All" || p.details?.level === level),
  );
  const committee = posts.filter((p) => p.section === "Committee");
  const sampleCommittee = !committee.length && posts.some((p) => p.demo);
  return (
    <>
      <section className="about-lead" id="about-introduction" tabIndex={-1}>
        <div className="about-copy">
          <h1>{local("Introduction", "परिचय")}</h1>
          <p className="about-summary">
            {t(
              "Shree Bhawani Vidyapeeth is a community school in Khanigaun, Parbat. We teach Grades 1–12 and offer Education and Management at the +2 level.",
            )}
          </p>
          <p>
            <a
              href="https://www.doe.gov.np/assets/uploads/files/094e44803cff92f49923bea8ff25b2bd.pdf#page=141"
              target="_blank"
              rel="noreferrer"
            >
              {t("School code")} 440240005
            </a>
          </p>
          <h2 id="about-history" tabIndex={-1}>
            {t("History")}
          </h2>
          <p>
            {local(
              "Bhawani Prashad Lamsal helped establish the school during the Rana period. It began as Saraswoti Bhasha Pathshalla and became a secondary school in 1953.",
              "राणा कालमा भवानीप्रसाद लम्सालको पहलमा सरस्वती भाषा पाठशालाका रूपमा सुरु भएको विद्यालय सन् १९५३ मा माध्यमिक तहमा स्तरोन्नति भयो।",
            )}{" "}
            <a
              href="https://edusanjal.com/school/bhawani-bidya-pith-higher-secondary/"
              target="_blank"
              rel="noreferrer"
            >
              Edusanjal ↗
            </a>
          </p>
          {first(posts, "History")?.body &&
            first(posts, "History").body !==
              "Secondary education at Bhawani Vidyapeeth dates to 1953. Today the school serves families in Khanigaun, Phalewas Municipality, Parbat." && <p>{first(posts, "History").body}</p>}
          <div className="about-links">
            <a className="btn" href="#Programs">
              {t("Explore programs")}
            </a>
            <a href="#Contact">{t("Contact")}</a>
          </div>
        </div>
        <a href="#Gallery" className="about-campus">
          <img
            src="/school-life/0.webp"
            srcSet="/school-life/0-small.webp 520w, /school-life/0.webp 973w"
            sizes="(max-width:760px) 89vw, 45vw"
            fetchPriority="high"
            alt={schoolPhoto(0).alt}
          />
          <span>{t("Photo gallery")}</span>
        </a>
      </section>
      <Topic id="values" />
      <Topic id="strengths" />
      <div className="boards about-values" id="about-vision" tabIndex={-1}>
        {["Vision", "Mission"].map((s) => (
          <section key={s}>
            <div>
              <h2>{t(s)}</h2>
              <p>
                {first(posts, s)?.body ||
                  (demo ? (
                    <Sample posts={posts} type={s} />
                  ) : s === "Vision" ? (
                    local(
                      "For the school’s current long-term priorities, ask the school office for its latest improvement plan.",
                      "विद्यालयको दीर्घकालीन प्राथमिकताका लागि कार्यालयमा पछिल्लो सुधार योजनाबारे सोध्नुहोस्।",
                    )
                  ) : (
                    local(
                      "Explore the school’s work through its academic programmes, student activities and notices. Contact the office for the official mission statement.",
                      "शैक्षिक कार्यक्रम, विद्यार्थी गतिविधि र सूचनाबाट विद्यालयका कामबारे जान्नुहोस्। आधिकारिक उद्देश्यका लागि कार्यालयमा सम्पर्क गर्नुहोस्।",
                    )
                  ))}
              </p>
            </div>
          </section>
        ))}
      </div>
      <Topic id="learning" />
      <h2 className="team-title" id="about-team" tabIndex={-1}>
        {local("Our team", "हाम्रो टोली")}
      </h2>
      <div className="about-people">
        <div className="about-message">
          {first(posts, "Principal message") || demo ? (
            <Principal posts={posts} />
          ) : (
            <>
              <h2>{local("School office", "विद्यालय कार्यालय")}</h2>
              <p>
                {local(
                  "For admissions, transfer documents or an appointment with the principal, contact the office in Khanigaun, Phalewas–5.",
                  "भर्ना, स्थानान्तरण कागजात वा प्रधानाध्यापकसँग भेटका लागि फलेवास–५ खानीगाउँस्थित कार्यालयमा सम्पर्क गर्नुहोस्।",
                )}
              </p>
              <a href="#Contact">{t("Contact")} →</a>
            </>
          )}
        </div>
        <section className="about-committee">
          <h2>{t("Management committee")}</h2>
          <table>
            <thead>
              <tr>
                <th>{t(sampleCommittee ? "No." : "Name")}</th>
                <th>{t("Role")}</th>
              </tr>
            </thead>
            <tbody>
              {committee.length ? (
                committee.map((p) => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td>{p.body}</td>
                  </tr>
                ))
              ) : sampleCommittee ? (
                <SampleCommittee />
              ) : (
                <tr>
                  <td colSpan={2}>
                    {t("Contact the office for confirmed details.")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
      {demo || posts.some((p) => p.section === "Staff") ? (
        <section className="about-staff">
          <div className="staff-heading">
            <h2>{t("Staff")}</h2>
            <div className="filters">
              {["All", "Basic", "Secondary", "+2", "Other"].map((s) => (
                <button
                  aria-pressed={s === level}
                  key={s}
                  onClick={() => choose(s)}
                >
                  {t(s)}
                </button>
              ))}
            </div>
          </div>
          <div className="cards">
            {staff.length ? (
              staff.map((p) => (
                <article key={p.id}>
                  {p.link && <img src={p.link} alt={p.title} loading="lazy" />}
                  <h3>{p.title}</h3>
                  <small>{t(p.details?.level || "Other")}</small>
                  <p>{p.body}</p>
                </article>
              ))
            ) : posts.some((p) => p.demo) &&
              !posts.some((p) => p.section === "Staff") ? (
              <SampleStaff level={level} />
            ) : (
              <p>{t("No staff listed for this selection.")}</p>
            )}
          </div>
        </section>
      ) : (
        <section className="about-staff">
          <strong>{t("Staff")}</strong> ·{" "}
          {local(
            "To reach a class teacher, include the grade, section and subject in your enquiry.",
            "कक्षा शिक्षकसँग सम्पर्क गर्न कक्षा, सेक्सन र विषय खुलाउनुहोस्।",
          )}{" "}
          <a href="#Contact">{t("Contact")} →</a>
        </section>
      )}
    </>
  );
}
function Stories({ posts }) {
  const stories = posts.filter((p) => p.section === "News");
  if (!stories.length) return null;
  return (
    <section className="spotlight">
      <div className="section-top">
        <h2>{t("School news")}</h2>
        <a href="#News">{t("View all")}</a>
      </div>
      <div className="boards">
        {stories.map((p) => (
          <a
            data-sample={p.demo || undefined}
            className="teaser"
            key={p.id}
            href={"#News/" + p.id}
          >
            {p.files?.[0]?.kind === "image" && (
              <img
                loading="lazy"
                alt={p.files[0].alt}
                src={"/api/media/" + p.files[0].id + "?size=small"}
              />
            )}
            <div>
              <DatePair post={p} />

              <h3>{p.title}</h3>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
