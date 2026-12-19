import React, { useState } from "react";
import { dateTime } from "../shared/time";

export default function Inbox({ rows, action, busy, start, alumni = false }) {
  const [filter, choose] = useState(start?.search || "all"),
    [find, search] = useState(""),
    [id, select] = useState(start?.id);
  const matches = rows.filter(
    (row) =>
      (filter === "all" || filter === row.status || filter === row.category) &&
      [row.name, row.batch, row.subject, row.contact, row.email, row.message]
        .join(" ")
        .toLowerCase()
        .includes(find.toLowerCase()),
  );
  const m = matches.find((row) => row.id === id) || matches[0];
  return (
    <section>
      <h2>
        {alumni ? "Registrations" : "Inbox"} ({rows.length})
      </h2>
      <div className="inbox-search">
        <input
          type="search"
          aria-label="Find enquiries"
          placeholder={
            alumni
              ? "Search by name, batch or interest"
              : "Search name, contact or message"
          }
          value={find}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter inbox"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          {[
            "all",
            "new",
            "seen",
            "replied",
            ...(alumni ? [] : ["Admissions", "Contact", "Career", "Alumni"]),
          ].map((k) => (
            <option key={k} value={k}>
              {k === "all" ? "All enquiries" : k[0].toUpperCase() + k.slice(1)}
            </option>
          ))}
        </select>
      </div>
      {!m ? (
        <p>
          {alumni
            ? "No matching alumni registrations."
            : "No matching enquiries."}
        </p>
      ) : (
        <div className="inbox-grid">
          <div className="inbox-list">
            {matches.map((row) => (
              <button
                key={row.id}
                disabled={busy}
                onClick={() => select(row.id)}
                className="recent-row"
                aria-pressed={row.id === m.id}
              >
                <span>
                  <strong>{row.name}</strong>
                  <br />
                  {row.category} · {row.status}
                  <br />
                  <small>{dateTime(row.created)}</small>
                </span>
              </button>
            ))}
          </div>
          <div key={m.id} className="desk-panel">
            <small>
              {m.category} · #{m.id} · {dateTime(m.created)}
            </small>
            <h3>{m.name}</h3>
            {m.batch && <p>Last school year · {m.batch}</p>}
            {m.grade && (
              <p>
                Grade {m.grade} · Parent or guardian · {m.parent_name}
              </p>
            )}
            <p>
              {m.contact}
              {m.email && " · " + m.email}
            </p>
            {m.subject && <strong>{m.subject}</strong>}
            <p>{m.message}</p>
            {m.extension && (
              <a href={"/api/submissions/" + m.id + "/file"} download>
                Download document ({m.extension.toUpperCase()})
              </a>
            )}
            <form
              key={m.status + m.note}
              onSubmit={(e) => {
                e.preventDefault();
                action(
                  "submissions/" + m.id,
                  "PATCH",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              <label>
                Status
                <select name="status" defaultValue={m.status}>
                  <option value="new">New</option>
                  <option value="seen">Seen</option>
                  <option value="replied">Replied</option>
                </select>
              </label>
              <label>
                Private staff note
                <textarea name="note" defaultValue={m.note} maxLength={2000} />
              </label>
              <div className="staff-actions">
                <button disabled={busy}>Save review</button>
                <button
                  type="button"
                  className="ghost"
                  disabled={busy}
                  onClick={() =>
                    confirm("Move this enquiry to the bin for 30 days?") &&
                    action("submissions/" + m.id, "DELETE")
                  }
                >
                  Move to bin
                </button>
              </div>
            </form>
            {m.email || m.contact.includes("@") ? (
              <form
                key={m.replied_at || "reply"}
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  if (
                    confirm(
                      "Send this reply to " + (m.email || m.contact) + "?",
                    )
                  )
                    action("submissions/" + m.id + "/reply", "POST", {
                      body: form.body.value,
                    });
                }}
              >
                <label>
                  Reply to {m.email || m.contact}
                  <textarea
                    name="body"
                    required
                    minLength={2}
                    maxLength={5000}
                  />
                </label>
                <button disabled={busy}>Send reply</button>
              </form>
            ) : (
              <p>
                Call <a href={"tel:" + m.contact}>{m.contact}</a> and record the
                response in the staff note.
              </p>
            )}
            {m.history.map((h) => (
              <div key={h.id} className="audit-line">
                <strong>
                  {h.kind === "alert" ? "School alert" : "Reply"} · {h.state}
                </strong>{" "}
                · {dateTime(h.created)}
                {h.body && <p>{h.body}</p>}
                {(h.state === "failed" ||
                  (h.state === "queued" &&
                    Date.now() - Date.parse(h.created) > 300000)) && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      confirm("Retry this email?") &&
                      action("admin/outgoing/" + h.id + "/retry", "POST")
                    }
                  >
                    Retry email
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
