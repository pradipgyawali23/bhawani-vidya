# Production - Shree Bhawani Vidyapeeth Secondary School

This local workspace is for production development. Keep demo data out of the working database. Run tests with release_checks.py on port 8016, one workspace at a time.

Local Windows development project. Open this folder in VS Code. The website runs at http://127.0.0.1:8035 and API documentation at http://127.0.0.1:8035/docs.

## Run

Use Python 3.13, Node 22.16 or later and PostgreSQL 18. On a new checkout run these commands in the project root.

```powershell
python -m venv backend/venv
backend/venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/venv/Scripts/python.exe run.py
```

After installation Ctrl+Shift+B runs the default VS Code task to build and start. If the server is already running, rebuild only. For React hot reload run npm.cmd --prefix frontend run dev in another terminal while FastAPI runs.

The launcher creates a separate PostgreSQL cluster inside .local/postgres on 127.0.0.1 port 55441. PG_BIN overrides the PostgreSQL bin directory. DATABASE_URL selects an existing, dedicated empty database instead. The schema is initialized on startup. Keep .local private and out of source control. Back up data before replacing the project.

Open the [staff portal](http://127.0.0.1:8035/admin). For local development, use the key in `.local/admin.key` or the configured `ADMIN_KEY`. Select **Users** to add named administrator and editor accounts, then choose **Use staff email** at sign-in. A signed, HTTP-only cookie keeps the session for up to eight hours. Sign out on shared devices. Production disables the local key.

Public forms write to PostgreSQL. Email delivery requires an explicit SMTP configuration. Core pages live in `frontend/src/Core.jsx`, staff tools in `frontend/src/admin` and translations in `frontend/src/en.json` and `ne.json`.

See the [staff guide](docs/staff-guide.md), [release checks](docs/verification.md), [deployment guide](docs/deployment.md) and [handover checklist](docs/handover.md).

Stop a foreground server with Ctrl+C. For the initial background launch, check the PID in .local/web.log against the listener on port 8035 before stopping that process. To stop the isolated database after the app exits, use the following command.

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" -D .local/postgres stop
```

Run python smoke.py against the local development instance with the default key. It briefly publishes a test notice and checks inbox access, submissions, attachments and cleanup.

## Evidence and scope

- [Department of Education, 2076 directory](https://www.doe.gov.np/assets/uploads/files/094e44803cff92f49923bea8ff25b2bd.pdf#page=141) lists school 440240005 in Khanigaun, Phalewas Ward 5.
- [Edusanjal](https://edusanjal.com/school/bhawani-bidya-pith-higher-secondary/) supplies history, 2081/82 enrolment, 067-420545 and three streams.
- [CollegeNP](https://www.collegenp.com/school/bhawani-vidyapeeth-secondary-school-parbat) lists only Management and Education and a different phone. It supplied the [emblem](https://www.collegenp.com/uploads/2020/11/Bhawani-Vidyapeeth-Secondary-School-Parbat.png) and [assembly photograph](https://www.collegenp.com/uploads/2025/06/bhawani-vidyapeeth-secondary-school-parbat-assembly.png).
- [Kalika](https://kalikaschoolbtl.edu.np/) inspired the public sections. Its internal systems were unavailable. This is an independent design and implementation. No school announcements, job vacancies or deadlines were invented.

## Before public deployment

Confirm school details, publication rights, photo consent, applicant data retention and file scanning procedures. Configure the production environment, HTTPS, the school mail account, encrypted off-site backups and monitoring. Provision a named administrator with `python -m backend.create_admin` and hide demo content. Store secrets outside the repository. The development database and private uploads must remain private.

## Phase 1 review

From the running local site, open Home, About us, Academics and Contact. The calendar is available on Academics and at http://127.0.0.1:8035/#Calendar. Use calendar days to narrow the list, select a day again to reset, or use the month arrows. School dates use Nepal time and AD dates.

Staff login opens the publishing form. Edit existing entries for corrections. For single-value sections the newest created entry takes precedence, and deleting it reveals the previous version.

- Welcome uses the title and description. Vision and Mission use the description. Principal message uses the title for the signer and description for the approved text. When demo content is hidden, missing school statements direct visitors to the office for confirmed details.
- School email uses the title for a verified office address. Staff and Committee use the title for the name, description for role or subjects and an optional image URL.
- Event, Exam, Holiday and Term date require a date. Past dates stay on the calendar. The homepage lists the next five school dates and five latest notices, with pinned items first.
- Calendar PDF uses a document URL and a title. No official dates or PDF have been assumed.

Run node frontend/tests/phase1.mjs from the project root with the development server, Chrome and Edge installed. Tests temporarily publish synthetic entries and remove them. They check navigation, publishing, filtering, mobile layouts, draft replacement and a contact submission. They block external requests, including map tiles. Verify the campus pin, phone, approved statements, dates and subject availability with the school before launch.


### Phase 1 configuration and review

- Run npm.cmd --prefix frontend run lint and npm.cmd --prefix frontend run build. The build generates three campus WebP sizes. Local development reads OS environment variables as listed in .env.example. The optional python -m backend.seed command adds a starter welcome record only when absent.
- Select नेपाली or English in the top bar. The selected language stays on this device. Staff may supply optional Nepali title and body text. English content is the fallback. The staff interface is in English.
- Notices can be pinned or assigned categories. Results uses Result and Exam routines uses Exam. Home displays five notices with pinned items first. Add Banner records with a title for alternative text and an image URL for up to four additional approved campus photos.
- Set School phone, School email and Office hours in the title field. Use Social link for each network. For History, Education subjects and Management subjects enter approved details in the description. Staff entries accept a level, a name, an optional portrait and a description for designation and subject.
- School review still needed for original emblem and photos, school colours, historical record, statements, contacts, office hours, map pin, staff and committee, subjects, calendar and social links. Use only approved photos. The default logo is blue. Navy and gold are provisional.
- Review at http://127.0.0.1:8035/ on this computer. No remote hosting or school sign-off is implied. The project uses React, FastAPI and PostgreSQL per the direct request. The master prompt and proposal still describe MERN.

## Phase 2 review

Start the app as above. Schema additions run on startup. Run the following from the project root to enable the optional showcase in a local development database.

```powershell
python -m backend.demo
```

The command adds 14 tagged examples when there are no demo rows. These include six notices, three events, two news articles, three photo albums and four attached PDF documents. Relative dates are set when first seeded. The banner advances every six seconds and respects reduced motion. The demo also fills some empty profile sections with sample text. Public pages with examples show one “Includes sample content” note in the header. The staff portal identifies individual sample entries.

Staff can choose **Hide demo content** or **Show demo content** in the staff portal. From a terminal, use `python -m backend.demo --hide` to hide the examples or `python -m backend.demo --remove` to permanently delete the tagged rows and their media. Editing a demo entry does not convert it to an official publication. Create a fresh post for real content. Remove the demo before launch.

### Staff publishing

1. Sign into [Staff login](http://127.0.0.1:8035/#Admin). Choose Notices, News, Event, Gallery or Downloads. Add the title and text. Optionally add a Nepali translation. Select Result or Exam to populate the matching shortcut.
2. Add files of up to 5 MB each, up to 24 per post. For a photo, enter alternative text. Add a caption or source and use the arrow buttons to change the order. The first photo is the album cover. PDFs uploaded directly get preview and download controls. Third-party URLs open as links.
3. Save as draft, schedule a future Nepal time or publish now. Event date is the day of the event, independent of publication. Scheduled items become visible on the first request after the chosen time. A public page already open needs a refresh. New badges last seven Nepal calendar days, including the publication day.
4. Check [Notices](http://127.0.0.1:8035/#Notices), [News](http://127.0.0.1:8035/#News), [Gallery](http://127.0.0.1:8035/#Gallery) and [Downloads](http://127.0.0.1:8035/#Downloads). Notice detail opens and requested downloads count as interactions, not unique visitors. The [RSS feed](http://127.0.0.1:8035/rss.xml) excludes sample, draft and future records. Configure PUBLIC_URL for canonical feed links at deployment. Local links only work on this computer.

Post metadata and binary media are stored together in PostgreSQL. Unattached uploads are private and collected on subsequent uploads after 24 hours. JPG, PNG and WebP files are decoded and re-encoded in three sizes. PDF structure is checked and encrypted files are rejected. The browser loads PDF.js only on demand. These checks do not replace malware scanning. Deleting a post moves it and its files into a private 30-day bin. Removing an attachment during editing is immediate.

Additional local demo archive photos come from [Radio Parbat](https://radioparbat.blogspot.com/2016/08/blog-post_8.html) and [Lokatantra Online](https://www.lokatantraonline.com/2024/03/28742/). Calendar conversion uses nepali-datetime with Nepal local dates. The Jan 14, 2027 check uses [Hamro Patro](https://www.hamropatro.com/calendar/2083/9). Calendar dates outside the converter's range retain AD only.

## Phase 3 staff administration

- The staff portal includes a dashboard, editor, inbox, accounts, settings, recent activity and a 30-day bin. Editors can publish, restore and manage enquiries. Account changes, metadata settings and the demo switch require administrator access.
- The admission form collects the student, parent or guardian, phone, optional email, grade and question. Career and admission forms accept optional PDFs up to 5 MB. Only staff can open these files. The database retains old attachments.
- The login API uses bcrypt, signed sessions with database revocation and same-origin checks. Local HTTP supports development. The production service requires an HTTPS origin and a session secret. Contact and admission forms have a honeypot and a request limit.
- Staff can record private notes and enquiry status. Configure SMTP for school alerts and direct replies. Without that configuration, enquiries still appear in the inbox. The system does not mark an unsuccessful email as sent.
- Enquiries and posts can be restored within 30 days. The server purges expired entries at startup and hourly. The activity view lists the latest 250 actions.

## Phase 4 release preparation

Use the [deployment instructions](docs/deployment.md) and templates in `deploy/` for a Linux target with systemd, Nginx and PostgreSQL. Start a manual snapshot with `python -m backend.backup`. The snapshot contains database records and uploads. For a health check from Windows PowerShell use the following lines.

```powershell
$env:PUBLIC_URL="http://127.0.0.1:8035"
python -m backend.monitor
```

### Verification

Run tests on a separate local database with the demo enabled and SMTP disabled. The smoke, publishing and browser suites create synthetic records. Deleted examples go into the test bin. The office API test creates a temporary schema, simulates mail delivery and removes the schema when finished. Use the local development key. Set `SCHOOL_TEST_URL` to point scripts at a test server instead of port 8035.

```powershell
python -m backend.test_office
python smoke.py
python -m backend.test_publishing
node frontend/tests/editor.mjs
node frontend/tests/phase1.mjs
node frontend/tests/phase2.mjs
node frontend/tests/budget.mjs
```

For the office browser test run `python run.py` with a separate empty development database in `DATABASE_URL`, `SCHOOL_PORT=8016`, the local key, and SMTP disabled. Enable demo posts in that database. Use `$env:SCHOOL_TEST_URL="http://127.0.0.1:8016"` in the testing terminal. Run `node frontend/tests/office.mjs` to exercise the workflow with synthetic enquiries and a temporary test account. Only capture training screenshots from a database containing exclusively synthetic data. Use `SCHOOL_BROWSER=msedge` to repeat it in Edge.

The compatibility script uses Playwright Firefox and WebKit. Set `$env:PLAYWRIGHT_BROWSERS_PATH=(Join-Path (Get-Location) ".local/qa/browsers")`, then run `node frontend/node_modules/playwright-core/cli.js install firefox webkit` and `node frontend/tests/compatibility.mjs`.

## Repeatable release checks

Use the project root in VS Code. Install the requirements in the local Python environment and build the frontend. Run the development site once to initialize local PostgreSQL and the local key. The Windows test tasks use the interpreter in backend/venv.

```powershell
npm.cmd install --prefix .local/qa --no-save axe-core
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) ".local/qa/browsers"
node frontend/node_modules/playwright-core/cli.js install firefox webkit
backend/venv/Scripts/python.exe release_checks.py
backend/venv/Scripts/python.exe -m backend.restore_check
```

Use **Terminal → Run Task → Check school release** to rebuild and run the isolated suite. Chrome and Edge must be installed. Port 8016 must be free. The runner uses a new local schema with synthetic data and outgoing email disabled. It removes that schema after testing. To repeat selected tests, pass names such as `production office accessibility webkit` to the runner. **Verify local backup** creates a new private archive, restores into a temporary database and compares records. Run it after tests finish while edits are paused. Keep the printed archive path and checksum private.

On the intended production host with the service environment loaded, run `python -m backend.readiness`. Review each open result using [the release checklist](docs/handover.md). This read-only check does not send a message, publish content or provision infrastructure.

## Handover archive

Run `backend/venv/Scripts/python.exe package_source.py` to create the source archive in `.local/handover`. It includes the frontend source, dependency manifests, backend, test scripts, demo assets, deployment templates and staff documentation. The application must be built after extraction. The ZIP contains a per-file SHA-256 manifest and excludes local credentials, the database, logs, virtual environments and installed dependencies. Keep the verified database archive in a separate protected location. Review content and media rights before transferring the source to the school.
