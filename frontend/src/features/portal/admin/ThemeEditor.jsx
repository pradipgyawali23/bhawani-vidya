import React, { useState } from "react";
import { defaults, variables, isHex, contrast } from "../../../theme/theme";
import "./theme-editor.css";

const fields = {
  primary: ["Primary", "Buttons, links and selected modules"],
  secondary: ["Secondary", "Top bars, homepage banner and footer"],
  tertiary: ["Tertiary", "Highlights, login panel and accents"],
  sidebar: ["Sidebar", "Portal navigation"],
  page: ["Page", "Page and dashboard background"],
  surface: ["Surface", "Cards, forms and menus"],
  ink: ["Text", "Headings and body text"],
};
const presets = {
  Classic: defaults,
  Forest: {
    ...defaults,
    primary: "#12634F",
    secondary: "#123F38",
    tertiary: "#F5CD72",
    sidebar: "#123F38",
    page: "#F1F8F5",
    ink: "#153930",
  },
  Indigo: {
    ...defaults,
    primary: "#4338CA",
    secondary: "#272360",
    tertiary: "#FFC857",
    sidebar: "#232051",
    page: "#F5F5FF",
    ink: "#211E48",
  },
};
export default function ThemeEditor({ theme, action, busy }) {
  const [draft, set] = useState(theme || defaults);
  const valid = Object.values(draft).every(isHex);
  const readable =
    valid &&
    contrast(draft.ink, draft.surface) >= 4.5 &&
    contrast(draft.ink, draft.page) >= 4.5;
  const preview = Object.fromEntries(
    Object.keys(fields).map((k) => [
      k,
      isHex(draft[k]) ? draft[k] : defaults[k],
    ]),
  );
  function update(key, value) {
    set({ ...draft, [key]: value.toUpperCase() });
  }
  async function publish(value) {
    if (await action("admin/theme", "PUT", { theme: value }))
      set(value || defaults);
  }
  return (
    <section className="theme-editor">
      <h2>Site and portal colors</h2>
      <p>
        Changes apply to the public website, login and every dashboard when you
        publish.
      </p>
      <div className="theme-tools">
        {Object.entries(presets).map(([name, palette]) => (
          <button
            key={name}
            type="button"
            disabled={busy}
            onClick={() => set(palette)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="theme-layout">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (readable) publish(draft);
          }}
        >
          <fieldset disabled={busy}>
            {Object.entries(fields).map(([key, [label, help]]) => (
              <div className="theme-field" key={key}>
                <label htmlFor={"pick-" + key}>
                  {label}
                  <small>{help}</small>
                </label>
                <input
                  id={"pick-" + key}
                  type="color"
                  value={preview[key]}
                  onChange={(e) => update(key, e.target.value)}
                />
                <input
                  type="text"
                  aria-label={label + " hex"}
                  value={draft[key]}
                  maxLength={7}
                  onChange={(e) => update(key, e.target.value)}
                  aria-invalid={!isHex(draft[key])}
                />
              </div>
            ))}
          </fieldset>
          {!readable && (
            <p role="alert">
              {valid
                ? "Choose text with at least 4.5:1 contrast against both Page and Surface."
                : "Use six hexadecimal digits after #."}
            </p>
          )}
          <div className="theme-tools">
            <button disabled={busy || !readable}>Publish theme</button>
            <button
              type="button"
              disabled={busy}
              onClick={() => set(theme || defaults)}
            >
              Discard edits
            </button>
            <button
              type="button"
              disabled={busy || !theme}
              onClick={() => {
                if (
                  window.confirm(
                    "Restore the original design across the site and all portals?",
                  )
                )
                  publish(null);
              }}
            >
              Restore original
            </button>
          </div>
        </form>
        <div className="theme-sample" style={variables(preview)}>
          <strong>Live preview</strong>
          <div className="theme-demo">
            <div>Shree Bhawani Vidyapeeth</div>
            <div>
              <b>Dashboard</b>Profile
              <br />
              Notices
            </div>
            <div>
              <div>
                <strong>Welcome back</strong>
                <p>School announcements</p>
                <b>View notices</b>
              </div>
            </div>
          </div>
          <p>
            {theme
              ? "A custom theme is published."
              : "The original design is active."}
          </p>
        </div>
      </div>
    </section>
  );
}
