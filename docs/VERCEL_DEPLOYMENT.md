# Deploy ServiceHub with Supabase and Vercel

This repository is deployed as two Vercel projects connected to the same Git repository:

- `frontend/`: Next.js web app
- `backend/`: FastAPI API

Supabase hosts PostgreSQL. The backend connects to PostgreSQL directly through Supabase's transaction pooler; it does not use Supabase Auth or the Supabase Data API.

## 1. Create the Supabase database

1. Create a Supabase project and save its database password in a password manager.
2. In the Supabase dashboard, open **Connect** and choose **Transaction pooler**. This mode is intended for serverless runtimes that create short-lived connections.
3. Use the displayed host, username, port, and database name. Convert the URL scheme to SQLAlchemy's psycopg form:

   ```text
   postgresql+psycopg://USER:PASSWORD@POOLER_HOST:6543/postgres?sslmode=require
   ```

   Use the actual values from Supabase; do not copy this placeholder. URL-encode reserved characters in the password.
4. The backend configures a one-connection SQLAlchemy pool and disables psycopg prepared statements for compatibility with the shared transaction pooler.

For Alembic migrations, use Supabase's **direct connection** or **session pooler**, not the transaction-pooler URL. The direct connection may require IPv6; the session pooler is the alternative when the migration machine cannot reach IPv6. Keep the migration URL private and never put it in the frontend.

## 2. Create and configure the Vercel backend project

1. Import the repository in Vercel.
2. Set **Root Directory** to `backend`.
3. Let Vercel detect the Python/FastAPI app. It discovers `app/main.py` and the exported FastAPI instance named `app`; dependencies are listed in `requirements.txt`.
4. The checked-in `.python-version` selects Python 3.12. `vercel.json` sets a 300-second function maximum duration, which also bounds WebSocket connections.
5. Add these environment variables to the backend Vercel project:

   | Variable | Production value |
   |---|---|
   | `DATABASE_URL` | Supabase transaction-pooler URL in psycopg format, with `sslmode=require` |
   | `JWT_SECRET_KEY` | A unique, randomly generated secret |
   | `JWT_ALGORITHM` | `HS256` |
   | `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` |
   | `REFRESH_TOKEN_EXPIRE_DAYS` | `30` |
   | `REFRESH_COOKIE_SECURE` | `true` |
   | `REFRESH_COOKIE_SAMESITE` | `lax` when using same-site custom subdomains; otherwise see cookie guidance below |
   | `CORS_ORIGINS` | Exact frontend origin, such as `https://app.example.com` |

   Store secrets using Vercel's environment-variable UI or CLI; never commit them or paste them into source files. Configure Preview and Development separately. Do not use the Docker Compose credentials or the development JWT fallback.
6. Deploy and note the backend origin, for example `https://api.example.com`.

## 3. Run production migrations and create an administrator

Run migrations from a trusted local machine with backend dependencies installed and a private direct/session-pooler database URL:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/alembic upgrade head
```

Provide the migration `DATABASE_URL` through your local environment or an ignored `.env.production` file. If using that file, load it into the shell before running Alembic:

```bash
set -a
source .env.production
set +a
.venv/bin/alembic upgrade head
```

Do not replace the Vercel runtime's transaction-pooler URL with the direct migration URL.

Create a production admin explicitly using the [admin creation command](../backend/app/core/create_admin.py), connected to the same database. Do **not** run the demo seed script in production; it creates public demo credentials and sample records.

Verify the API is live:

```text
https://<backend-origin>/health
https://<backend-origin>/docs
```

## 4. Create and configure the Vercel frontend project

1. Import the same repository again as a second Vercel project.
2. Set **Root Directory** to `frontend` and use the Next.js framework preset.
3. Set `NEXT_PUBLIC_API_URL` to the backend **origin only**, with no trailing slash or `/api/v1` suffix. For example:

   ```text
   https://api.example.com
   ```

   This value is embedded during the frontend build, so redeploy after changing it.
4. Deploy and note the frontend origin.
5. Add that exact origin to the backend's `CORS_ORIGINS`, then redeploy the backend. For multiple allowed origins, use a comma-separated list. Do not use `*` with credentialed requests.

Vercel may create a deployment for each project on a repository change. Configure Preview origins deliberately; arbitrary preview hostnames should not be broadly allowed in production.

## 5. Domains and refresh cookies

The browser sends the access token in the `Authorization` header and uses credentials for the HttpOnly refresh cookie. The backend must allow the exact frontend origin and credentials.

Recommended production domains:

```text
Frontend: https://app.example.com
Backend:  https://api.example.com
```

These are separate origins for CORS but are same-site under the same registrable domain, so use `REFRESH_COOKIE_SECURE=true` and usually `REFRESH_COOKIE_SAMESITE=lax`.

Using unrelated domains may require `REFRESH_COOKIE_SAMESITE=none` and `Secure`; browser third-party-cookie restrictions can still block refresh cookies. Prefer custom subdomains over separate `*.vercel.app` domains for production sessions. The refresh endpoint also checks the request `Origin` against `CORS_ORIGINS`.

## 6. Realtime notifications

Vercel supports WebSockets for Python ASGI applications, including FastAPI. Connections are pinned to one function instance and close when the function reaches its maximum duration; the frontend reconnects after a close.

The backend's current `BookingEventManager` stores sockets in process memory. If the customer's WebSocket and the admin's status-update request are handled by different function instances, the status event cannot reach that customer. Vercel's WebSocket support enables the connection; it does not share Python process memory across instances.

The current deployment can use WebSockets without Redis, but notifications are best-effort across Vercel function instances. Refresh booking data through REST after reconnecting. If reliable cross-instance fan-out becomes a requirement, add a shared event transport; for durable delivery, use a transactional outbox and notification store.

## 7. Smoke test

1. Confirm `/health` and `/docs` respond on the API domain.
2. Open the frontend and register a customer.
3. Sign in as a production admin created for this database.
4. Verify public service listing, booking creation, admin status transition, and customer booking detail.
5. Confirm the browser can refresh its session through `/api/v1/auth/refresh`.
6. Test the WebSocket update in the production browser and inspect function logs. Test reconnects and confirm booking data refreshes from REST.
7. Check Vercel logs and Supabase connection metrics for connection, SSL, CORS, or migration failures.

## Official references

- [Vercel FastAPI deployment](https://vercel.com/docs/frameworks/backend/fastapi)
- [Vercel Python runtime](https://vercel.com/docs/functions/runtimes/python)
- [Vercel Python WebSocket support announcement](https://vercel.com/changelog/websocket-support-is-now-available-for-python-functions)
- [Vercel WebSockets on Functions](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections)
- [Supabase PostgreSQL connection methods](https://supabase.com/docs/guides/database/connecting-to-postgres)
