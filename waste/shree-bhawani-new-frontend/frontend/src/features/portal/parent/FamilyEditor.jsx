import React, { useEffect, useState } from "react";
import { api } from "../../../services/api";
import { Thread } from "../student/StudentEditor";

export default function FamilyEditor({ parent, rows, close }) {
  const path = "admin/parents/" + parent.id;
  const [data, set] = useState(null),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    api(path)
      .then(set)
      .catch((e) => warn(e.message));
  }, [path]);
  async function change(id, linked) {
    lock(true);
    warn("");
    try {
      await api(path + "/children/" + id + "?linked=" + linked, "PUT");
      set({
        ...data,
        children: linked
          ? [...data.children, { id }]
          : data.children.filter((c) => c.id !== id),
      });
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="family-editor">
      <button className="ghost" onClick={close}>
        Back to accounts
      </button>
      <h2>{parent.name}</h2>
      <p>{parent.email}</p>
      <output role="status">{error}</output>
      {data && (
        <div className="office-grid">
          <section>
            <h3>Linked children</h3>
            {data.children.map(({ id }) => {
              const child = rows.find((r) => r.id === id);
              return (
                <article key={id}>
                  {child?.name} · {child?.email}
                  <button
                    disabled={busy}
                    className="ghost"
                    onClick={() => change(id, false)}
                  >
                    Unlink
                  </button>
                </article>
              );
            })}
            {!data.children.length && <p>No children linked.</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                change(Number(e.currentTarget.elements.child.value), true);
              }}
            >
              <label>
                Student account
                <select name="child" required defaultValue="">
                  <option value="">Choose a student</option>
                  {rows
                    .filter(
                      (r) =>
                        r.active &&
                        r.role === "student" &&
                        !data.children.some((c) => c.id === r.id),
                    )
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} · {r.email}
                      </option>
                    ))}
                </select>
              </label>
              <button disabled={busy}>Link student</button>
            </form>
          </section>
          <Thread path={path + "/messages"} messages={data.messages} parent />
        </div>
      )}
    </section>
  );
}
