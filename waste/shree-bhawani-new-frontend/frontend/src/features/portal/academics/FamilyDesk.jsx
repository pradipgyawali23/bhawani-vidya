import React, { useState, useEffect } from "react";
import { api } from "../../../services/api";
import { Save } from "./Shared";
export default function FamilyDesk({ student, history = [], teacher = false }) {
  const [data, set] = useState(null),
    [choice, pick] = useState(0),
    [kind, change] = useState("Message"),
    [error, warn] = useState("");
  const refresh = () => api("academics/family").then(set);
  useEffect(() => {
    let live = true;
    const load = () =>
      api("academics/family")
        .then((r) => {
          if (live) set(r);
        })
        .catch((e) => {
          if (live) warn(e.message);
        });
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  if (!data) return <p>{error || "Loading family communication…"}</p>;
  const contacts = data.contacts.filter(
      (c) => teacher || c.student_id === student,
    ),
    contact = contacts[choice] || contacts[0];
  const notes = data.notes.filter((n) =>
    contacts.some(
      (c) =>
        c.enrollment === n.enrollment &&
        c.teacher === n.teacher &&
        c.parent === n.parent,
    ),
  );
  const academicUpdates=history.find(y=>y.current_year)?.entries.filter(x=>["Assignment","Mark","Exam"].includes(x.kind))||[];
  const absences =
    history
      .find((y) => y.current_year)
      ?.entries.filter(
        (e) => e.kind === "Attendance" && e.title === "Absent",
      ) || [];
  return (
    <details className="academic">
      <summary>
        Family messages, leave and alerts · {notes.length + absences.length + academicUpdates.length}
      </summary>
      {academicUpdates.map(e=><p key={e.id}>{e.kind} · {e.subject} · {e.title} · {e.day}</p>)}
      {absences.map((e) => (
        <p key={e.id}>
          Attendance alert · Absent on {e.day} · {e.subject}
        </p>
      ))}
      {contact ? (
        <>
          <label>
            Conversation
            <select
              value={contacts.indexOf(contact)}
              onChange={(e) => pick(Number(e.target.value))}
            >
              {contacts.map((c, i) => (
                <option key={i} value={i}>
                  {c.student_name} · {teacher ? c.parent_name : c.teacher_name}
                </option>
              ))}
            </select>
          </label>
          <Save
            path="family"
            after={refresh}
            label="Send"
            prepare={(v) => ({
              ...v,
              teacher: contact.teacher,
              parent: contact.parent,
              enrollment: contact.enrollment,
            })}
          >
            <label>
              Type
              <select
                name="kind"
                value={kind}
                onChange={(e) => change(e.target.value)}
              >
                <option>Message</option>
                {!teacher && <option>Leave</option>}
              </select>
            </label>
            {kind === "Leave" && (
              <>
                <label>
                  First day
                  <input type="date" required name="start" />
                </label>
                <label>
                  Last day
                  <input type="date" required name="end" />
                </label>
              </>
            )}
            <label>
              Message
              <textarea required name="body" maxLength={2000} />
            </label>
          </Save>
          {notes
            .filter(
              (n) =>
                n.teacher === contact.teacher &&
                n.parent === contact.parent &&
                n.enrollment === contact.enrollment,
            )
            .map((n) => (
              <article key={n.id}>
                <strong>
                  {n.author === contact.parent
                    ? contact.parent_name
                    : contact.teacher_name}{" "}
                  · {n.kind}
                </strong>
                <p>{n.body}</p>
                {n.kind === "Leave" && (
                  <p>
                    {n.start_day} – {n.end_day} · {n.decision || "Pending"}
                  </p>
                )}
                {teacher &&
                  n.kind === "Leave" &&
                  !n.decision &&
                  ["Approved", "Declined"].map((d) => (
                    <Save
                      key={d}
                      path={"leave/" + n.id + "/" + d}
                      after={refresh}
                      label={d === "Approved" ? "Approve" : "Decline"}
                    />
                  ))}
              </article>
            ))}
        </>
      ) : (
        <p>No assigned teacher and linked family for the current year.</p>
      )}
    </details>
  );
}
