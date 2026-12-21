import TeacherOffice from "../teacher/TeacherOffice";
import FamilyEditor from "../parent/FamilyEditor";
import StudentEditor from "../student/StudentEditor";
import React, { useState } from "react";
import { dateTime } from "../shared/time";

export function Accounts({ rows, user, busy, action }) {
  const [student, editStudent] = useState(null);
  const [selected, select] = useState({});
  const [parent, editParent] = useState(null);
  const [teacher, editTeacher] = useState(null);
  if (teacher)
    return <TeacherOffice teacher={teacher} close={() => editTeacher(null)} />;
  if (parent)
    return (
      <FamilyEditor
        parent={parent}
        rows={rows}
        close={() => editParent(null)}
      />
    );
  if (student)
    return <StudentEditor row={student} close={() => editStudent(null)} />;
  return (
    <div className="office-grid">
      <form
        key={selected.id || "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = Object.fromEntries(new FormData(form));
          data.active = !!data.active;
          if (!data.password) delete data.password;
          if (
            await action(
              "admin/users" + (selected.id ? "/" + selected.id : ""),
              selected.id ? "PUT" : "POST",
              data,
            )
          ) {
            form.reset();
            select({});
          }
        }}
      >
        <h2>{selected.id ? "Edit account" : "Add school account"}</h2>
        <label>
          Name
          <input
            required
            minLength={2}
            maxLength={100}
            name="name"
            defaultValue={selected.name}
          />
        </label>
        <label>
          Account email
          <input
            required
            type="email"
            name="email"
            maxLength={150}
            defaultValue={selected.email}
          />
        </label>
        <label>
          Role
          <select name="role" defaultValue={selected.role || "editor"}>
            <option value="editor">Editor</option>
            <option value="admin">Administrator</option>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="parent">Parent</option>
          </select>
        </label>
        <label>
          {selected.id ? "New password (leave blank to keep)" : "Password"}
          <input
            name="password"
            required={!selected.id}
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={72}
          />
        </label>
        <p>
          Use at least 10 characters. New and reset passwords must be changed on first sign-in.
        </p>
        <label>
          <input
            type="checkbox"
            name="active"
            defaultChecked={selected.active ?? true}
          />{" "}
          Active
        </label>
        <div className="staff-actions">
          <button disabled={busy}>Save account</button>
          {selected.id && (
            <button type="button" className="ghost" onClick={() => select({})}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <section>
        <h2>School accounts</h2>
        <p>
          Editors publish content and manage enquiries. Administrators also
          manage accounts, site settings and demo visibility.
        </p>
        {rows.map((row) => (
          <article key={row.id}>
            <small>
              {row.role} · {row.active ? "Active" : "Disabled"}
            </small>
            <h3>
              {row.name} {user.id === row.id ? "(you)" : ""}
            </h3>
            {row.email}
            <p>
              {row.last_login
                ? "Last login " + dateTime(row.last_login)
                : "No sign-in yet"}
            </p>
            <button
              onClick={() => {
                select(row);
                document.querySelector(".staff-portal form").scrollIntoView();
              }}
            >
              Edit account
            </button>
            {row.role === "teacher" && (
              <button onClick={() => editTeacher(row)}>
                Messages, leave and salary
              </button>
            )}
            {row.role === "parent" && (
              <button onClick={() => editParent(row)}>
                Linked children and messages
              </button>
            )}
            {row.role === "student" && (
              <button onClick={() => editStudent(row)}>
                Student record and messages
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

export function Settings({ data, open, action, busy }) {
  return (
    <div className="office-grid">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action(
            "admin/settings",
            "PUT",
            Object.fromEntries(new FormData(e.currentTarget)),
          );
        }}
      >
        <h2>Search and sharing</h2>
        <label>
          Site title
          <input
            name="site_title"
            defaultValue={data.site_title}
            required
            minLength={3}
            maxLength={110}
          />
        </label>
        <label>
          Page description
          <textarea
            name="description"
            defaultValue={data.description}
            required
            minLength={10}
            maxLength={260}
          />
        </label>
        <button disabled={busy}>Save settings</button>
      </form>
      <section>
        <h2>Office details</h2>
        <p>
          Changes use the content editor. Only published details appear on the
          public pages.
        </p>
        {["School phone", "School email", "Office hours", "Social link"].map(
          (section) => {
            const records = data.posts.filter((p) => p.section === section);
            return (
              <article key={section}>
                <h3>{section}</h3>
                {records.map((p) => (
                  <p key={p.id}>
                    <button
                      className="ghost"
                      onClick={() => open("Content", p)}
                    >
                      {p.title} · {p.status}
                    </button>
                  </p>
                ))}
                <button onClick={() => open("Content", { section })}>
                  Add {section.toLowerCase()}
                </button>
              </article>
            );
          },
        )}
      </section>
    </div>
  );
}
