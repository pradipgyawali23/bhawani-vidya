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
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    signIn({
      email: data.get("email") || "",
      password: data.get("token"),
      portal: role?.toLowerCase(),
    });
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
        <h1>Welcome back</h1>
        <p>{role ? "Sign in to your " + role.toLowerCase() + " portal" : "Sign in with your school account"}</p>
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
        {msg && <output role="alert">{msg}</output>}
        <button className="login-submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
          <ArrowRight size={19} />
        </button>
        {local && !selected && (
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
