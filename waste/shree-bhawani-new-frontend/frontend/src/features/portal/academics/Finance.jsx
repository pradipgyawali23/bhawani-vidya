import React, { useState, useEffect } from "react";
import { api } from "../../../services/api";
import { Save, csv, download } from "./Shared";
export function receipt(row, name) {
  download(
    "receipt-" + row.id + ".txt",
    [
      "Shree Bhawani Vidyapeeth Secondary School",
      "Payment receipt #" + row.id,
      name,
      row.created.slice(0, 10),
      "Reference " + row.reference,
      "Received NPR " + row.amount,
    ].join("\n"),
  );
}
export function Payslips() {
  const [rows, set] = useState([]),
    [error, warn] = useState("");
  useEffect(() => {
    api("academics/payslips")
      .then(set)
      .catch((e) => warn(e.message));
  }, []);
  return (
    <section className="academic">
      <h3>Payroll history</h3>
      {error || (!rows.length && "No payroll recorded.")}
      {rows.map((r) => (
        <p key={r.id}>
          {r.month} · Gross {r.gross} − deductions {r.deduction} = NPR{" "}
          {r.gross - r.deduction} · {r.reference}
        </p>
      ))}
    </section>
  );
}
export default function Finance({ data, group, students, refresh }) {
  const [id, pick] = useState("");
  const fee = data.fees.find((f) => f.class_id === Number(group)),
    award = data.awards.find((a) => a.enrollment_id === Number(id));
  const month = (
    <label>
      Month
      <input type="month" required name="month" />
    </label>
  );
  const prepare = (v) => ({ ...v, month: v.month + "-01" });
  return (
    <details className="academic">
      <summary>Monthly tuition, scholarships and payroll</summary>
      <p>Monthly tuition · NPR {fee?.amount ?? "unset"}</p>
      <Save path={"fees/" + group} after={refresh} label="Set monthly tuition">
        <label>
          Monthly amount (NPR)
          <input type="number" min="0" required name="amount" />
        </label>
      </Save>
      <label>
        Scholarship recipient
        <select value={id} onChange={(e) => pick(e.target.value)}>
          <option value="">Select student</option>
          {students.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {id && (
        <Save path={"award/" + id} after={refresh} label="Save discount">
          <p>Current monthly discount · NPR {award?.amount ?? 0}</p>
          <label>
            Discount amount
            <input type="number" min="0" required name="amount" />
          </label>
          <label>
            Reason
            <input required name="reason" />
          </label>
        </Save>
      )}
      <Save
        path={"invoice/" + group}
        after={refresh}
        label="Generate monthly charges"
        prepare={prepare}
      >
        {month}
        <small>
          Applies current discounts. Existing invoices for this month retain
          their original amount.
        </small>
      </Save>
      <Save
        path="payroll"
        after={refresh}
        label="Record salary payment"
        prepare={prepare}
      >
        {month}
        <label>
          Teacher
          <select required name="teacher_id">
            <option value="">Select teacher</option>
            {data.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Gross pay
          <input required name="gross" min="1" type="number" />
        </label>
        <label>
          Deductions
          <input
            required
            name="deduction"
            min="0"
            defaultValue="0"
            type="number"
          />
        </label>
        <label>
          Payment reference
          <input required name="reference" />
        </label>
      </Save>
      <button
        onClick={() =>
          csv("payroll.csv", [
            ["Teacher", "Month", "Gross", "Deductions", "Net", "Reference"],
            ...data.payroll.map((r) => [
              r.name,
              r.month,
              r.gross,
              r.deduction,
              r.gross - r.deduction,
              r.reference,
            ]),
          ])
        }
      >
        Download payroll report
      </button>
      {data.ledger
        .filter(
          (l) =>
            l.kind === "Payment" &&
            students.some((r) => r.id === l.enrollment_id),
        )
        .map((l) => (
          <button
            key={l.id}
            onClick={() =>
              receipt(l, students.find((r) => r.id === l.enrollment_id).name)
            }
          >
            Receipt #{l.id} · {l.reference} · NPR {l.amount}
          </button>
        ))}
    </details>
  );
}
