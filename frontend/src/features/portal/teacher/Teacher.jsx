import FamilyDesk from "../academics/FamilyDesk";
import {Payslips} from "../academics/Finance";
import Teaching from "../academics/Teaching";
import ModuleMenu from "../layout/ModuleMenu";
import TeacherOffice, { officeTabs } from "./TeacherOffice";
import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  UserRound,
  Users,
  GraduationCap,
  CalendarCheck,
  BookOpen,
  Clock3,
  NotebookPen,
  ClipboardList,
  FileCheck,
  ChartColumn,
  FileUp,
  CalendarDays,
  Megaphone,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  MessageCircle,
  Wallet,
  CalendarOff,
  Plus,
  CheckCircle2,
} from "lucide-react";
import { api } from "../../../services/api";
import "./teacher.css";

const menu = {
  Dashboard: LayoutDashboard,
  "My Profile": UserRound,
  "My Classes": Users,
  Students: GraduationCap,
  Attendance: CalendarCheck,
  Subjects: BookOpen,
  "Class Routine": Clock3,
  "Lesson Plans": NotebookPen,
  Assignments: ClipboardList,
  Examinations: FileCheck,
  "Marks & Results": ChartColumn,
  "Study Materials": FileUp,
  Messages: MessageCircle,
  Calendar: CalendarDays,
  Notices: Megaphone,
  "Leave Requests": CalendarOff,
  Salary: Wallet,
  Settings,
};
const actions = [
  ["Attendance", "Take attendance"],
  ["Assignments", "Add assignment"],
  ["Marks & Results", "Enter marks"],
  ["Study Materials", "Upload notes"],
];
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kathmandu" });
const timeLabel = (t) =>
  (Number(t.slice(0, 2)) % 12 || 12) +
  t.slice(2) +
  (Number(t.slice(0, 2)) < 12 ? " AM" : " PM");
