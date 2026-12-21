import React, { useState, useEffect } from "react";
import { api } from "../../../services/api";

export function Thread({ path, messages, parent = false }) {
  const [list, setList] = useState(messages),
    [busy, setBusy] = useState(false),
    [error, warn] = useState("");
  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    warn("");
    try {
      const sent = await api(path, "POST", { body: form.elements.body.value });
      setList([sent, ...list]);
      form.reset();
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="student-thread">
      <form onSubmit={send}>
        <label>
          Message to{" "}
          {path.startsWith("admin")
            ? parent
              ? "parent"
              : "student"
            : "school office"}
          <textarea required name="body" maxLength={2000} />
        </label>
        <button disabled={busy}>Send message</button>
        <output>{error}</output>
      </form>
      {list.map((m) => (
        <article key={m.id}>
          <strong>
            {m.from_parent
              ? "Parent"
              : m.from_student
                ? "Student"
                : "School office"}
          </strong>{" "}
          · {new Date(m.created).toLocaleString()}
          <p>{m.body}</p>
        </article>
      ))}
    </div>
  );
}
const fields = {
  grade: "Class",
  section: "Section",
  roll: "Roll number",
  session: "Academic session",
  present: "Days present",
  days: "Class days",
  gpa: "GPA",
  charges: "Fees charged (NPR)",
  paid: "Amount paid (NPR)",
};
const groups = {
  monthly: ["Month", "Attendance (%)"],
  subjects: ["Subject", "Mark (%)"],
  routine: ["Day and time", "Class"],
  assignments: ["Assignment and due date", "Status"],
  exams: ["Examination", "Date and time"],
  library: ["Book", "Return date"],
};
export default function StudentEditor({ row, close }) {
  const path = "admin/students/" + row.id;
  const [data, set] = useState(null),
    [msg, notify] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    api(path)
      .then(set)
      .catch((e) => notify(e.message));
  }, [path]);
  const record = data && { monthly: [], ...data.record };
  function change(key, value) {
    set({ ...data, record: { ...record, [key]: value } });
    notify("");
  }
  async function save(e) {
    e.preventDefault();
    lock(true);
    notify("");
    try {
      const result = await api(path, "PUT", record);
      change("revision", result.revision);
      notify("Record saved.");
    } catch (err) {
      notify(err.message);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="student-edit">
      <button className="ghost" onClick={close}>
        Back to accounts
      </button>
      <h2>{row.name}</h2>
      <p>{row.email}</p>
      {data && (
        <>
          <Thread path={path + "/messages"} messages={data.messages} />
          <form onSubmit={save}>
            <fieldset disabled={busy}>
              <legend>Academic record</legend>
              <div className="record-fields">
                {Object.entries(fields).map(([key, label]) => {
                  const number = [
                    "present",
                    "days",
                    "gpa",
                    "charges",
                    "paid",
                  ].includes(key);
                  return (
                    <label key={key}>
                      {label}
                      <input
                        type={number ? "number" : "text"}
                        min={number ? 0 : undefined}
                        step={key === "gpa" ? 0.01 : undefined}
                        value={record[key] ?? ""}
                        onChange={(e) =>
                          change(
                            key,
                            number
                              ? e.target.value === ""
                                ? null
                                : Number(e.target.value)
                              : e.target.value,
                          )
                        }
                      />
                    </label>
                  );
                })}
              </div>
              {Object.entries(groups).map(([key, [label, value]]) => (
                <section key={key}>
                  <h3>
                    {key === "routine"
                      ? "Class routine"
                      : key === "monthly" ? "Monthly attendance" : key[0].toUpperCase() + key.slice(1)}
                  </h3>
                  {record[key].map((item, index) => {
                    function update(field, v) {
                      change(
                        key,
                        record[key].map((r, i) =>
                          i === index ? { ...r, [field]: v } : r,
                        ),
                      );
                    }
                    return (
                      <div key={index} className="record-fields">
                        <label>
                          {label}
                          <input
                            required
                            maxLength={160}
                            value={item.label}
                            onChange={(e) => update("label", e.target.value)}
                          />
                        </label>
                        <label>
                          {value}
                          {key === "assignments" ? (
                            <select
                              value={item.value}
                              onChange={(e) => update("value", e.target.value)}
                            >
                              {["Pending", "Submitted", "Reviewed"].map((v) => (
                                <option key={v}>{v}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={["subjects", "monthly"].includes(key) ? "number" : "text"}
                              required={key === "monthly"}
                              min="0"
                              max="100"
                              step="any"
                              value={item.value ?? ""}
                              onChange={(e) =>
                                update(
                                  "value",
                                  ["subjects", "monthly"].includes(key)
                                    ? e.target.value === ""
                                      ? null
                                      : Number(e.target.value)
                                    : e.target.value,
                                )
                              }
                            />
                          )}
                        </label>
                        <button
                          type="button"
                          className="ghost"
                          onClick={() =>
                            change(
                              key,
                              record[key].filter((_, i) => i !== index),
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    className="ghost"
                    onClick={() =>
                      change(key, [
                        ...record[key],
                        {
                          label: "",
                          value:
                            key === "assignments"
                              ? "Pending"
                              : ["subjects", "monthly"].includes(key)
                                ? null
                                : "",
                        },
                      ])
                    }
                  >
                    Add {label.toLowerCase()}
                  </button>
                </section>
              ))}
              <button>Save student record</button>
            </fieldset>
          </form>
        </>
      )}
      <output role="status">{msg}</output>
    </section>
  );
}
