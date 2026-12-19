import React, { useState } from "react";
import { sections, dates, publishing } from "../../../services/api";
import { Attachments, PublicationFields, attachable } from "../../../shared/components/Attachments";
export default function Editor({ posts, action, saving, set, start }) {
  const [files, change] = useState(start?.files || []),
    [uploading, setBusy] = useState(false),
    [section, choose] = useState(start?.section || "Notices"),
    [edit, select] = useState(start?.id ? start : {}),
    [search, find] = useState(start?.search || ""),
    [draft, preview] = useState(null),
    [revision, bump] = useState(0);
  const enabled = attachable.includes(section);
  const message = [
    "Principal message",
    "Mission",
    "Vision",
    "Welcome",
  ].includes(section);
  async function submit(path, method, data) {
    if (await action(path, method, data)) {
      choose("Notices");
      select({});
      change([]);
      preview(null);
      bump((v) => v + 1);
    }
  }
  return (
    <div id="editor" className="office-grid">
      <div>
        <form
          key={edit.id || "new" + revision}
          onInput={() => preview(null)}
          onSubmit={(e) => {
            e.preventDefault();
            if (uploading || saving) return;
            const { titleNe, bodyNe, level, category, pinned, ...data } =
              Object.fromEntries(new FormData(e.target));
            data.files = enabled
              ? files.map(({ id, alt, caption }) => ({ id, alt, caption }))
              : [];
            if (data.publish_at) data.publish_at += "+05:45";
            if (
              ["Gallery", "Downloads"].includes(section) &&
              !files.length &&
              !data.link
            ) {
              set("Choose a file or paste a link first.");
              return;
            }
            data.details = {
              titleNe,
              bodyNe,
              level,
              category,
              pinned: !!pinned,
            };
            submit(
              edit.id ? "posts/" + edit.id : "posts",
              edit.id ? "PUT" : "POST",
              { ...data, link: data.link || null },
            );
          }}
        >
          <h2>{edit.id ? "Edit post" : "New post"}</h2>
          {edit.demo && (
            <p>Demo entry. Changes here remain part of the demo.</p>
          )}
          <select
            name="section"
            aria-label="Section"
            value={section}
            disabled={uploading}
            onChange={(e) => {
              if (files.length && !attachable.includes(e.target.value)) {
                set("Remove the files before changing to that section.");
                return;
              }
              preview(null);
              choose(e.target.value);
            }}
          >
            {[...sections, ...publishing].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {dates.includes(section) && (
            <label>
              School date (AD)
              <input
                required
                type="date"
                name="event_date"
                defaultValue={edit.event_date}
              />
            </label>
          )}
          {section === "Notices" && (
            <>
              <label>
                Category
                <select name="category" defaultValue={edit.details?.category}>
                  {["General", "Exam", "Result", "Admission", "Holiday"].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  name="pinned"
                  defaultChecked={edit.details?.pinned}
                />
                Pin to top
              </label>
            </>
          )}
          {section === "Staff" && (
            <label>
              Level
              <select name="level" defaultValue={edit.details?.level}>
                {["Basic", "Secondary", "+2", "Other"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
          {message && (
            <small>
              Enter approved text in the description. Use the principal’s name
              as the title for a signed message.
            </small>
          )}
          {["Staff", "Committee"].includes(section) && (
            <small>
              Enter name, role and subject in the description, and an optional
              photo URL. Use the name as the title.
            </small>
          )}
          <input
            required
            name="title"
            aria-label="Title"
            type={section === "School email" ? "email" : "text"}
            placeholder={
              section === "School email" ? "Official school email" : "Title"
            }
            maxLength="160"
            defaultValue={edit.title}
          />
          <textarea
            name="body"
            aria-label="Description"
            required={message}
            placeholder="Description"
            maxLength="6000"
            defaultValue={edit.body}
          />
          <input
            type="url"
            name="link"
            aria-label="Web address"
            required={
              section === "Social link" ||
              (!files.length && ["Banner", "Calendar PDF"].includes(section))
            }
            placeholder="Image, document or page URL"
            defaultValue={edit.link}
          />
          <details>
            <summary>Optional Nepali translation</summary>
            <input
              name="titleNe"
              aria-label="Nepali title"
              placeholder="शीर्षक"
              maxLength={160}
              defaultValue={edit.details?.titleNe}
            />
            <textarea
              name="bodyNe"
              aria-label="Nepali description"
              placeholder="विवरण"
              maxLength={6000}
              defaultValue={edit.details?.bodyNe}
            />
          </details>
          {enabled && (
            <Attachments
              {...{
                files,
                change,
                section,

                busy: uploading,
                setBusy,
              }}
            />
          )}
          <PublicationFields edit={edit} />
          {draft && (
            <section
              className="draft"
              aria-label="Post preview"
              aria-live="polite"
            >
              <small>
                {draft.section} · {draft.status}
              </small>
              <h3>{draft.title}</h3>
              <p>{draft.body}</p>
              {draft.titleNe && <h3>{draft.titleNe}</h3>}
              <p>{draft.bodyNe}</p>
              {draft.link && (
                <a target="_blank" rel="noreferrer" href={draft.link}>
                  Open link
                </a>
              )}
              {files.map((f) => (
                <p key={f.id}>
                  {f.name} {f.alt}
                </p>
              ))}
            </section>
          )}
          <button
            type="button"
            className="ghost"
            disabled={uploading}
            onClick={(e) => {
              const form = e.currentTarget.form;
              if (form.reportValidity()) {
                const values = Object.fromEntries(new FormData(form));
                if (values.link && !/^https?:/i.test(values.link))
                  return set("Use an http or https link.");
                preview(values);
              }
            }}
          >
            Preview
          </button>{" "}
          <button disabled={uploading || saving}>Save</button>{" "}
          {edit.id && (
            <button
              type="button"
              onClick={() => {
                preview(null);
                choose("Notices");
                change([]);
                select({});
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </div>
      <div>
        <h2>Posts ({posts.length})</h2>
        <input
          type="search"
          placeholder="Filter posts by title, section or status"
          aria-label="Filter posts"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
        {posts
          .filter((p) =>
            [p.section, p.title, p.status, p.demo ? "Demo" : ""]
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .map((p) => (
            <article key={p.id}>
              <span className="badge">{p.status}</span>{" "}
              {p.demo && <small>Sample · </small>} {p.section} · {p.title}
              <p>
                {p.section === "Notices" && p.views + " views · "}
                {p.downloads} downloads
              </p>
              <button
                disabled={uploading || saving}
                onClick={() => {
                  select(p);
                  change(p.files);
                  choose(p.section);
                  preview(null);
                  document.getElementById("editor").scrollIntoView();
                }}
              >
                Edit
              </button>{" "}
              <button
                onClick={() =>
                  confirm("Move this post to the bin for 30 days?") &&
                  submit("posts/" + p.id, "DELETE")
                }
              >
                Delete
              </button>
            </article>
          ))}
      </div>
    </div>
  );
}
