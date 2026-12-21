import ThemeEditor from "../admin/ThemeEditor";
import ModuleMenu from "./ModuleMenu";
import Teacher from "../teacher/Teacher";
import Student from "../student/Student";
import Login from "../auth/Login";
import React, { useEffect, useState } from "react";
import { api, sections, publishing } from "../../../services/api";
import Editor from "../admin/Editor";
import Inbox from "../admin/Inbox";
import Office from "../academics/Office";
import { Accounts, Settings } from "../admin/Settings";
import "./portal.css";
import "./workspace.css";
import {

  Palette,
  LayoutDashboard,
  Files,
  Inbox as Mailbox,
  Users,
  Settings as Gear,
  GraduationCap,
  Library,
  History,
  Trash2,
  LogOut,
  ExternalLink,
  Plus,
  CircleCheck,
  FilePenLine,
  Clock3,
  CalendarDays,
  Image,
  Megaphone,
  ArrowUpRight,
} from "lucide-react";
const icons = {
  Dashboard: LayoutDashboard,
  Content: Files,
  Inbox: Mailbox,
  Academics: GraduationCap,
  Alumni: GraduationCap,
  Sections: Library,
  Users,
  Settings: Gear,
  Theme: Palette,
  Activity: History,
  Bin: Trash2,
};
const metrics = {
  published: CircleCheck,
  drafts: FilePenLine,
  scheduled: Clock3,
  unread: Mailbox,
};

