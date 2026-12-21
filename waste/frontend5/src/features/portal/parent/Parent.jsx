import React from "react";
import {
  LayoutDashboard, Users, CalendarCheck, ChartColumn, ClipboardList, Clock3,
  GraduationCap, Wallet, CalendarDays, Megaphone, MessageCircle, Download,
  Settings, UserRound, ArrowUpRight, BookOpen,
} from "lucide-react";
import "./parent.css";

export const familyMenu = [
  ["Dashboard", LayoutDashboard], ["My Profile", Users],
  ["Attendance", CalendarCheck], ["Results", ChartColumn],
  ["Assignments", ClipboardList], ["Class Routine", Clock3],
  ["Examinations", GraduationCap], ["Fees & Payments", Wallet],
  ["Calendar", CalendarDays, "Calendar"], ["Notices", Megaphone],
  ["Messages", MessageCircle], ["Downloads", Download, "Downloads"],
  ["Settings", Settings],
];

export function ChildPicker({ child, childrenList, select, test }) {
  const r = child.record;
  return <>
    <div className="pupil-session">
      {r.session && "Academic session " + r.session}
      {test && <span>Test account</span>}
    </div>
    <section className="child-picker">
      <label>Select your child
        <select value={child.id} onChange={e => select(Number(e.target.value))}>
          {childrenList.map(c => <option key={c.id} value={c.id}>
            {[c.name, c.record.grade && "Class " + c.record.grade, c.record.roll && "Roll " + c.record.roll].filter(Boolean).join(" · ")}
          </option>)}
        </select>
      </label>
      <div aria-live="polite">
        <UserRound size={44} />
        <div><strong>{child.name}</strong>
          <small>{[r.grade && "Class " + r.grade, r.section && "Section " + r.section, r.roll && "Roll " + r.roll].filter(Boolean).join(" · ")}</small>
        </div>
      </div>
    </section>
  </>;
}

export function FamilySummary({ record: r, open, marks, notices }) {
  const monthly = r.monthly || [];
  const series = monthly.length ? monthly : r.days ? [
    {label:"Present", value:Math.round(100*r.present/r.days)},
    {label:"Absent", value:100-Math.round(100*r.present/r.days)},
  ] : [];
  const pending = r.assignments.filter(a => a.value === "Pending");
  return <div className="family-grid">
    <section className="pupil-box">
      <h3>{monthly.length ? "Monthly attendance" : "Attendance overview"}</h3>
      {series.length ? <div className="attendance-scroll">
        <div className="pupil-chart" style={{minWidth:series.length*56}}>
          {series.map(({label,value}) => <div key={label}>
            <strong>{value}%</strong><i style={{height:value+"%"}}/><span title={label}>{label}</span>
          </div>)}
        </div>
      </div> : <p>Attendance has not been recorded yet.</p>}
      {!!r.days && <small>{r.present} days present · {r.days-r.present} absent · {r.days} class days</small>}
    </section>
    <section className="pupil-box family-results">
      <h3>Recent academic results</h3>
      {marks.length ? marks.map(([name,score],i) => <div key={i} className="pupil-row">
        <span>{name}</span><strong>{score}%</strong>
      </div>) : <p>No marks published yet.</p>}
    </section>
    <section className="pupil-box family-updates">
      <h3>Important updates</h3>
      {r.charges > (r.paid || 0) && <button onClick={() => open("Fees & Payments")}><Wallet/>View outstanding fees<ArrowUpRight/></button>}
      {pending.map((a,i) => <button key={i} onClick={() => open("Assignments")}><BookOpen/>Homework pending · {a.label}<ArrowUpRight/></button>)}
      {!pending.length && !(r.charges > (r.paid || 0)) && <p>No outstanding fees or homework reported.</p>}
    </section>
    {notices}
  </div>;
}
