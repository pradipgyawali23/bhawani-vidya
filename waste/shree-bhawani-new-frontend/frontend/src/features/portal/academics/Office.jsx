import Finance from "./Finance";
import React, { useState } from "react";
import { Save, csv } from "./Shared";

export default function Office({ data, refresh }) {
  const { years, classes, teachers, courses, roster, ledger, results } = data;
  const [group, select] = useState(""),
    [type, kind] = useState("Charge");
  const current = classes.find((g) => g.id === Number(group));
  const students = roster.filter((r) => r.class_id === current?.id);
  const title = (g) =>
    years.find((y) => y.id === g.year_id)?.label +
    " · Class " +
    g.grade +
    " " +
    g.section;
  const option = (g) => (
    <option key={g.id} value={g.id}>
      {title(g)}
    </option>
  );
  const financial = ["Charge", "Payment"].includes(type);
  const report = students.map((r) => {
    const result = results.find((t) => t.enrollment_id === r.id);
    const sum = (k) =>
      ledger
        .filter((l) => l.enrollment_id === r.id && l.kind === k)
        .reduce((a, l) => a + l.amount, 0);
    return [
      r.roll,
      r.name,
      result?.present ?? 0,
      result?.days ?? 0,
      result?.average ?? "—",
      sum("Charge"),
      sum("Payment"),
      sum("Charge") - sum("Payment"),
    ];
  });
  const headings = [
    "Roll",
    "Student",
    "Present",
    "Days",
    "Mean %",
    "Charges",
    "Paid",
    "Due",
  ];
  return (
    <section className="academic">
      <h2>Academic register</h2>
      <p>
        Current year ·{" "}
        {years.find((y) => y.current_year)?.label || "Choose a year to start"}
      </p>
      <details open={!classes.length}>
        <summary>Academic years and classes</summary>
        <p>
          Activating a year changes the register for all portals. Previous
          records stay in academic history.
        </p>
        <Save path="year" label="Activate year" after={refresh}>
          <label>
            New or existing year
            <input
              required
              name="label"
              list="years"
              placeholder="2083/84"
              maxLength={24}
            />
          </label>
          <datalist id="years">
            {years.map((y) => (
              <option key={y.id}>{y.label}</option>
            ))}
          </datalist>
        </Save>
        {years.length > 0 && (
          <Save path="class" label="Add class" after={refresh}>
            <label>
              Year
              <select name="year_id">
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Grade
              <input required name="grade" maxLength={18} />
            </label>
            <label>
              Section
              <input required name="section" maxLength={18} />
            </label>
          </Save>
        )}
      </details>
      <label>
        Manage class
        <select value={group} onChange={(e) => select(e.target.value)}>
          <option value="">Select a class</option>
          {classes.map(option)}
        </select>
      </label>
      {current && (
        <div key={group}><Finance key={group} {...{data,group,students,refresh}}/>
          <details>
            <summary>Subjects and teachers</summary>
            {courses
              .filter((c) => c.class_id === current.id)
              .map((c) => (
                <p key={c.id}>
                  {c.subject} · {c.name}
                </p>
              ))}
            <Save path="course" label="Assign teacher" after={refresh}>
              <input type="hidden" name="class_id" value={group} />
              <label>
                Subject
                <input name="subject" required maxLength={80} />
              </label>
              <label>
                Teacher
                <select required name="teacher_id">
                  <option value="">Select teacher</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} · {t.email}
                    </option>
                  ))}
                </select>
              </label>
            </Save>
            <small>Use the same subject name to replace its teacher.</small>
          </details>
          <details open={!students.length}>
            <summary>Enrollment and import</summary>
            <p>
              Create student accounts under Users first. The register supplies
              marks, attendance and balances for enrolled students.
            </p>
            <Save path="enroll" after={refresh} label="Enroll student">
              <input type="hidden" name="class_id" value={group} />
              <label>
                Student email
                <input required type="email" name="email" />
              </label>
              <label>
                Roll number
                <input required name="roll" maxLength={18} />
              </label>
            </Save>
            <Save
              path={"import/" + group}
              upload
              after={refresh}
              label="Import roster"
            >
              <label>
                CSV or Excel · email,roll · up to 500 students
                <input required type="file" name="file" accept=".csv,.xlsx" />
              </label>
            </Save>
          </details>
          {students.length > 0 && (
            <>
              <details open>
                <summary>Class report · {students.length} students</summary>
                <div className="register-table">
                  <table>
                    <thead>
                      <tr>
                        {headings.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.map((row) => (
                        <tr key={row[0]}>
                          {row.map((v, i) => (
                            <td key={i}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={() => csv("class-report.csv", [headings, ...report])}
                >
                  Download report
                </button>
              </details>
              <details>
                <summary>Fees and library</summary>
                <Save
                  path="ledger"
                  after={refresh}
                  label="Record transaction"
                  key={type}
                >
                  <label>
                    Student
                    <select required name="enrollment_id">
                      <option value="">Select student</option>
                      {students.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.roll} · {r.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Transaction
                    <select
                      name="kind"
                      value={type}
                      onChange={(e) => kind(e.target.value)}
                    >
                      {["Charge", "Payment", "Issue", "Return"].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {financial ? "Invoice or receipt number" : "Book copy ID"}
                    <input required name="reference" />
                  </label>
                  {financial && (
                    <label>
                      Amount (NPR)
                      <input required name="amount" type="number" min="1" />
                    </label>
                  )}
                </Save>
                {ledger
                  .filter((l) => students.some((s) => s.id === l.enrollment_id))
                  .map((l) => (
                    <p key={l.id}>
                      {l.created.slice(0, 10)} ·{" "}
                      {students.find((s) => s.id === l.enrollment_id).name} ·{" "}
                      {l.kind} · {l.reference} {l.amount || ""}
                    </p>
                  ))}
              </details>
              <details>
                <summary>Promote students</summary>
                <Save
                  path="promote"
                  label="Promote selected"
                  after={refresh}
                  prepare={(v, form) => ({
                    ...v,
                    students: form.getAll("students"),
                  })}
                >
                  <input type="hidden" name="source" value={group} />
                  <label>
                    Destination
                    <select required name="destination">
                      <option value="">Choose next year’s class</option>
                      {classes
                        .filter((g) => g.year_id !== current.year_id)
                        .map(option)}
                    </select>
                  </label>
                  {students.map((r) => (
                    <label key={r.id}>
                      <input type="checkbox" value={r.id} name="students" />{" "}
                      {r.roll} · {r.name}
                    </label>
                  ))}
                </Save>
              </details>
            </>
          )}
        </div>
      )}
    </section>
  );
}
