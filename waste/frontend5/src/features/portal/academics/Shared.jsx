import React, { useState } from "react";
import { api } from "../../../services/api";
import "./register.css";

export function Save({
  path,
  children,
  label = "Save",
  after,
  prepare = (x) => x,
  upload = false,
}) {
  const [message, set] = useState(""),
    [busy, lock] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget,
      values = new FormData(form);
    lock(true);
    set("");
    try {
      if (upload) {
        const response = await fetch("/api/academics/" + path, {
          method: "POST",
          body: values,
        });
        if (!response.ok) {
          const info = await response.json();
          throw Error(
            typeof info.detail === "string" ? info.detail : "Check the file.",
          );
        }
      } else
        await api(
          "academics/" + path,
          "POST",
          prepare(Object.fromEntries(values), values),
        );
      form.reset();
      set("Saved.");
      try {
        await after();
      } catch {
        set("Saved. Refresh to see the latest changes.");
      }
    } catch (error) {
      set(error.message);
    } finally {
      lock(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        {children}
        <button>{busy ? "Saving…" : label}</button>
      </fieldset>
      <output aria-live="polite">{message}</output>
    </form>
  );
}

export function download(name, text, type = "text/plain") {
  const url = URL.createObjectURL(
    new Blob([text], { type: type + ";charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function csv(name, rows) {
  const quote = (value) => {
    let s = String(value ?? "");
    if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  download(
    name,
    "\ufeff" + rows.map((row) => row.map(quote).join(",")).join("\r\n"),
    "text/csv",
  );
}