function example(day) {
  const classes = ["10 A", "9 B", "8 A", "7 A", "6 B"].map((n, i) => ({
    name: "Class " + n,
    subject: "Computer",
    size: 36,
    time: ["10:00", "10:45", "11:30", "13:00", "13:45"][i],
    days: [0, 1, 2, 3, 4, 5],
    baseline: [96, 92, 98, 94, 97][i],
  }));
  return {
    revision: 0,
    department: "Computer Science",
    session: "2083/84",
    classes,
    entries: [
      "Evaluate assignments",
      "Submit terminal exam marks",
      "Parent–teacher meeting",
    ].map((title, i) => ({
      title,
      kind: i ? "Tasks" : "Assignments",
      group: classes[i].name,
      day,
      value: i ? 0 : 24,
      done: false,
      notes: "",
    })),
  };
}
export default function Teacher({ user, signOut }) {
  const [data, set] = useState(null),
    [tab, choose] = useState("Dashboard"),
    [drawer, toggle] = useState(false),
    [msg, report] = useState(""),
    [busy, lock] = useState(false),
    [day, date] = useState(today);
  const [register, setRegister] = useState(null);
  const assigned = register?.courses.length > 0;
  const sample = user.email === "teacher@school.test";
  useEffect(() => {
    api("teacher/me")
      .then((r) => set(sample && !r.revision ? example(today()) : r))
      .catch((e) => report(e.message));
    const timer = setInterval(() => date(today()), 60000);
    return () => clearInterval(timer);
  }, [sample]);
  function open(name) {
    choose(name);
    toggle(false);
    report("");
    window.scrollTo(0, 0);
  }
  async function save(change, form) {
    lock(true);
    report("");
    try {
      const next = { ...data, ...change };
      const result = await api("teacher/me", "PUT", next);
      set({ ...next, ...result });
      form?.reset();
      report("Saved to your private planner.");
    } catch (e) {
      report(e.message);
    } finally {
      lock(false);
    }
  }
  if (!data)
    return (
      <section>
        <p role="status">{msg || "Loading teacher portal…"}</p>
        <button onClick={signOut}>Sign out</button>
      </section>
    );
  const { classes, entries } = data;
  const sorted = [...classes].sort((a, b) => a.time.localeCompare(b.time));
  const periods = sorted.filter((c) =>
    c.days.includes(new Date(day + "T12:00Z").getUTCDay()),
  );
  const tasks = entries.filter(
    (e) => !e.done && ["Assignments", "Tasks"].includes(e.kind),
  );
  const metrics = [
    ["Assigned classes", assigned ? new Set(register.courses.map(c=>c.class_id)).size : classes.length, "My Classes", "#2459bb"],
    [
      "Total students",
      assigned ? register.roster.length : classes.reduce((n, c) => n + c.size, 0),
      "Students",
      "#08765f",
    ],
    ["Today’s periods", periods.length, "Class Routine", "#aa5900"],
    [
      "Pending evaluations",
      assigned ? register.answers.filter(a=>!a.feedback).length : tasks.reduce((n, e) => n + (e.kind === "Assignments" ? e.value : 0), 0),
      "Assignments",
      "#7436af",
    ],
  ];
  const title =
    {
      Attendance: "Register note",
      "Marks & Results": "Student and assessment",
      Students: "Student name",
      Assignments: "Assignment title",
    }[tab] || "Title";
  const number = {
    Attendance: "Students present",
    Assignments: "Submissions to evaluate",
    "Marks & Results": "Mark (%)",
  }[tab];
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const f = new FormData(form);
    const v = Object.fromEntries(f);
    if (tab === "Settings") return save(v);
    if (tab === "My Classes") {
      if (
        classes.some(
          (c) => c.name.toLowerCase() === v.name.trim().toLowerCase(),
        )
      )
        return report("This class already exists.");
      return save(
        {
          classes: [
            ...classes,
            { ...v, size: Number(v.size), days: f.getAll("days").map(Number) },
          ],
        },
        form,
      );
    }
    const file = f.get("file");
    if (file?.size > 50000) return report("Choose a text file up to 50 KB.");
    const item = {
      kind: tab,
      day: v.day,
      group: v.group,
      title: v.title || "Attendance",
      value: Number(v.value || 0),
      notes: v.notes,
      done: false,
    };
    if (file?.size) item.notes = await file.text();
    const rest = entries.filter(
      (e) =>
        !(
          tab === "Attendance" &&
          e.kind === tab &&
          e.group === v.group &&
          e.day === v.day
        ),
    );
    return save({ entries: [item, ...rest] }, form);
  }
  function finish(item) {
    save({
      entries: entries.map((e) => (e === item ? { ...e, done: !e.done } : e)),
    });
  }
  function rows(list) {
    return list.length ? (
      list.map((e, i) => (
        <div className="pupil-row" key={i}>
          {tab === "Dashboard" &&
            (e.kind === "Assignments" ? (
              <ClipboardList size={18} />
            ) : (
              <CalendarDays size={18} />
            ))}
          <div>
            <strong>{e.title}</strong>
            <small>
              {e.group} · {e.day}{" "}
              {e.kind === "Assignments"
                ? " · " + e.value + " submissions"
                : e.kind === "Attendance"
                  ? " · " + e.value + " present"
                  : e.kind === "Marks & Results"
                    ? " · " + e.value + "%"
                    : ""}
            </small>
            {e.notes && <p>{e.notes}</p>}
          </div>
          {["Tasks", "Assignments"].includes(e.kind) && (
            <button disabled={busy} onClick={() => finish(e)}>
              <CheckCircle2 size={17} />
              {e.done ? "Reopen" : "Done"}
            </button>
          )}
        </div>
      ))
    ) : (
      <p>No items here yet.</p>
    );
  }
  function schedule(list) {
    return list.length ? (
      list.map((c) => (
        <div className="pupil-row" key={c.break ? "lunch" : c.name}>
          <time>{timeLabel(c.time)}</time>
          <div>
            <strong>{c.name}</strong>
            <small>
              {c.subject}
              {tab === "Class Routine" &&
                " · " + c.days.map((i) => days[i]).join(", ")}
            </small>
          </div>
        </div>
      ))
    ) : (
      <p>No classes scheduled.</p>
    );
  }
  function detail() {
    if (tab === "My Profile")
      return (
        <>
          <h3>{user.name}</h3>
          <p>{user.email}</p>
          <p>
            {data.department} · {data.session}
          </p>
          <button onClick={() => open("Settings")}>
            Edit teaching details
          </button>
        </>
      );
    if (tab === "Settings")
      return (
        <form onSubmit={submit}>
          <label>
            Department
            <input name="department" defaultValue={data.department} required />
          </label>
          <label>
            Academic session
            <input name="session" defaultValue={data.session} required />
          </label>
          <button disabled={busy}>Save settings</button>
        </form>
      );
    if (tab === "Class Routine") return schedule(sorted);
    if (tab === "Subjects")
      return classes.map((c) => (
        <div className="pupil-row" key={c.name}>
          {c.subject}
          <strong>{c.name}</strong>
        </div>
      ));
    if (tab === "My Classes")
      return (
        <>
          {classes.map((c) => (
            <div className="pupil-row" key={c.name}>
              {c.name} · {c.subject}
              <strong>{c.size} students</strong>
            </div>
          ))}
          <form onSubmit={submit}>
            <label>
              Class and section
              <input name="name" required />
            </label>
            <label>
              Subject
              <input name="subject" required />
            </label>
            <label>
              Students
              <input name="size" type="number" min="1" max="1000" required />
            </label>
            <label>
              Period start
              <input name="time" type="time" required />
            </label>
            <fieldset>
              <legend>Teaching days</legend>
              {days.map((d, i) => (
                <label key={d}>
                  <input
                    type="checkbox"
                    name="days"
                    value={i}
                    defaultChecked={i !== 6}
                  />
                  {d}
                </label>
              ))}
            </fieldset>
            <button disabled={busy}>
              <Plus size={16} />
              Add class
            </button>
          </form>
        </>
      );
    if (!classes.length)
      return (
        <button onClick={() => open("My Classes")}>Add your first class</button>
      );
    return (
      <>
        <form onSubmit={submit}>
          <label>
            Class
            <select name="group">
              {classes.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            {tab === "Assignments" ? "Due date" : "Date"}
            <input type="date" name="day" defaultValue={day} required />
          </label>
          {tab !== "Attendance" && (
            <label>
              {title}
              <input name="title" maxLength="160" required />
            </label>
          )}
          {number && (
            <label>
              {number}
              <input
                type="number"
                min="0"
                max={tab === "Marks & Results" ? 100 : 1000}
                name="value"
                required
              />
            </label>
          )}
          {tab === "Study Materials" && (
            <label>
              Text file (.txt, 50 KB maximum)
              <input type="file" name="file" accept=".txt" required />
            </label>
          )}
          <label>
            Notes
            <textarea name="notes" maxLength="50000" />
          </label>
          <button disabled={busy}>Save entry</button>
        </form>
        {rows(entries.filter((e) => e.kind === tab))}
      </>
    );
  }
  return (
    <div
      className="pupil teacher"
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      <div className="pupil-top">
        <button
          className="pupil-menu"
          aria-label="Toggle teacher menu"
          aria-expanded={drawer}
          onClick={() => toggle(!drawer)}
        >
          {drawer ? <X /> : <Menu />}
        </button>
        <a href="#Home">
          <img src="/school-emblem.svg" alt="" />
          <span>
            Shree Bhawani Vidyapeeth<small>Teacher Management Portal</small>
          </span>
        </a>
        <button aria-label="Pending tasks" onClick={() => open("Tasks")}>
          <Bell size={19} />
        </button>
        <button aria-label="My profile" onClick={() => open("My Profile")}>
          <UserRound size={19} />
        </button>
        <button className="portal-exit" aria-label="Sign out" onClick={signOut}>
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
      <div
        className={"pupil-nav" + (drawer ? " expanded" : "")}
        role="navigation"
        aria-label="Teacher menu"
      >
        <ModuleMenu>{Object.entries(menu).map(([name, Icon]) =>
          ["Calendar", "Notices"].includes(name) ? (
            <a key={name} href={"#" + name}>
              <Icon />
              {name}
            </a>
          ) : (
            <button
              key={name}
              aria-current={tab === name ? "page" : undefined}
              onClick={() => open(name)}
            >
              <Icon />
              {name}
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
        {tab !== "Dashboard" && (
          <button className="pupil-back" onClick={() => open("Dashboard")}>
            ← Dashboard
          </button>
        )}
        <h1>{tab === "Dashboard" ? "Welcome, " + user.name + "!" : tab}</h1>
        <div className="pupil-session">
          {[
            data.department && data.department + " Department",
            data.session && "Academic session " + data.session,
          ]
            .filter(Boolean)
            .map((text) => (
              <div key={text}>{text}</div>
            ))}
          {sample && <span>Test account · Sample data</span>}
        </div>
        {["Dashboard","Leave Requests","Messages"].includes(tab)&&<FamilyDesk teacher/>}
        {tab==="Salary"&&<Payslips/>}
        <Teaching tab={tab} data={register} set={setRegister}/>
        {msg && <output role="status">{msg}</output>}
        {tab === "Dashboard" ? (
          <>
            <div className="pupil-metrics">
              {metrics.map(([label, value, target, tone]) => {
                const Icon = menu[target];
                return (
                  <button
                    key={label}
                    style={{ "--tone": tone }}
                    onClick={() => open(target)}
                  >
                    <Icon />
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </button>
                );
              })}
            </div>
            <section className="pupil-box">
              <h3>Quick actions</h3>
              <div className="teacher-actions">
                {actions.map(([target, label]) => {
                  const Icon = menu[target];
                  return (
                    <button key={label} onClick={() => open(target)}>
                      <Icon size={21} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>
            <div className="pupil-bottom">
              <section className="pupil-box">
                <h3>Today’s teaching schedule</h3>
                {schedule(
                  sample && periods.length
                    ? [
                        ...periods,
                        { name: "Lunch break", time: "12:15", break: true },
                      ].sort((a, b) => a.time.localeCompare(b.time))
                    : periods,
                )}
              </section>
              <section className="pupil-box">
                <h3>Class attendance overview</h3>
                {!classes.length && <p>Add classes to track attendance.</p>}
                {classes.map((c) => {
                  const list = entries.filter(
                    (e) => e.kind === "Attendance" && e.group === c.name,
                  );
                  const pct = list.length
                    ? Math.round(
                        (list.reduce((sum, e) => sum + e.value, 0) * 100) /
                          (list.length * c.size),
                      )
                    : c.baseline;
                  return (
                    <div className="teacher-progress" key={c.name}>
                      {c.name}
                      <strong>{pct == null ? "No records" : pct + "%"}</strong>
                      <progress
                        value={pct ?? 0}
                        max="100"
                        aria-label={c.name}
                      />
                    </div>
                  );
                })}
              </section>
            </div>
            <section className="pupil-box">
              <h3>
                Pending tasks{" "}
                <button className="manage-tasks" onClick={() => open("Tasks")}>
                  Manage tasks
                </button>
              </h3>
              {rows(tasks)}
            </section>
          </>
        ) : (
          <section key={tab} className="pupil-box teacher-detail">
            {officeTabs.includes(tab) ? (
              <TeacherOffice section={tab} />
            ) : (
              <>
                <small>
                  Private teacher planner · Entries are not published to student
                  records.
                </small>
                {detail()}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
