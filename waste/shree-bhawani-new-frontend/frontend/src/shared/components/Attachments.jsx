import React, { useState } from "react";
import { ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import { bytes } from "./Widgets";

export const attachable = [
  "Gallery",
  "News",
  "Event",
  "Notices",
  "Downloads",
  "Staff",
  "Principal message",
  "Banner",
  "Calendar PDF",
];
export function PublicationFields({ edit }) {
  const [status, change] = useState(edit.status || "published");
  // A datetime-local input contains no zone. Translate from UTC to Nepal wall time.
  const initial = edit.publish_at
    ? new Date(Date.parse(edit.publish_at) + 345 * 60000)
        .toISOString()
        .slice(0, 16)
    : "";
  return (
    <>
      <label>
        Visibility
        <select
          value={status}
          onChange={(e) => change(e.target.value)}
          name="status"
        >
          <option value="published">Publish immediately</option>
          <option value="draft">Keep as draft</option>
          <option value="scheduled">Schedule publication</option>
        </select>
      </label>
      {status === "scheduled" && (
        <label>
          Publish on (Nepal time)
          <input
            type="datetime-local"
            required
            name="publish_at"
            defaultValue={initial}
          />
        </label>
      )}
    </>
  );
}
export function Attachments({ files, change, section, busy, setBusy }) {
  const [error, report] = useState("");
  const accept = ["Downloads", "Calendar PDF"].includes(section)
    ? ".pdf"
    : ["Gallery", "Staff", "Principal message", "Banner"].includes(section)
      ? ".jpg,.jpeg,.png,.webp"
      : ".pdf,.jpg,.jpeg,.png,.webp";
  const field = ["Downloads", "Calendar PDF"].includes(section)
    ? "Add PDFs"
    : section === "Gallery"
      ? "Add album photos"
      : accept.includes(".pdf")
        ? "Add photos or PDFs"
        : "Add photo";
  async function add(e) {
    const list = Array.from(e.target.files);
    e.target.value = "";
    setBusy(true);
    report("");
    try {
      if (
        ["Staff", "Principal message", "Banner", "Calendar PDF"].includes(
          section,
        ) &&
        files.length + list.length > 1
      )
        throw Error("Remove the current file before adding another.");
      if (files.length + list.length > 24)
        throw Error("Choose up to 24 files per post.");
      for (const file of list) {
        if (file.size > 5242880 || !file.size)
          throw Error("Each file must be between 1 byte and 5 MB.");
        const body = new FormData();
        body.set("file", file);
        const res = await fetch("/api/admin/media", {
          method: "POST",

          body,
        });
        if (!res.ok) throw Error((await res.json()).detail || "Upload failed.");
        const saved = await res.json();
        change((old) => [
          ...old,
          {
            ...saved,
            local: saved.kind === "image" ? file : null,
            caption: "",
            alt: "",
          },
        ]);
      }
    } catch (err) {
      report(err.message);
    } finally {
      setBusy(false);
    }
  }
  function update(i, fields) {
    change(files.map((f, j) => (i === j ? { ...f, ...fields } : f)));
  }
  function move(i, delta) {
    const reordered = files.slice();
    reordered.splice(i + delta, 0, reordered.splice(i, 1)[0]);
    change(reordered);
  }
  return (
    <div>
      <label>
        {field} · 5 MB each
        <input
          type="file"
          accept={accept}
          multiple
          onChange={add}
          disabled={busy}
        />
      </label>
      {section === "Gallery" && (
        <small>The first photo is the album cover.</small>
      )}
      {busy && <p role="status">Preparing your upload…</p>}
      {error && <p role="alert">{error}</p>}
      {files.map((f, i) => (
        <div key={f.id} className="file-editor">
          {f.kind === "image" && <Thumb item={f} />}
          <strong>
            {f.name} · {bytes(f.bytes)}
          </strong>
          <button
            type="button"
            aria-label={"Move up " + f.name}
            onClick={() => move(i, -1)}
            disabled={i === 0}
          >
            <ArrowUp />
          </button>
          <button
            type="button"
            aria-label={"Move down " + f.name}
            onClick={() => move(i, 1)}
            disabled={i === files.length - 1}
          >
            <ArrowDown />
          </button>
          <button
            type="button"
            aria-label={"Remove " + f.name}
            onClick={() => change(files.filter((a) => a.id !== f.id))}
          >
            <Trash2 />
          </button>
          {f.kind === "image" && (
            <>
              <label>
                Alternative text
                <input
                  required
                  maxLength={240}
                  value={f.alt}
                  onChange={(e) => update(i, { alt: e.target.value })}
                />
              </label>
              <label>
                Caption or credit
                <input
                  maxLength={360}
                  value={f.caption}
                  onChange={(e) => update(i, { caption: e.target.value })}
                />
              </label>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
function Thumb({ item }) {
  const [url, set] = useState("");
  React.useEffect(() => {
    let active = true,
      href;
    async function preview() {
      let photo = item.local;
      if (!photo) {
        const response = await fetch("/api/admin/media/" + item.id + "/thumb");
        if (!response.ok) return;
        photo = await response.blob();
      }
      if (active) {
        href = URL.createObjectURL(photo);
        set(href);
      }
    }
    preview().catch(() => {
      if (active) set("");
    });
    return () => {
      active = false;
      if (href) URL.revokeObjectURL(href);
    };
  }, [item.local, item.id]);
  return url ? <img alt="" src={url} /> : null;
}
