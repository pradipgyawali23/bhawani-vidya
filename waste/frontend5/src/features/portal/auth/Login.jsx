import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  MapPin,
  Mail,
  LockKeyhole,
  GraduationCap,
  Users,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import "./login.css";
import { api } from "../../../services/api";

const roles = {
  Admin: ShieldCheck,
  Student: GraduationCap,
  Teacher: BookOpen,
  Parent: Users,
};

export default function Login({ local, signIn, busy, msg }) {
  const selected = location.hash.split("/")[1];
  const role = Object.hasOwn(roles, selected) ? selected : null;
  const Icon = roles[role] || ShieldCheck;
  const [useKey, toggle] = useState(local && !selected);
  const [visible, reveal] = useState(false);
  const [mode, change] = useState("login");
  const [notice, notify] = useState("");
  const [sending, wait] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = data.get("email");
    if (mode === "forgot" || mode === "reset") {
      wait(true);
      try {
        if (mode === "forgot") {
          await api("auth/forgot", "POST", { email });
          change("reset");
          notify(
            "If your account is active, check your email for a 15-minute code.",
          );
        } else {
          await api("auth/reset", "POST", {
            email,
            code: data.get("code"),
            password: data.get("new_password"),
          });
          change("login");
          notify("Password updated. Sign in again.");
        }
      } catch (error) {
        notify(error.message);
      } finally {
        wait(false);
      }
      return;
    }
    notify("");
    const required = await signIn({
      ...(mode === "first" ? { new_password: data.get("new_password") } : {}),
      email: data.get("email") || "",
      password: data.get("token"),
      portal: role?.toLowerCase(),
    });
    if (required) change("first");
  }
  return (
    <div className="signin-card">
      <section className="school-panel">
        <a className="return-school" href="#Home">
          <ArrowLeft size={17} /> Back to school website
        </a>
        <div className="school-identity">
          <img src="/logo.png" alt="" />
          <div>
            <h2>
              <small className="school-greeting">Welcome to</small>
              Shree Bhawani Vidyapeeth
              <br />
              Secondary School
            </h2>
            <span>
              <MapPin size={16} />
              Khanigaun, Phalewas–5, Parbat
            </span>
          </div>
        </div>
        <div className="school-facts">
          <div>
            Established<strong>1953</strong>
          </div>
          <div>
            Affiliation<strong>National Examinations Board</strong>
          </div>
        </div>
        <p className="school-welcome">
          We’re glad you’re here. Sign in to see what’s happening in your
          classes and across our school community.
        </p>
      </section>
      <form className="login-box" onSubmit={submit}>
        <div className="portal-icon">
          <Icon size={30} />
        </div>
        <h1>
          {mode === "login"
            ? "Welcome back"
            : mode === "first"
              ? "Change password"
              : "Reset password"}
        </h1>
        <p>
          {role
            ? "Sign in to your " + role.toLowerCase() + " portal"
            : "Sign in with your school account"}
        </p>
        <div className="role-switch" aria-label="Select portal">
          {Object.keys(roles).map((name) => (
            <a
              href={"#Admin/" + name}
              aria-current={role === name ? "page" : undefined}
              key={name}
            >
              {name}
            </a>
          ))}
        </div>
        {!useKey && (
          <label>
            Email address
            <div className="credential">
              <Mail size={18} />
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                placeholder="you@example.com"
              />
            </div>
          </label>
        )}
        {(mode === "login" || mode === "first") && (
          <>
            <label htmlFor="login-password">
              {useKey ? "Administrator key" : "Password"}
            </label>
            <div className="credential">
              <LockKeyhole size={18} />
              <input
                id="login-password"
                key={String(useKey)}
                type={visible ? "text" : "password"}
                name="token"
                autoComplete="current-password"
                placeholder={useKey ? "Enter your key" : "Enter your password"}
                required
              />
              <button
                type="button"
                className="show-secret"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </>
        )}
        {mode === "reset" && (
          <label>
            Code from email
            <div className="credential">
              <input name="code" autoComplete="one-time-code" required />
            </div>
          </label>
        )}
        {(mode === "reset" || mode === "first") && (
          <label>
            New password (10+ characters)
            <div className="credential">
              <input
                name="new_password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                required
              />
            </div>
          </label>
        )}
        {(notice || msg) && <output role="alert">{notice || msg}</output>}
        <button className="login-submit" disabled={busy || sending}>
          {busy || sending
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : mode === "forgot"
                ? "Send code"
                : "Save password"}
          <ArrowRight size={19} />
        </button>
        {!useKey && (
          <button
            type="button"
            className="auth-method"
            disabled={busy || sending}
            onClick={() => {
              notify("");
              change(mode === "login" ? "forgot" : "login");
            }}
          >
            {mode === "login" ? "Forgot password?" : "Back to sign in"}
          </button>
        )}
        {mode === "forgot" && (
          <button
            type="button"
            className="auth-method"
            onClick={() => change("reset")}
          >
            I have a code
          </button>
        )}
        {mode === "login" && local && !selected && (
          <button
            type="button"
            className="auth-method"
            onClick={() => {
              toggle(!useKey);
              reveal(false);
            }}
          >
            {useKey ? "Use staff email" : "Use local key"}
          </button>
        )}
      </form>
    </div>
  );
}