const routes = {
  Dashboard: "admin/stats",
  Content: "admin/posts",
  Inbox: "admin/inbox",
  Alumni: "admin/inbox",
  Sections: "admin/posts",
  Academics: "academics/office",
  Users: "admin/users",
  Settings: "settings/public",
  Theme: "settings/public",
  Activity: "admin/activity",
  Bin: "admin/bin",
};
import { dateTime } from "../shared/time";
function Dashboard({ stats, open, user }) {
  return (
    <>
      <section className="campus-welcome">
        <div>
          <CalendarDays />
          {new Date().toLocaleDateString("en-GB", {
            timeZone: "Asia/Kathmandu",
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
        <h2>Welcome back, {user.name}</h2>
        <button onClick={() => open("Content")}>
          <Plus />
          New post
        </button>
      </section>
      <div className="metric-list">
        {[
          ["published", "Published"],
          ["drafts", "Drafts"],
          ["scheduled", "Scheduled"],
          ["unread", "New enquiries"],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() =>
              open(key === "unread" ? "Inbox" : "Content", {
                search:
                  key === "unread" ? "new" : key === "drafts" ? "draft" : key,
              })
            }
          >
            <i className={key}>{React.createElement(metrics[key])}</i>
            <span>{label}</span>
            <b>{stats[key]}</b>
          </button>
        ))}
      </div>
      <div className="office-grid">
        <section className="desk-panel">
          <h3>Publication activity</h3>
          <p>
            {stats.readership.views} notice views · {stats.readership.downloads}{" "}
            downloads
          </p>
          <h3>Email delivery</h3>
          <p>
            {stats.mail.configured
              ? "Sender configured"
              : "Sender setup pending"}{" "}
            ·{" "}
            {stats.mail.alerts
              ? "School alerts enabled"
              : "School alerts pending"}
          </p>
          <p>
            {stats.mail.sent} sent · {stats.mail.queued} queued ·{" "}
            {stats.mail.failed} failed
          </p>
          <h3>Most viewed notices</h3>
          {stats.top.length ? (
            <table>
              <thead>
                <tr>
                  <th>Notice</th>
                  <th>Views</th>
                  <th>Downloads</th>
                </tr>
              </thead>
              <tbody>
                {stats.top.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <a href={"#Notices/" + row.id}>{row.title}</a>
                    </td>
                    <td>
                      <span className="view-track">
                        <i
                          style={{
                            width:
                              (100 * row.views) /
                                Math.max(1, stats.top[0].views) +
                              "%",
                          }}
                        />
                      </span>
                      {row.views}
                    </td>
                    <td>{row.downloads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No published notices yet.</p>
          )}
        </section>
        <section className="desk-panel">
          <h3>Latest enquiries</h3>
          {stats.latest.length ? (
            stats.latest.map((m) => (
              <button
                key={m.id}
                className="recent-row"
                onClick={() => open("Inbox", { id: m.id })}
              >
                <span>
                  <strong>{m.name}</strong>
                  <br />
                  <small>
                    {m.category} · {dateTime(m.created)}
                  </small>
                </span>
                {!m.reviewed && <strong>New</strong>}
              </button>
            ))
          ) : (
            <div className="quiet">
              <Mailbox />
              <strong>Inbox is clear</strong>
              <p>New messages and admission enquiries will appear here.</p>
            </div>
          )}
          <button className="ghost" onClick={() => open("Inbox")}>
            Open inbox
          </button>
        </section>
      </div>
      <section className="shortcuts">
        <h3>Quick actions</h3>
        {[
          ["Notices", "Write a notice", Megaphone],
          ["Event", "Add an event", CalendarDays],
          ["Gallery", "Create an album", Image],
        ].map(([section, label, Icon]) => (
          <button key={section} onClick={() => open("Content", { section })}>
            <Icon />
            {label}
            <ArrowUpRight />
          </button>
        ))}
      </section>
    </>
  );
}

function Bin({ rows, action, busy }) {
  return (
    <section>
      <h2>Bin</h2>
      <p>
        Items are kept for 30 days. Restoring a published post makes it visible
        again.
      </p>
      {!rows.length && <p>The bin is empty.</p>}
      {rows.map((m) => (
        <article className="desk-heading" key={m.kind + m.id}>
          <div>
            <small>
              {m.section} · Removed {dateTime(m.deleted_at)}
            </small>
            <h3>{m.title}</h3>
          </div>
          <button
            disabled={busy}
            onClick={() =>
              action("admin/bin/" + m.kind + "/" + m.id + "/restore", "POST")
            }
          >
            Restore
          </button>
        </article>
      ))}
    </section>
  );
}

export default function Portal({ reload, user, local, ready, setUser, signOut }) {
  const [tab, choose] = useState("Dashboard"),
    [start, preset] = useState(null),
    [data, load] = useState(null),
    [busy, lock] = useState(false),
    [msg, set] = useState("");
  function open(name, options = null) {
    if (name === tab) return;
    window.scrollTo(0, 0);
    set("");
    preset(options);
    load(null);
    choose(name);
  }
  function reset() {
    setUser(null);
    load(null);
    preset(null);
    choose("Dashboard");
  }
  useEffect(() => {
    if (!user || !["admin", "editor"].includes(user.role)) return;
    let live = true;
    async function fetchTab() {
      const result = await api(routes[tab]);
      if (tab === "Settings") result.posts = (await api("admin/posts")).items;
      if (live) load(result);
    }
    fetchTab().catch((e) => {
      if (live) set(e.message);
    });
    return () => {
      live = false;
    };
  }, [tab, user?.role, user?.id]);
  async function signIn(values) {
    lock(true);
    set("");
    try {
      setUser(await api("auth/login", "POST", values));
    } catch (e) {
      if (e.status === 428) {set("");return true;}
      set(e.message);
    } finally {
      lock(false);
    }
  }
  async function action(path, method, values) {
    lock(true);
    set("");
    try {
      const result = await api(path, method, values);
      if (tab === "Users" && result.id === user.id && values.password) {
        reset();
        set("Password updated. Sign in again.");
        return true;
      }
      const fresh = await api(routes[tab]);
      if (tab === "Settings") fresh.posts = (await api("admin/posts")).items;
      load(fresh);
      if (["Content", "Settings", "Theme", "Bin"].includes(tab)) await reload();
      set(
        result?.sent === false
          ? "Email delivery failed. Review the inbox before retrying."
          : result?.sent
            ? "Email sent."
            : method === "DELETE"
              ? "Moved to the bin for 30 days."
              : "Changes saved.",
      );
      return true;
    } catch (e) {
      set(e.message);
      return false;
    } finally {
      lock(false);
    }
  }
  if (["student", "parent"].includes(user?.role))
    return <Student {...{ user, signOut, msg }} />;
  if (user?.role === "teacher") return <Teacher {...{user,signOut}} />;
  const admin = user?.role === "admin";
  const body = (
    <>
      {msg && (user || !ready) && (
        <output className="staff-feedback">{msg}</output>
      )}
      {!ready || (user && !data) ? (
        !msg && <p role="status">Loading…</p>
      ) : !user ? (
        <Login {...{ local, busy, signIn, msg }} />
      ) : tab === "Dashboard" ? (
        <Dashboard stats={data} open={open} user={user} />
      ) : tab === "Theme" && admin ? (
        <ThemeEditor theme={data.theme} action={action} busy={busy}/>
      ) : tab === "Content" ? (
        <>
          <div className="desk-heading">
            <h2>Content</h2>
            {admin && data.items.some((p) => p.demo) && (
              <button
                className="ghost"
                disabled={busy}
                onClick={() =>
                  action("admin/demo?enabled=" + !data.show_demo, "PUT")
                }
              >
                {data.show_demo ? "Hide demo content" : "Show demo content"}
              </button>
            )}
          </div>
          <Editor
            posts={data.items}
            saving={busy}
            {...{ start, action, set }}
          />
        </>
      ) : tab === "Sections" ? (
        <section>
          <h2>Manage school sections</h2>
          <div className="section-catalog">
            {[...sections, ...publishing].map((section) => (
              <button
                key={section}
                onClick={() => open("Content", { section, search: section })}
              >
                {section}
                <small>
                  {data.items.filter((p) => p.section === section).length}{" "}
                  entries
                </small>
              </button>
            ))}
          </div>
        </section>
      ) : tab === "Alumni" ? (
        <>
          <div className="desk-heading">
            <a href="#Alumni">View alumni page</a>
            <button
              onClick={() =>
                open("Content", { section: "Alumni", search: "Alumni" })
              }
            >
              Publish alumni news
            </button>
          </div>
          <p>
            Registrations are private. Obtain separate permission before sharing
            a story or photograph.
          </p>
          <Inbox
            alumni
            rows={data.filter((m) => m.category === "Alumni")}
            {...{ start, busy, action }}
          />
        </>
      ) : tab === "Inbox" ? (
        <Inbox rows={data} {...{ start, busy, action }} />
      ) : tab === "Academics" && admin ? (
        <Office data={data} refresh={async()=>load(await api("academics/office"))}/>
      ) : tab === "Users" ? (
        <Accounts rows={data} {...{ user, busy, action }} />
      ) : tab === "Settings" ? (
        <Settings {...{ data, open, action, busy }} />
      ) : tab === "Bin" ? (
        <Bin rows={data} {...{ action, busy }} />
      ) : (
        <section>
          <h2>Recent activity</h2>
          {!data.length && <p>No activity recorded yet.</p>}
          {data.map((r) => (
            <div className="audit-line" key={r.id}>
              <small>
                {dateTime(r.created)} · {r.actor}
              </small>
              <div>
                <strong>{r.action}</strong> · {r.entity}{" "}
                {r.record_id && "#" + r.record_id} {r.summary}
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );

  if (!user) return body;
  return (
    <div className="workspace">
      <aside className="rail">
        <a className="rail-brand" href="#Home">
          <span className="rail-emblem" aria-hidden="true">
            <img src="/school-emblem.svg" alt="" />
          </span>
          <span>
            Bhawani Vidyapeeth<small>Secondary School</small>
          </span>
        </a>
        <div className="rail-label">Staff workspace</div>
        <div className="rail-links" role="group" aria-label="Staff tools">
          <ModuleMenu staff>{Object.keys(routes)
            .filter((s) => admin || !["Users", "Settings", "Theme","Academics"].includes(s))
            .map((s) => {
              const Icon = icons[s];
              return (
                <button
                  key={s}
                  disabled={busy}
                  aria-pressed={tab === s}
                  onClick={() => open(s)}
                >
                  <Icon />
                  {s}
                </button>
              );
            })}
        </ModuleMenu>
</div>
        <div className="identity">
          <b>{user.name.charAt(0)}</b>
          <span>
            {user.name}
            <small>{admin ? "Administrator" : "Editor"}</small>
          </span>
          <button
            aria-label="Sign out"
            title="Sign out"
            onClick={signOut}
            disabled={busy}
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="desk">
        <div className="workspace-bar">
          <h1>{tab}</h1>
          <a href="#Home">
            View website <ExternalLink />
          </a>
        </div>
        <div className="desk-body">{body}</div>
      </div>
    </div>
  );
}
