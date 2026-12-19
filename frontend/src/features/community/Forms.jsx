import { t } from "../../i18n/i18n";
import React, { useState } from "react";

export function Inquiry({ page }) {
  const [msg, set] = useState("");
  const [sending, setSending] = useState(false);
  const alumni = page === "Alumni";
  const admissions = page === "Admissions";
  async function send(e) {
    e.preventDefault();
    if (sending) return;
    const form = e.currentTarget,
      data = new FormData(form);
    data.set("category", page);
    if (alumni)
      data.set("batch", data.get("year") + " " + data.get("calendar"));
    const contact = data.get("contact").trim();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const phone =
      /^\+?[\d ()-]+$/.test(contact) &&
      /^\d{7,15}$/.test(contact.replace(/\D/g, ""));
    if (admissions && !phone) return set(t("Enter a valid phone number."));
    if (!email && !phone)
      return set(t("Enter a valid phone number or email address."));
    const file = data.get("file");
    if (file?.size > 5 * 1024 * 1024) return set(t("Document exceeds 5 MB."));
    setSending(true);
    set(t("Sending…"));
    try {
      const r = await fetch(alumni ? "/api/alumni" : "/api/apply", {
        method: "POST",
        body: data,
      });
      if (!r.ok)
        throw Error(
          r.status === 429
            ? t("Please wait before submitting again.")
            : r.status === 413
              ? t("Document exceeds 5 MB.")
              : alumni
                ? t("Check your school year and contact details.")
                : t("Check your details and document format."),
        );
      form.reset();
      set(t("Received. Your submission is in the school inbox."));
    } catch (err) {
      set(err instanceof TypeError ? t("Check your connection and try again.") : err.message);
    } finally {
      setSending(false);
    }
  }
  return (
    <form onSubmit={send}>
      <input
        name="website"
        aria-hidden="true"
        hidden
        tabIndex={-1}
        autoComplete="off"
      />
      <h2>
        {alumni
          ? t("Alumni registration")
          : page === "Contact"
            ? t("Write to us")
            : page === "Career"
              ? t("Register your interest")
              : t("Admission request")}
      </h2>
      <label>
        {t(admissions ? "Student name" : "Full name")}
        <input name="name" required minLength="2" maxLength="120" />
      </label>
      {alumni && (
        <>
          <div className="batch-fields">
            <label>
              {t("Last year at school")}
              <input type="number" name="year" min="1900" max="2199" required />
            </label>
            <label>
              {t("Calendar")}
              <select name="calendar">
                <option>BS</option>
                <option>AD</option>
              </select>
            </label>
          </div>
          <label>
            {t("How would you like to take part?")}
            <select name="subject">
              {[
                "Stay in touch",
                "Mentor students",
                "Share my story",
                "Help with a reunion",
              ].map((x) => (
                <option key={x} value={x}>
                  {t(x)}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {admissions && (
        <>
          <label>
            {t("Parent or guardian")}
            <input name="parent_name" required minLength={2} maxLength={120} />
          </label>
          <label>
            {t("Grade sought")}
            <select name="grade" defaultValue="" required>
              <option value="" disabled>
                {t("Select grade")}
              </option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1}>{i + 1}</option>
              ))}
            </select>
          </label>
        </>
      )}
      <label>
        {t(admissions ? "Phone" : "Phone or email")}
        <input required name="contact" minLength="5" maxLength="150" />
      </label>
      {admissions && (
        <label>
          {t("Email (optional)")}
          <input name="email" type="email" maxLength={150} />
        </label>
      )}
      {page === "Contact" && (
        <label>
          {t("Subject (optional)")}
          <input name="subject" maxLength={150} />
        </label>
      )}
      <label>
        {page === "Admissions"
          ? t("Questions for the school")
          : page === "Career"
            ? t("Position and experience")
            : t("Message")}
        <textarea required name="message" minLength="2" maxLength="3000" />
      </label>
      {alumni && (
        <label className="alumni-agree">
          <input type="checkbox" required name="consent" value="true" />
          {t("The school may contact me about alumni activities.")}
        </label>
      )}
      {!alumni && page !== "Contact" && (
        <label>
          {t("Optional document · PDF up to 5 MB")}
          <input name="file" type="file" accept=".pdf" />
        </label>
      )}
      <button disabled={sending}>{t(sending ? "Sending…" : "Submit")}</button>
      <output aria-live="polite">{msg}</output>
    </form>
  );
}
