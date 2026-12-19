# Deployment and recovery

These are deployment templates for Linux. The Windows development site already runs with Python, FastAPI, React and PostgreSQL. No external domain, certificate, mail account or server is provisioned by building the site.

## Prepare the host

1. Obtain the school's approved domain and access to a dedicated server. Confirm DNS, email routing, publishing permission and an encrypted backup destination. Limit ingress to HTTPS, HTTP for redirects and certificate checks, and restricted administrative access.
2. Install supported Python 3.13, Node 22, PostgreSQL with matching client tools, Nginx and an ACME client. Use a dedicated service account named `school` without interactive login. Create a dedicated non-superuser database owner with a private password, then an empty database for that owner. PostgreSQL should accept only the intended local connections.
3. Deploy the application source and lockfiles to `/srv/school`. Exclude the developer's `.local`, credentials, private backups, samples and test database. As a deployment user, run the following from that directory.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run lint
npm --prefix frontend run build
```

4. Create a root-owned `/etc/school.env`, mode 0600. Set `ENVIRONMENT=production`, `DATABASE_URL`, `PUBLIC_URL` with the exact HTTPS origin and `SESSION_SECRET` from a password manager. Generate at least 32 random bytes. Keep this secret stable across restarts. Do not set the local administrator key. The development launcher reads environment variables, the Linux service loads this file.
5. Set `SMTP_HOST`, `SMTP_PORT` (587 with STARTTLS or 465 with implicit TLS), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` and `SCHOOL_ALERT_EMAIL` only when authorized. No mail is sent without a configured host and sender. Alerts include the category and inbox reference. They omit student names and documents. Obtain approval for a controlled delivery test. Check the received email, school inbox and failed mail path.
6. Run the initial account command with the service environment. It prompts privately for a password. Use a named school administrator. Keep the database and service credentials out of the shell history.

```sh
sudo systemd-run --pty --wait --collect --uid=school --working-directory=/srv/school -p EnvironmentFile=/etc/school.env /srv/school/.venv/bin/python -m backend.create_admin
```

## Web service and TLS

Replace every occurrence of `school.example.org` in a private copy of [the Nginx template](../deploy/nginx.conf). Obtain a valid certificate for the name before enabling its TLS block. For webroot validation use just the port 80 block first, create `/var/www/acme`, test Nginx and request the certificate with the school's ACME account. Confirm automatic renewal and reload after renewal.

Install the service and timer files from [deploy](../deploy) under `/etc/systemd/system/`. Install the completed Nginx configuration in the server's enabled configuration directory. Keep Uvicorn on loopback. Nginx overwrites forwarded IP and protocol headers, limits request bodies to 6 MB and terminates TLS. The application checks upload size separately. Use the service manager to supervise FastAPI.

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now school.service
sudo nginx -t
sudo systemctl reload nginx
sudo systemctl start school-health.service
sudo systemctl enable --now school-health.timer
sudo journalctl -u school.service -u school-health.service --since today
```

Inspect `/api/health`, `/admin`, the home page, the RSS feed and a real approved download. Verify sign-out and role permissions. Production requires HTTPS cookies and disables the local key. Configure a separate external uptime probe and alert contact. The scheduled check alone cannot detect a powered-off server. Review journal failures, database growth and available disk space.

## Backup

A PostgreSQL custom archive contains the school records, attached media, private applications, account hashes and activity history. It excludes session rows and rate-limit counters. Treat every archive as confidential. Store it on encrypted storage and restrict access. Check school policy on expired records and backup retention.

The service runs daily at 02:15 Nepal time. Each run validates the archive catalogue before rotating the script's own archives older than 14 days. For a separate encrypted copy, install restic, provision an approved repository and set `RESTIC_REPOSITORY`, `RESTIC_PASSWORD_FILE` and destination credentials in a restricted `/etc/school-backup.env`. Ensure the service user can read the password file. Verify the destination and agree a remote snapshot retention policy. The optional off-site task copies archives and never prunes remote snapshots automatically. Until configured the timer creates local snapshots only.

```sh
sudo systemctl start school-backup.service
sudo systemctl enable --now school-backup.timer
sudo systemctl list-timers 'school-*'
sudo journalctl -u school-backup.service --since today
```

For a local Windows snapshot from VS Code, run `python -m backend.backup`. The launcher uses the local development database by default. Keep archives out of Git.

## Restore drill and rollback

Restore to an empty, separate database. Use the approved database owner and a protected password file. Disable outgoing mail and keep the review server off public interfaces. With the appropriate PostgreSQL connection environment, run the following commands using the selected archive.

```sh
pg_restore --list "$ARCHIVE"
createdb school_restore_check
pg_restore --no-owner --no-acl --exit-on-error --dbname school_restore_check "$ARCHIVE"
psql -d school_restore_check -c 'SELECT count(*) FROM posts'
psql -d school_restore_check -c 'SELECT count(*) FROM media'
```

Compare counts to the snapshot. Check a sample image, PDF, draft, private enquiry and user access in the restored environment. Record the archive name, checksum, operator, time and result. Before a release, retain the previous application build and a verified archive. If rollback is needed, stop incoming writes, reconcile newer records, select the last compatible build and the verified recovery database, then repeat the checks before directing visitors back. Never overwrite the only live database during a drill.

## Before opening to the public

Use [the handover checklist](handover.md) for school content approval, attachment scanning, real-device testing, support contacts, training and sign-off. Review the actual host, TLS, mail and off-site recovery before treating this deployment as ready.

## Final checks on the intended host

After the initial database setup and named administrator creation, run the read-only review with the same service environment.

```sh
sudo systemd-run --wait --pipe --collect --uid=school --working-directory=/srv/school -p EnvironmentFile=/etc/school.env /srv/school/.venv/bin/python -m backend.readiness
```

Each open item needs a decision before launch. The checker looks for published records, an active administrator, a build and relevant configuration. It cannot authenticate a domain owner, check consent, verify email receipt, or confirm that profile links are official. Record those checks in the handover sheet. Keep the preview database separate from production. Use a new database for hosting and transfer approved content only.
