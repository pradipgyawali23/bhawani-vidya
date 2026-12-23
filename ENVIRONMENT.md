# School environment setup

Open the Production directory in VS Code. Local backend and frontend files are already configured on the original workstation. Do not overwrite them. The root .env.local belongs to the Vercel CLI and is not an application configuration file.

## Local PowerShell

For a fresh checkout only, copy missing templates.

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Set DATABASE_URL to the PostgreSQL connection URI for the development database, with URL-encoded credentials. Generate JWT_SECRET_KEY privately with a password manager or Python secrets.token_urlsafe(48). Leave ADMIN_KEY empty unless you need the development-only login. The existing workstation reuses its original .local keys and runs its existing Windows PostgreSQL cluster on demand with START_LOCAL_POSTGRES=1. Keep .local private. For external PostgreSQL use 0. The release runner uses the isolated Windows cluster and local-settings.json, independent of the app database.

Run in separate terminals from Production with the installed dependencies.

```powershell
.\backend\venv\Scripts\python.exe run.py
```

```powershell
Set-Location frontend
npm.cmd run dev
```

Open http://127.0.0.1:5175 and check /api/health there. The backend listens on http://127.0.0.1:8035. Keep PORT aligned with BACKEND_URL and VITE_API_BASE_URL. Keep SCHOOL_FRONTEND_PORT aligned with FRONTEND_URL and CORS_ORIGINS. Restart both processes after editing. The optional SCHOOL_PORT launcher override still takes priority. The VS Code build task can also serve the compiled website from FastAPI locally.

## Vercel

Use two projects. Set the following in Settings > Environment Variables for each intended target, then redeploy the backend followed by the frontend. Use independent preview credentials and a separate preview database. Do not upload local env files or copy the CLI token. Use stable HTTPS aliases without paths or trailing slashes.

**Backend project** (root backend)

- ENVIRONMENT=production
- DATABASE_URL from your hosted PostgreSQL provider with TLS enabled
- JWT_SECRET_KEY generated independently for production, shared by all backend instances
- JWT_ALGORITHM=HS256 and ACCESS_TOKEN_EXPIRE_MINUTES=480 (1 through 10080)
- FRONTEND_URL=https://school.example.org
- CORS_ORIGINS=https://school.example.org (comma-separated exact HTTPS origins, including FRONTEND_URL)
- BACKEND_URL=https://api.school.example.org
- Optional SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM and SCHOOL_ALERT_EMAIL for mail
- Omit ADMIN_KEY, START_LOCAL_POSTGRES, PG_BIN, HOST and PORT. Vercel manages networking.

**Frontend project** (root frontend, Vite)

- VITE_APP_NAME=Shree Bhawani Vidyapeeth Secondary School
- VITE_APP_ENV=production (preview for preview deployments)
- VITE_API_BASE_URL=https://api.school.example.org (the backend origin without /api)

Replace the example domains. Vite and middleware.ts proxy /api and /rss.xml so login cookies, uploads and links remain same-origin. A standalone dist upload to another host requires equivalent reverse proxy rules. Check /api/health on both hosts, then sign in and out on the frontend. A local build alone does not validate Vercel routing.

## Migration and security

Previously the frontend used SCHOOL_BACKEND_PORT and a fixed Vercel destination. Use VITE_API_BASE_URL instead. The backend used local key files, SESSION_SECRET and PUBLIC_URL. JWT_SECRET_KEY and FRONTEND_URL now take priority with legacy names supported as fallbacks. Changing the signing key invalidates existing JWTs. The app reads backend/.env only in local development without overriding process variables. Vite reads frontend settings. Treat every VITE_ value as public.

Commit only templates. Never force-add ignored settings or database archives. If a secret entered Git history, logs or a browser build, revoke or rotate it at the provider, update the backend and redeploy. Removing a file does not invalidate its contents.
