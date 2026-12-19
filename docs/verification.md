# Local release checks

Review date 15 December 2026. Release checks used a temporary local PostgreSQL schema with 14 demonstration posts and 15 media entries. Staff workflows used synthetic submissions and accounts. No test email left the machine.

## Functional checks

| Requirements | Result and scope |
| --- | --- |
| FR-01 to FR-03 | Home, slideshow, school profile, staff filter, academic pages, school calendar, language switch and published content were exercised locally. Confirm school statements and calendar dates with the office. |
| FR-04, FR-05 | Contact submission and responsive layout passed. Browser tests block external map requests. Verify the map location with the school. |
| FR-06 to FR-09 | Search, categories, PDF preview, media access, events, news and gallery browser flows passed. |
| FR-10, FR-11 | Admission form and guardian fields passed. Staff editing and public staff cards were checked using sample records. |
| FR-12 | Named sign-in, session cookie, logout, user deactivation, role checks, request limits and origin rejection passed locally. |
| FR-13 to FR-15 | Post editing, previews, draft album upload, reordering, scheduling and public visibility passed. |
| FR-16 | Inbox search, private notes, status, attachment protection, deletion, recovery and reply handling checked. SMTP success and failure were simulated. |
| FR-17 | Administrator and editor access tested in the API and staff portal. Editors could not access account management or change site metadata. |
| FR-18 | School alert creation, limited alert content and delivery with a test double passed. Actual mailbox delivery needs SMTP configuration and authorization. |
| FR-19 to FR-21 | Public language toggle, date conversion, Nepal midnight, category filters, drafts and delayed publication passed locally. Staff tools use English. |
| FR-22 | Verified restore and automatic expiry for a backdated post, including media removal. Reviewed activity records. |
| FR-23 | View and download increments appeared on the staff dashboard. Counts are interactions. No visitor tracking cookie is required. |
| FR-24 | Local RSS excludes draft and sample content. Share controls were exercised without publishing to external networks. |

## Quality and release evidence

| Requirement | Result and remaining work |
| --- | --- |
| NF-01 | Local Lighthouse mobile homepage run scored 93 performance, 100 accessibility, 100 best practices and 100 SEO. Largest contentful paint measured 2.9 s. Ten cold mobile page checks were below 1 MB, with 475,521 bytes on Home and 671,933 bytes on News in the latest budget run. Map tiles and on-demand PDF rendering are excluded. Repeat on the hosted network. |
| NF-02 | Automated checks cover role restrictions, session revocation, file visibility, limits and validation. Check TLS and the server configuration after deployment. A separate production-mode test checked HTTPS cookie flags, named sign-in, logout and disabled local keys in process. Review malware scanning before taking real applications. |
| NF-03 | A local PostgreSQL archive was restored to a separate database. Applying the schema twice preserved the 14 visible examples. The final archive restored with matching post titles and media checksums across all three sizes. Session data was excluded. Host scheduling, off-site restore and measured uptime remain open. |
| NF-04 | Browser automation completed draft, preview, upload, inbox and restore workflows. A staff member must perform the timed exercise in the training plan. |
| NF-05 | Chrome and Edge passed desktop and phone-width workflows. Playwright WebKit 27.2 passed public navigation, language and slideshow checks. WebKit passed repeated runs after one initial timeout on Notices. Playwright Firefox 162 was reinstalled and timed out on initial navigation to the local test server with and without request interception. A separate preview check received the document but timed out waiting for the slideshow. Firefox remains unverified. Physical Android and Safari device checks remain open. |
| NF-06 | Python compile and lint, frontend lint, Vite build, API tests and local documentation completed. School repository transfer remains open. |
| NF-07 | The latest automated axe run flagged no violations in 18 screens using WCAG 2 A, AA, 2.1 A and AA rules. Complete a manual screen-reader, focus, zoom and keyboard review before sign-off. |
| NF-08 | Tested signed-out access and staff-only inbox and file retrieval. Agree on data retention, backup access and school privacy procedures before collecting real information. |

The measured figures describe one local run. An automated check cannot certify live availability, accessibility conformance, school acceptance or mail delivery. Use the [handover checklist](handover.md) to record those outcomes.


## Final local run after mobile and social updates

| Area | Result |
| --- | --- |
| Public website | Chrome and Edge passed the core navigation tests at 320, 390, 768, 1024, 1152 and 1440 pixels, including the Nepali language pass. Publication checks passed for both browsers, including the seven sharing links, PDF preview, download and gallery. |
| Staff portal | Chrome and Edge passed dashboard, inbox, content, bin, activity, settings and account workflows at 320, 390, 768 and 1280 pixels. The editor test passed for album uploads, reordering and protected thumbnails. |
| API and services | The health monitor, office integration tests, smoke tests, publishing tests and in-process production settings tests passed. Live SMTP was disabled. Production checks included the absence of API documentation, a named account, cookie attributes, sign-out and administrator access. |
| Accessibility | The automated checks covered 16 site views, the open mobile menu and the API reference at 360 pixels. Keyboard opening and dismissal of the menu returned focus to its trigger. A manual review is outstanding. |
| Recovery | The local drill created a new archive, restored it into a separate database, applied the schema twice and compared 14 post records, 15 media records and their image variants, zero submissions and one account. The restored session table was empty. A locally verified archive does not demonstrate off-site recovery. |

## Open launch decisions

The local preview reported 13 open items. Production mode, an approved HTTPS origin, removal of the development key, SMTP configuration, disabling the demo and an active named administrator belong on the deployment target. The remaining seven items are published phone, email, office hours, history, principal message, staff and social links. Leave the preview intact until the school approves the published material. The [handover checklist](handover.md) also covers the school-owned repository, physical device review, staff training and acceptance.
