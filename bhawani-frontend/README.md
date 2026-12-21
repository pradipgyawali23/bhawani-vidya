# Shree Bhawani Vidyapeeth Secondary School — Frontend

A responsive React + Vite school website and demonstration school-management portal for Shree Bhawani Vidyapeeth Secondary School, Khanigaun, Phalewas-5, Parbat, Nepal. This package contains **frontend code only**. No database, FastAPI backend, credentials service or real payment processing is included.

## Run locally on Windows / VS Code

Install Node.js 20.19+ or Node.js 22 LTS (use a maintained, recent version). Extract this ZIP, open the extracted `bhawani-frontend` directory in VS Code and run in its terminal:

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:5173 in your browser. If the port is in use, Vite will print another local URL.

```powershell
npm run build
npm run preview
npm test
```

- `npm run build` creates the production frontend in `dist/`.
- `npm run preview` serves the generated build locally.
- `npm test` builds and runs the Node + JSDOM integration tests (not a full-browser visual test).
- For a static frontend deployment, use Vite preset, build command `npm run build`, output directory `dist`. Hash-based navigation does not require server-side route rewrites.

## Test accounts

These are intentionally fake public accounts. Choose the matching role, then click **Use account** or enter the credentials.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@demo.school | Admin@123 |
| Teacher | teacher@demo.school | Teacher@123 |
| Student | student@demo.school | Student@123 |
| Parent | parent@demo.school | Parent@123 |

These credentials are bundled in frontend JavaScript and **are not secure authentication**. All demo records are local to the browser. Do not enter real children's details, real passwords, documents, or other personal information. Authentication, access controls, data validation, permissions and sessions must be implemented and enforced on a server before use in production.

## Included functionality

- Public home, about, academics, searchable/filterable notices, image gallery/lightbox, admissions and contact.
- The user-supplied school logo and locally bundled photos from documented school events.
- Responsive navigation, light/dark preference and English/Nepali switching for navigation and homepage headline.
- Demo admission validation and browser-local application/reference tracking. Upload fields are selectors only; file contents are not transmitted.
- Contact front-end validation/confirmation only; no message delivery.
- Administrator portal: admissions, students, teachers, attendance, examinations, results, fees, notices, reports, and messages.
- Teacher portal: attendance, assignments, marks/results, routine, and messages.
- Student portal: attendance, assignments, results, fees, library, routine and messages.
- Parent portal: children, attendance, assignments, results, fees, and messages.
- Demo CRUD, record search, CSV export, local session preference, role-specific menus, summaries and admission tracking. Read-only views on student/parent modules and selected teacher modules.
- No real posting, email, payment, password recovery, or server authority.

## Project structure

```text
bhawani-frontend/
  public/
    images/                logo and local, credited school photographs
  src/
    components/            reusable navigation, layout and icon components
    data/                  school details and portal demo definitions
    pages/                 public website pages and portal screens
    services/              browser storage, demo auth and export helpers
    styles/                global, website and portal responsive CSS
    App.jsx                route and theme/language state
    main.jsx               React entry point
  tests/                   auth and built-frontend DOM integration tests
  dist/                    prebuilt static frontend (may rebuild)
  index.html
  vite.config.js
  package.json
  package-lock.json
  README.md
  SOURCES.md
```

To change the school facts, menus and notices, edit `src/data/school.js`. Portal demo fields and sample records are in `src/data/portal.js`; replace the functions in `src/services/storage.js` with an API client when connecting a real backend. CSS variables are defined in `src/styles/global.css`. Official logo file: `public/images/school-logo.webp`.

To reset the demonstration, clear this site's localStorage entries beginning with `bhawani-demo-v1:` using browser Developer Tools.

## Before public launch

Obtain school approval for school information, logo usage, current contact details, programme eligibility, official notice dates, faculty details and image publication (including rights and consent where applicable). The listed school domain returned an error during research, so no principal name, email, office hours or official current admissions dates were fabricated. The supplied logo is a low-resolution image; a higher-resolution original is recommended. The English/Nepali switch covers navigation and the homepage introduction, not every page. The demonstration isn't connected to a backend, payments or actual school accounts.
