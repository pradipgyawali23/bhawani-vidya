# Academic register and account setup

## First sign-in and recovery

In **Admin → Users**, create an account with a unique email, select its role and set a temporary password. Share it privately. A new account or an administrator-assigned replacement password requires a different password before a session is issued. Existing accounts retain their passwords unless reset. Use **Linked children and messages** to associate a parent with each student.

Use **Forgot password?** on the sign-in form to request a code. The recipient enters the code and a new password. The code expires after 15 minutes. It works once and a successful reset ends prior sessions. The school office can issue a temporary password if mail is unavailable.

Set SMTP_HOST, SMTP_PORT, MAIL_FROM and any required SMTP_USER and SMTP_PASSWORD in the backend hosting environment. Use the service's TLS settings. Keep SESSION_SECRET and DATABASE_URL server-side. Set ENVIRONMENT to production and PUBLIC_URL to the public HTTPS origin. Do not set ADMIN_KEY on a hosted deployment. Verify receipt and recovery with a school-controlled mailbox before launch.

## Class setup

1. Open **Admin → Academics**. Activate a school year. Only one year can be current across the school.
2. Create the grade and section, then choose that class. Enter a subject and assign an active teacher. Reusing the exact subject name transfers that course to the selected teacher.
3. Create student accounts in Users before importing. Enroll individually or upload a UTF-8 CSV or XLSX workbook with email and roll as the first two columns. Use the active worksheet and text formatting for leading zeros. The limit is 500 records and 1 MB per file.
4. Check the class report and download CSV for the office. Mean score is an average of assessment scores. The student GPA estimate gives each scored subject equal weight.

```csv
email,roll
student1@example.org,01
student2@example.org,02
```

One student can have one enrollment per year. Roll numbers are unique within a class. An invalid or duplicate row rolls back the import. Enrollments use the register for attendance, subjects, GPA, assignments, exams, charges, payments and loans. Previous manual values remain in storage but are not combined with register values. Reconcile historical balances and grades before enrolling existing students.

## Teaching and family access

Open **Class register** in the teacher portal. Publish attendance for an individual once per school day. The same course can correct that day's attendance. Other courses cannot replace it. Individual marks are percentages. Assignments, lessons, resources and exams are shared with the class. Use a full HTTPS URL for a clickable resource. The teacher planner is private.

Students open **Classwork, report card and academic history** to submit text answers. Students may revise until reviewed. The assigned teacher can read answers and send feedback. Linked parents have read-only access. Refresh the portal or return focus to the tab to reload records.

A report card is downloadable as text or printable to PDF. The provisional GPA equals the average of the scored subject means divided by 25. Missing subjects are excluded. Confirm weighting, grading rules and rounding with the school before issuing official transcripts.

## Fees, library and promotion

Use **Fees and library** to record charges and payments in whole NPR against a unique invoice or receipt number per student and transaction type. This records payments collected elsewhere. It does not process online payments. Use the same unique book copy ID to issue and return items against the original enrollment.

To promote students, create the next year's class, select the original class and choose the students and destination. Verify the destination year carefully. Promotion copies roll numbers, preserves the original enrollment and starts a separate ledger. Outstanding fees and loans remain in the original year's history.

## Release verification

Build the frontend and install backend requirements before running the checks from Production.

```powershell
backend/venv/Scripts/python.exe release_checks.py register academics production api smoke publishing
```

The runner creates a temporary PostgreSQL schema. Chrome tests use synthetic accounts. The recovery test substitutes a mail sender. These checks do not deploy code or verify external delivery.

Before deploying, back up the hosted database and review both schema files in backend/app/database and backend/app/modules/academics. Deploy the matching frontend and backend together. Verify each hosted role, cookie persistence, email delivery and account separation with authorized test records.
