import React, { useState, useEffect } from "react";
import { api } from "../../../services/api";
import { Save } from "./Shared";

export default function Teaching({ tab, data, set }) {
  const [group, pick] = useState(""),
    [kind, choose] = useState("Assignment"),
    [error, warn] = useState("");
  const refresh = () => api("academics/teaching").then(set);
  useEffect(() => {
    let live = true;
    const load = () =>
      api("academics/teaching")
        .then((result) => {
          if (live) set(result);
        })
        .catch((e) => warn(e.message));
    load();
    window.addEventListener("focus", load);
    return () => {
      live = false;
      window.removeEventListener("focus", load);
    };
  }, [set]);
  useEffect(() => {
    choose(
      {
        Attendance: "Attendance",
        Assignments: "Assignment",
        "Marks & Results": "Mark",
        "Study Materials": "Material",
        "Lesson Plans": "Lesson",
        Examinations: "Exam",
      }[tab] || "Assignment",
    );
  }, [tab]);
  if (!data) return <p>{error || "Loading classes…"}</p>;
  const course =
    data.courses.find((c) => c.id === Number(group)) || data.courses[0];
  const students = data.roster.filter((s) => s.class_id === course?.class_id);
  const name = (id) => students.find((s) => s.id === id)?.name;
  const individual = ["Attendance", "Mark"].includes(kind);
  return (
    <details className="academic" open={tab !== "Dashboard"}>
      <summary>Class register · Publish to students</summary>
      {course && (
        <p>
          {students.length} enrolled ·{" "}
          {students.map((s) => s.roll + " " + s.name).join(", ")}
        </p>
      )}
      {!course ? (
        <p>
          Ask the school office to assign a subject in the current year. The
          planner below is private.
        </p>
      ) : (
        <>
          <label>
            Assigned class
            <select value={course.id} onChange={(e) => pick(e.target.value)}>
              {data.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} · Class {c.grade} {c.section} · {c.subject}
                </option>
              ))}
            </select>
          </label>
          <p>
            {students.length} students · Published work appears on student and
            linked parent accounts. Planner notes stay private.
          </p>
          <Save
            key={course.id + kind}
            path="entry"
            label="Publish"
            after={refresh}
          >
            <input type="hidden" name="course_id" value={course.id} />
            <label>
              Entry
              <select
                name="kind"
                value={kind}
                onChange={(e) => choose(e.target.value)}
              >
                {[
                  "Assignment",
                  "Attendance",
                  "Mark",
                  "Lesson",
                  "Material",
                  "Exam",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {individual && (
              <label>
                Student
                <select name="enrollment_id" required>
                  <option value="">Select student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.roll} · {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {kind === "Assignment" ? "Due date" : "Date"}
              <input
                type="date"
                name="day"
                required
                defaultValue={new Intl.DateTimeFormat("sv-SE", {
                  timeZone: "Asia/Kathmandu",
                }).format(new Date())}
              />
            </label>
            {kind === "Attendance" ? (
              <label>
                Daily attendance
                <select name="title">
                  <option>Present</option>
                  <option>Absent</option>
                </select>
              </label>
            ) : (
              <label>
                Title
                <input name="title" maxLength={120} required />
              </label>
            )}
            {kind === "Mark" && (
              <label>
                Score (%)
                <input
                  required
                  name="score"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                />
              </label>
            )}
            <label>
              Instructions, notes or resource URL
              <textarea name="body" maxLength={5000} />
            </label>
          </Save>
          {data.entries
            .filter((x) => x.course_id === course.id)
            .map((x) => (
              <article key={x.id}>
                <small>
                  {x.day} · {x.kind} {name(x.enrollment_id)}
                </small>
                <h3>
                  {x.title} {x.score != null && x.score + "%"}
                </h3>
                <p>{x.body}</p>
                {data.answers
                  .filter((a) => a.entry_id === x.id)
                  .map((a) => (
                    <div key={a.enrollment_id}>
                      <strong>{name(a.enrollment_id)}</strong>
                      <p>{a.answer}</p>
                      <Save
                        path={"feedback/" + x.id + "/" + a.enrollment_id}
                        after={refresh}
                        label="Send feedback"
                      >
                        <label>
                          Feedback
                          <textarea
                            name="body"
                            defaultValue={a.feedback}
                            required
                            maxLength={5000}
                          />
                        </label>
                      </Save>
                    </div>
                  ))}
              </article>
            ))}
        </>
      )}
    </details>
  );
}
