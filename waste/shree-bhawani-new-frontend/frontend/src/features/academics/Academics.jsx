import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  BookOpen,
  GraduationCap,
  School,
  CalendarDays,
  ClipboardList,
  ChartColumn,
  Presentation,
  Backpack,
  Sprout,
} from "lucide-react";
import { NavDropdown } from "../../shared/components/NavDropdown";
import { local as l } from "../about/AboutSections";
import { Calendar } from "../school/School";
import { t } from "../../i18n/i18n";
import "./academics.css";

const menu = [
  ["#Programs", t("Academics"), School],
  ["#Programs/levels", l("School levels", "शैक्षिक तह"), BookOpen],
  ["#Programs/streams", l("+2 streams", "कक्षा ११–१२ का धार"), GraduationCap],
  ["#Programs/calendar", t("Academic calendar"), CalendarDays],
  ["#Routines", t("Exam routines"), ClipboardList],
  ["#Results", t("Results"), ChartColumn],
];
function reveal() {
  const id = location.hash.split("/")[1];
  if (!id) {
    window.scrollTo(0, 0);
    return;
  }
  const section = document.getElementById("academic-" + id);
  section?.scrollIntoView({ block: "start" });
  section?.focus({ preventScroll: true });
}
export function AcademicMenu({ active, close }) {
  return (
    <NavDropdown
      label={t("Academics")}
      id="academic-links"
      active={active}
      close={close}
    >
      {menu.map(([url, title, Icon]) => (
        <a
          key={url}
          href={url}
          aria-current={location.hash === url ? "location" : undefined}
          onClick={() => {
            if (location.hash === url) requestAnimationFrame(reveal);
          }}
        >
          <Icon size={18} />
          {title}
        </a>
      ))}
    </NavDropdown>
  );
}
const levels = [
  [
    Sprout,
    l("Early childhood", "प्रारम्भिक बाल विकास"),
    l("Before Grade 1", "कक्षा १ अघि"),
  ],
  [Backpack, t("Basic education"), t("Grades 1–8")],
  [BookOpen, t("Secondary education"), t("Grades 9–10")],
  [GraduationCap, t("Higher secondary"), t("Grades 11–12")],
];
const guidance = [
  l(
    "Starting school? Ask the office about entry age, daily routines and how to prepare for the first day.",
    "विद्यालय सुरु गर्दै हुनुहुन्छ? भर्ना उमेर, दैनिक तालिका र पहिलो दिनको तयारीबारे कार्यालयमा बुझ्नुहोस्।",
  ),
  l(
    "Grades 1–5 build reading, writing and number skills. In Grades 6–8, students use these skills across a wider range of subjects.",
    "कक्षा १–५ मा पढाइ, लेखाइ र गणितको आधार तयार हुन्छ। कक्षा ६–८ मा विद्यार्थीले यी सीप विभिन्न विषयमा प्रयोग गर्छन्।",
  ),
  l(
    "Grades 9 and 10 lead up to the Secondary Education Examination (SEE). Check the exam routine for published dates.",
    "कक्षा ९ र १० मा माध्यमिक शिक्षा परीक्षा (एसईई) को तयारी हुन्छ। प्रकाशित मितिका लागि परीक्षा तालिका हेर्नुहोस्।",
  ),
  l(
    "After the SEE, students can choose Education or Management for Grades 11 and 12. Compare both options below.",
    "एसईईपछि कक्षा ११ र १२ का लागि शिक्षा वा व्यवस्थापन रोज्न सकिन्छ। तल दुवै विकल्प तुलना गर्नुहोस्।",
  ),
];
function SchoolLevels() {
  const [selected, select] = useState(0);
  const links = [
    ["#Contact", t("Contact")],
    ["#Admissions", t("Admissions")],
    ["#Routines", t("Exam routines")],
    ["#Programs/streams", menu[2][1]],
  ];
  return (
    <section id="academic-levels" tabIndex={-1}>
      <h2>{menu[1][1]}</h2>
      <div className="level-guide">
        <figure>
          <img
            loading="lazy"
            src="/district-quiz.jpg"
            alt={l(
              "Students gathered in the school courtyard",
              "विद्यालय प्राङ्गणमा विद्यार्थीहरू",
            )}
          />
          <figcaption>
            {l(
              "District quiz competition",
              "जिल्लास्तरीय हाजिरीजवाफ प्रतियोगिता",
            )}
          </figcaption>
        </figure>
        <div className="study-levels">
          {levels.map(([Icon, title, grade], i) => (
            <div key={title}>
              <h3>
                <button
                  aria-expanded={selected === i}
                  aria-controls={"level-" + i}
                  onClick={() => select(selected === i ? -1 : i)}
                >
                  <Icon size={21} />
                  <span>{title}</span>
                  <small>{grade}</small>
                  <ChevronDown size={17} />
                </button>
              </h3>
              <div id={"level-" + i} hidden={selected !== i}>
                <p>{guidance[i]}</p>
                <a href={links[i][0]}>
                  {links[i][1]} <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const streams = [
  [
    "Education",
    Presentation,
    l(
      "How do children learn? Explore teaching methods, child development and the way teachers plan lessons.",
      "बालबालिका कसरी सिक्छन्? शिक्षण विधि, बाल विकास र पाठ योजनाबारे अध्ययन गर्नुहोस्।",
    ),
  ],
  [
    "Management",
    ChartColumn,
    l(
      "How does a business work? Explore how organisations manage money, keep accounts and make decisions.",
      "व्यवसाय कसरी चल्छ? संस्थाले गर्ने वित्तीय व्यवस्थापन, लेखा र निर्णय प्रक्रियाबारे अध्ययन गर्नुहोस्।",
    ),
  ],
];
export function Academics({ posts }) {
  useEffect(() => {
    const frame = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <SchoolLevels />
      <section id="academic-streams" tabIndex={-1}>
        <h2>{t("Choosing a +2 stream")}</h2>
        <div className="study-options">
          {streams.map(([key, Icon, copy]) => {
            const subjects = posts.find(
              (p) => p.section === key + " subjects" && !p.demo,
            )?.body;
            return (
              <div key={key}>
                <Icon
                  className="study-art"
                  aria-hidden="true"
                  strokeWidth={1.25}
                />
                <div className="study-meta">
                  <Icon size={22} /> {t("Grades 11–12")} · NEB
                </div>
                <h3>{t(key)}</h3>
                <p>{copy}</p>
                {subjects ? (
                  <p>
                    <strong>{t("Subjects")}</strong> · {subjects}
                  </p>
                ) : (
                  <a href="#Contact">
                    {l(
                      "Ask about available subjects",
                      "उपलब्ध विषयबारे सोध्नुहोस्",
                    )}{" "}
                    <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <nav
        className="academic-tools"
        aria-label={l("Student resources", "विद्यार्थी स्रोतहरू")}
      >
        {menu.slice(3).map(([url, title, Icon]) => (
          <a
            key={url}
            href={url}
            onClick={() => {
              if (location.hash === url) requestAnimationFrame(reveal);
            }}
          >
            <Icon size={20} />
            {title}
            <ArrowUpRight size={16} />
          </a>
        ))}
      </nav>
      <section id="academic-calendar" tabIndex={-1}>
        <Calendar posts={posts} />
      </section>
    </>
  );
}
