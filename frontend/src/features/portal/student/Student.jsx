import FamilyDesk from "../academics/FamilyDesk";
import AcademicHistory from "../academics/History";
import ModuleMenu from "../layout/ModuleMenu";
import { Thread } from "./StudentEditor";
import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  UserRound,
  CalendarCheck,
  BookOpen,
  Clock3,
  ClipboardList,
  GraduationCap,
  ChartColumn,
  Wallet,
  Library,
  Download,
  CalendarDays,
  Megaphone,
  MessageCircle,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { api } from "../../../services/api";
import "./student.css";
import { FamilySummary, ChildPicker, familyMenu } from "../parent/Parent";

const familyLabels = { "My Profile": "My Children", Assignments: "Homework", Results: "Academic Results", Calendar: "School Calendar", Downloads: "Documents" };
const navigation = [
  ["Dashboard", LayoutDashboard],
  ["My Profile", UserRound],
  ["Attendance", CalendarCheck],
  ["Subjects", BookOpen],
  ["Class Routine", Clock3],
  ["Assignments", ClipboardList],
  ["Examinations", GraduationCap],
  ["Results", ChartColumn],
  ["Fees & Payments", Wallet],
  ["Library", Library],
  ["Downloads", Download, "Downloads"],
  ["Calendar", CalendarDays, "Calendar"],
  ["Notices", Megaphone],
  ["Messages", MessageCircle],
  ["Settings", Settings],
];
function Rows({ rows }) {
  return rows.map(([label, value], index) => (
    <div className="pupil-row" key={index}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  ));
}
export default function Student({ user, signOut, msg }) {
  const parent = user.role === "parent";
  const [childId, selectChild] = useState(null);
  const [tab, choose] = useState("Dashboard"),
    [drawer, toggle] = useState(false);
  const [news, setNews] = useState(null);
  const [large, resize] = useState(
    () => localStorage.getItem("student-large") === "1",
  );
  const [data, setData] = useState(null),
    [error, warn] = useState("");
  useEffect(() => {
    let live=true;
    const refresh=()=>api(parent ? "parent/me" : "student/me")
      .then(result=>{if(live)setData(result)})
      .catch((e) => warn(e.message));
    refresh();
    const timer=setInterval(()=>{if(!document.hidden)refresh()},15000);
    window.addEventListener("focus",refresh);
    return ()=>{live=false;clearInterval(timer);window.removeEventListener("focus",refresh)};
  }, [parent]);
  useEffect(() => {
    api("notices?limit=4")
      .then((data) => setNews(data.items))
      .catch(() => setNews(false));
  }, []);
  function open(name) {
    choose(name);
    toggle(false);
    window.scrollTo(0, 0);
  }
  if (!data)
    return (
      <section>
        <p role="status">{error || "Loading student record…"}</p>
        <button onClick={signOut}>Sign out</button>
      </section>
    );
  const child = parent
    ? data.children.find((c) => c.id === childId) || data.children[0]
    : user;
  const r = parent ? child?.record : data.record;
  if (parent && !child)
    return (
      <section className="family-empty">
        <h2>Welcome, {user.name}</h2>
        <p>Ask the school office to link your child’s student account.</p>
        <Thread parent path="parent/messages" messages={data.messages} />
        <button onClick={signOut}>Sign out</button>
      </section>
    );
  const pairs = (items) => items.map((item) => [item.label, item.value]);
  const marks = pairs(r.subjects.filter((item) => item.value !== null));
  const routine = pairs(r.routine);
  const attendance = r.days
    ? Math.round((100 * r.present) / r.days) + "%"
    : "—";
  const balance =
    r.charges === null
      ? "—"
      : "Rs. " + (r.charges - (r.paid ?? 0)).toLocaleString("en-IN");
  const metrics = [
    ["Attendance", attendance, CalendarCheck, "#08765f", "Attendance"],
    [ (parent?child.history:data.history)?.some(y=>y.current_year)?"Estimated GPA":"Latest GPA", r.gpa ?? "—", GraduationCap, "#244dcc", "Results"],
    [parent ? "Outstanding fees" : "Pending fees", balance, Wallet, "#a65305", "Fees & Payments"],
    [
      parent ? "Homework" : "Assignments",
      r.assignments.filter((a) => a.value === "Pending").length + " pending",
      ClipboardList,
      "#6634bd",
      "Assignments",
    ],
  ];
  const home = tab === "Dashboard";
  const empty = (
    <p>Contact the school office for your {tab.toLowerCase()} information.</p>
  );
  const chart = (
    <section className="pupil-box">
      <h3>Academic performance</h3>
      {marks.length ? (
        <div className="pupil-chart">
          {marks.map(([name, score]) => (
            <div key={name}>
              <strong>{score}%</strong>
              <i style={{ height: score + "%" }} />
              <span>{name}</span>
            </div>
          ))}
        </div>
      ) : (
        <p>Your marks will appear here when available.</p>
      )}
    </section>
  );
  const timetable = (
    <section className="pupil-box">
      <h3>Class routine</h3>
      {routine.length ? (
        <Rows rows={routine} />
      ) : (
        <a href="#Routines">View school routines</a>
      )}
    </section>
  );
  const notices = (
    <section className="pupil-box">
      <h3>Recent announcements</h3>
      {news === null ? (
        "Loading…"
      ) : news === false ? (
        <a href="#Notices">Open notice board</a>
      ) : news.length ? (
        news.map((n) => (
          <a className="pupil-row" key={n.id} href={"#Notices/" + n.id}>
            <Megaphone size={18} />
            {n.title}
            <ChevronRight size={16} />
          </a>
        ))
      ) : (
        <p>No new school notices.</p>
      )}
    </section>
  );
  function detail() {
    switch (tab) {
      case "My Profile":
        return (
          <Rows
            rows={[
              ["Name", user.name],
              ["Email", user.email],
              ...(parent ? [["Child", child.name]] : []),
              ["Class", r.grade],
              ["Section", r.section],
              ["Roll number", r.roll],
              ["Academic session", r.session],
            ]}
          />
        );
      case "Attendance":
        if (parent && r.monthly?.length) return <Rows rows={[["Overall", attendance], ...r.monthly.map(m => [m.label, m.value + "%"])]} />;
        return r.days ? (
          <Rows
            rows={[
              ["Present", r.present],
              ["Absent", r.days - r.present],
              ["Class days", r.days],
              ["Attendance", attendance],
            ]}
          />
        ) : (
          empty
        );
      case "Subjects":
        return r.subjects.length ? (
          <Rows
            rows={r.subjects.map((t) => [
              t.label,
              t.value === null ? "Awaiting marks" : t.value + "%",
            ])}
          />
        ) : (
          empty
        );
      case "Assignments":
        return r.assignments.length ? (
          <Rows rows={pairs(r.assignments)} />
        ) : (
          <p>No assignments yet.</p>
        );
      case "Fees & Payments":
        return r.charges !== null ? (
          <Rows
            rows={[
              ["Charges (NPR)", r.charges],
              ["Paid (NPR)", r.paid ?? 0],
              ["Balance due", balance],
            ]}
          />
        ) : (
          empty
        );
      case "Library":
        return (
          <>
            <Rows rows={pairs(r.library)} />
            <a href="#Downloads">Learning materials</a>
          </>
        );
      case "Examinations":
        return (
          <>
            <Rows rows={pairs(r.exams)} />
            <a href="#Routines">School exam routines</a>
          </>
        );
      case "Messages":
        return (
          <Thread
            parent={parent}
            path={parent ? "parent/messages" : "student/messages"}
            messages={data.messages}
          />
        );
      case "Settings":
        return (
          <label>
            <input
              type="checkbox"
              checked={large}
              onChange={(e) => {
                resize(e.target.checked);
                localStorage.setItem(
                  "student-large",
                  e.target.checked ? "1" : "0",
                );
              }}
            />{" "}
            Larger dashboard text
          </label>
        );
      default:
        return null;
    }
  }
  return (
    <div
      className={"pupil" + (parent ? " family" : "") + (large ? " pupil-large" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      <div className="pupil-top">
        <button
          className="pupil-menu"
          aria-label={parent ? "Toggle parent menu" : "Toggle student menu"}
          aria-expanded={drawer}
          onClick={() => toggle(!drawer)}
        >
          {drawer ? <X /> : <Menu />}
        </button>
        <a href="#Home">
          <img src="/school-emblem.svg" alt="" />
          <span>
            Shree Bhawani Vidyapeeth
            <small>
              {parent ? "Parent Management Portal" : "Student Management Portal"}
            </small>
          </span>
        </a>
        <button aria-label="Announcements" onClick={() => open("Notices")}>
          <Bell size={20} />
        </button>
        <button aria-label="My profile" onClick={() => open("My Profile")}>
          <UserRound size={20} />
        </button>
        <button className="portal-exit" aria-label="Sign out" onClick={signOut}><LogOut size={18} /><span>Sign out</span></button>
      </div>
      <div
        className={"pupil-nav" + (drawer ? " expanded" : "")}
        role="navigation"
        aria-label={parent ? "Parent menu" : "Student menu"}
      >
        <ModuleMenu>{(parent ? familyMenu : navigation).map(([name, Icon, path]) =>
          path ? (
            <a href={"#" + path} key={name}>
              <Icon />
              {parent ? familyLabels[name] || name : name}
            </a>
          ) : (
            <button
              key={name}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => open(name)}
            >
              <Icon />
              {parent ? familyLabels[name] || name : name}
            </button>
          ),
        )}
        </ModuleMenu>
<button onClick={signOut}>
          <LogOut />
          Sign out
        </button>
      </div>
      <div className="pupil-content">
        {!home && (
          <button className="pupil-back" onClick={() => open("Dashboard")}>
            ← Dashboard
          </button>
        )}
        <h1>{home ? "Welcome, " + user.name + "!" : (parent && familyLabels[tab]) || tab}</h1>
        {parent ? <ChildPicker child={child} childrenList={data.children} select={selectChild} test={user.email.endsWith("@school.test")} /> :
        <div className="pupil-session">
          {[
            r.grade && "Class " + r.grade,
            r.section && "Section " + r.section,
            r.roll && "Roll No. " + r.roll,
            r.session && "Academic session " + r.session,
          ]
            .filter(Boolean)
            .join(" · ")}{" "}
          {user.email.endsWith("@school.test") && <span>Test account</span>}
        </div>}
        {parent&&<FamilyDesk key={"family"+child.id} student={child.id} history={child.history}/>}
        <AcademicHistory key={child.id} years={parent?child.history:data.history} parent={parent} name={child.name} refresh={()=>api(parent?"parent/me":"student/me").then(setData)} tab={tab}/>
        {msg && <output>{msg}</output>}
        {home ? (
          <>
            <div className="pupil-metrics">
              {metrics.map(([name, value, Icon, tone, target]) => (
                <button
                  key={name}
                  style={{ "--tone": tone }}
                  onClick={() => open(target)}
                >
                  <Icon />
                  <span>{name}</span>
                  <strong>{value}</strong>
                </button>
              ))}
            </div>
            {parent ? <FamilySummary record={r} open={open} marks={marks} notices={notices} /> : <>
            {chart}
            <div className="pupil-bottom">
              {timetable}
              {notices}
            </div></>}
          </>
        ) : tab === "Results" ? (
          chart
        ) : tab === "Class Routine" ? (
          timetable
        ) : tab === "Notices" ? (
          notices
        ) : (
          <section className="pupil-box">{detail()}</section>
        )}
      </div>
    </div>
  );
}

