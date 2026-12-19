import React, { useEffect, useState } from "react";
import { api } from "../../../services/api";

export const officeTabs = ["Messages", "Leave Requests", "Salary"];
export default function TeacherOffice({ teacher, close, section }) {
  const [tab, select] = useState(section || officeTabs[0]);
  const [list, set] = useState(null),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const path = teacher ? "admin/teachers/" + teacher.id + "/" : "teacher/";
  const leave = tab === "Leave Requests",
    salary = tab === "Salary";
  useEffect(() => {
    let live = true;
    set(null);
    warn("");
    api(path + "office?kind=" + encodeURIComponent(tab))
      .then((rows) => {
        if (live) set(rows);
      })
      .catch((e) => {
        if (live) warn(e.message);
      });
    return () => {
      live = false;
    };
  }, [path, tab]);
  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    lock(true);
    warn("");
    try {
      const item = await api(
        path + (leave ? "leave" : salary ? "salary" : "messages"),
        "POST",
        data,
      );
      set((old) => [item, ...old]);
      form.reset();
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  async function review(item, status) {
    lock(true);
    warn("");
    try {
      const result = await api(path + "leave/" + item.id, "PUT", { status });
      set((old) =>
        old.map((r) => (r.id === item.id ? { ...r, ...result } : r)),
      );
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <div className="teacher-office">
      {teacher && (
        <>
          <button onClick={close}>← Accounts</button>
          <h2>{teacher.name}</h2>
          <div className="staff-actions">
            {officeTabs.map((t) => (
              <button
                key={t}
                disabled={busy || t === tab}
                onClick={() => select(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <h3>{tab}</h3>
        </>
      )}
      {error && <output role="alert">{error}</output>}
      {!list && !error && <p>Loading…</p>}
      {list && !(teacher ? leave : salary) && (
        <form onSubmit={send} key={tab}>
          {leave && (
            <>
              <label>
                First day
                <input type="date" required name="starts" />
              </label>
              <label>
                Last day
                <input type="date" required name="ends" />
              </label>
            </>
          )}
          {salary && (
            <>
              <label>
                Statement date
                <input name="starts" type="date" required />
              </label>
              <label>
                Net salary (NPR)
                <input
                  type="number"
                  min="0"
                  max="100000000"
                  required
                  name="amount"
                />
              </label>
            </>
          )}
          <label>
            {leave
              ? "Reason"
              : salary
                ? "Pay period and details"
                : teacher
                  ? "Message to teacher"
                  : "Message to school office"}
            <textarea name="body" maxLength="2000" required />
          </label>
          <button disabled={busy}>
            {leave
              ? "Submit leave request"
              : salary
                ? "Publish statement"
                : "Send message"}
          </button>
        </form>
      )}
      {list?.length === 0 && (
        <p>
          {salary
            ? "No salary statements published."
            : leave
              ? "No leave requests yet."
              : "No messages yet."}
        </p>
      )}
      {list?.map((r) => (
        <article key={r.id}>
          <strong>
            {leave
              ? r.starts + " – " + r.ends + " · " + r.status
              : salary
                ? r.starts + " · NPR " + r.amount.toLocaleString("en-IN")
                : r.from_office
                  ? "School office"
                  : teacher?.name || "You"}
          </strong>
          <small>{new Date(r.created).toLocaleString()}</small>
          <p>{r.body}</p>
          {teacher &&
            r.status === "Pending" &&
            ["Approved", "Declined"].map((s) => (
              <button key={s} disabled={busy} onClick={() => review(r, s)}>
                {s === "Approved" ? "Approve" : "Decline"}
              </button>
            ))}
        </article>
      ))}
    </div>
  );
}
