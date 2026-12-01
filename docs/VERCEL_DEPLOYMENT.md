# Deploy ServiceHub frontend and backend to Vercel

This repository can be deployed as two Vercel projects from the same GitHub repository: one Next.js project rooted at `frontend/`, and one FastAPI project rooted at `backend/`. Use a managed PostgreSQL database; the Docker Compose database is for local development.

Vercel's Python runtime supports FastAPI/ASGI apps and detects the `app` instance in `app/main.py`. See Vercel's [FastAPI deployment guide](https://vercel.com/docs/frameworks/backend/fastapi) and [Python runtime docs](https://vercel.com/docs/functions/runtimes/python).

## 1. Provision PostgreSQL

Create a managed PostgreSQL database (for example, Neon, Supabase, or another PostgreSQL provider). Use a pooled connection URL if the provider offers one, since Vercel functions can scale across instances. The URL must use the SQLAlchemy psycopg driver format:

```text
postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
```

Confirm the database provider allows connections from Vercel. Do not use the local Docker database URL in a deployed project.

## 2. Deploy the FastAPI backend

1. In Vercel, add a project and import this GitHub repository.
2. Set **Root Directory** to `backend`.
3. Use the FastAPI/Python framework preset detected by Vercel. The app entrypoint is `app/main.py`; dependencies are in `requirements.txt`.
4. Use Python 3.12 (supported by the project dependencies). Do not set a custom build command unless needed by your Vercel project.
5. Add these environment variables for **Production**, **Preview**, and **Development** as appropriate:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Managed PostgreSQL connection string using `postgresql+psycopg://` |
   | `JWT_SECRET_KEY` | Unique, cryptographically random secret; do not use the example or Docker development secret |
   | `JWT_ALGORITHM` | `HS256` |
   | `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` (or your chosen access-token lifetime) |
   | `REFRESH_TOKEN_EXPIRE_DAYS` | `30` |
   | `REFRESH_COOKIE_SECURE` | `true` |
   | `REFRESH_COOKIE_SAMESITE` | `none` for separately hosted Vercel domains; see cookie guidance below |
   | `CORS_ORIGINS` | Exact comma-separated frontend origins, without a trailing slash |

   Generate a secret locally, for example with `python -c 'import secrets; print(secrets.token_urlsafe(48))'`, and enter it directly in Vercel's environment-variable UI.

6. Deploy the backend and note the production URL, e.g. `https://servicehub-api.vercel.app`.

### Run the database migration

Run the migration once for the production database before using the deployed API. Install backend dependencies locally and load the backend project's production environment variables with the Vercel CLI:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
npx vercel@latest link
npx vercel@latest env pull .env.production
set -a
source .env.production
set +a
.venv/bin/alembic upgrade head
```

The root `.gitignore` excludes `.env.production`; never commit pulled Vercel environment files. Repeat `alembic upgrade head` as a release step whenever new migrations are introduced. Do not run demo seeding in production unless you deliberately want the public demo accounts and sample data.

Create a production admin explicitly using the [admin creation command](../backend/app/core/create_admin.py), with a unique strong password and the production environment loaded.

Verify:

```text
https://<backend-domain>/health
https://<backend-domain>/docs
```

## 3. Deploy the Next.js frontend

1. Add a second Vercel project using the same GitHub repository.
2. Set **Root Directory** to `frontend` and framework preset to **Next.js**.
3. Add `NEXT_PUBLIC_API_URL` for each environment. Set it to the backend origin only, e.g. `https://servicehub-api.vercel.app` (no trailing slash).
4. Deploy. `NEXT_PUBLIC_API_URL` is embedded during the frontend build, so redeploy after changing it.
5. Copy the frontend's production origin, e.g. `https://servicehub.vercel.app`, into the backend's `CORS_ORIGINS`, then redeploy the backend.

The frontend requests the API with credentials so the refresh cookie is sent; the backend CORS configuration already allows credentials and explicit origins. Add each Preview origin that should be able to access the API to `CORS_ORIGINS` and redeploy the backend.

## 4. Refresh-cookie and domain configuration

For separate `*.vercel.app` frontend/backend hostnames, configure `REFRESH_COOKIE_SECURE=true` and `REFRESH_COOKIE_SAMESITE=none`. Browsers increasingly restrict third-party cookies, so a custom domain with frontend and API subdomains under the same registrable domain (for example, `app.example.com` and `api.example.com`) is recommended. In that same-site setup, `REFRESH_COOKIE_SAMESITE=lax` may be used, while `REFRESH_COOKIE_SECURE` remains `true`.

The refresh endpoint validates the `Origin` against `CORS_ORIGINS`. Use the exact frontend origin (scheme + host + optional port), not a wildcard.

## 5. WebSocket status updates on Vercel

Vercel Functions support WebSockets on Fluid Compute; see Vercel's [WebSocket guide](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections). The frontend derives the WebSocket URL from `NEXT_PUBLIC_API_URL` and reconnects after function timeouts.

**Important scaling limitation:** the current booking event manager is in-process memory. Vercel may route a WebSocket and a later booking-status HTTP request to different function instances, so cross-instance notifications are not reliable. For production-grade live updates on Vercel, replace the in-memory manager with shared pub/sub (or another shared event transport) before claiming realtime delivery. Until then, the REST API remains functional; reliable WebSocket delivery is not guaranteed in a serverless deployment.

## 6. Final smoke checks

- Open the frontend production URL and sign in with an administrator created for production.
- Check the API at `/health` and `/docs`.
- Verify customer registration/login, service listing, booking creation, and admin booking status changes.
- Confirm the browser accepts the refresh cookie and can call `/api/v1/auth/refresh`.
- Check Vercel function logs for database connection, CORS, or migration errors.
- Do not use the checked-in demo credentials on a public deployment.
