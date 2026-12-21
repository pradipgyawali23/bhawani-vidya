import {receipt} from "./Finance";
import React, { useState } from "react";
import { Save, download } from "./Shared";

export default function History({ years, parent, name, refresh, tab }) {
  const [selected, pick] = useState("");
  if (!years?.length) return null;
  const year = years.find((y) => y.id === Number(selected)) || years[0];
  const heading = (y) =>
    y.session + " · Class " + y.grade + " " + y.section + " · Roll " + y.roll;
  function report() {
    const lines = [
      "Shree Bhawani Vidyapeeth Secondary School",
      "Progress report",
      name,
      heading(year),
      "",
      "Attendance " + year.present + "/" + year.days,
      ...year.subjects.map((s) => s.label + "   " + (s.value ?? "Pending")),
      "Estimated GPA " + (year.gpa ?? "—") + " / 4",
      "Equal subject weights, mean percentage divided by 25. Unofficial.",
      "",
      ...year.entries
        .filter((e) => e.kind === "Mark")
        .map((e) => [e.day, e.subject, e.title, e.score + "%"].join(" · ")),
    ];
    download("progress-report.txt", lines.join("\n"));
  }
  return (
    <details
      className="academic"
      open={[
        "Assignments",
        "Results",
        "Library",
        "Fees & Payments",
        "Attendance",
      ].includes(tab)}
    >
      <summary>Classwork, report card and academic history</summary>
      <label>
        Academic year
        <select value={year.id} onChange={(e) => pick(e.target.value)}>
          {years.map((y) => (
            <option key={y.id} value={y.id}>
              {heading(y)}
            </option>
          ))}
        </select>
      </label>
      <p>
        Attendance {year.present}/{year.days} · Estimated GPA {year.gpa ?? "—"}{" "}
        / 4 · Balance NPR {year.charges - year.paid}
      </p>
      <small>
        Provisional GPA uses the mean of available subject percentages divided
        by 25.
      </small>
      <button onClick={report}>Download report card</button>
      <button onClick={() => window.print()}>Print or save PDF</button>
      <section className="print-report">
        <h1>Shree Bhawani Vidyapeeth Secondary School</h1>
        <h2>Progress report · {name}</h2>
        <p>{heading(year)}</p>
        <p>
          Attendance {year.present} / {year.days}
        </p>
        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Mean score (%)</th>
            </tr>
          </thead>
          <tbody>
            {year.subjects.map((s) => (
              <tr key={s.label}>
                <td>{s.label}</td>
                <td>{s.value ?? "Pending"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3>Provisional GPA · {year.gpa ?? "Pending"} / 4</h3>
        <small>
          Mean of available subject percentages divided by 25. For progress
          review only.
        </small>
      </section>
      {year.ledger.map((l) => (
        <p key={l.id}>
          {l.created.slice(0, 10)} · {l.kind} · {l.reference}{" "}
          {l.amount ? "· NPR " + l.amount : ""}{l.kind==="Payment"&&<button onClick={()=>receipt(l,name)}>Download receipt</button>}
        </p>
      ))}
      {year.entries.map((x) => (
        <article key={x.id}>
          <small>
            {x.subject} · {x.kind} · {x.day}
          </small>
          <h3>
            {x.title} {x.score != null && x.score + "%"}
          </h3>
          {/^https:\/\/\S+$/.test(x.body) ? (
            <a href={x.body} target="_blank" rel="noreferrer">
              Open resource
            </a>
          ) : (
            <p>{x.body}</p>
          )}
          {x.answer && <p>Submission · {x.answer}</p>}
          {x.feedback && <p>Teacher feedback · {x.feedback}</p>}
          {year.current_year &&
            !parent &&
            x.kind === "Assignment" &&
            !x.feedback && (
              <Save
                path={"answer/" + x.id}
                label={x.answer ? "Update submission" : "Submit assignment"}
                after={refresh}
              >
                <label>
                  Your answer
                  <textarea
                    name="body"
                    required
                    defaultValue={x.answer || ""}
                    maxLength={5000}
                  />
                </label>
              </Save>
            )}
        </article>
      ))}
    </details>
  );
}
