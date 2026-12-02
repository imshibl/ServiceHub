# ServiceHub

ServiceHub is a full-stack service booking and order-management application built as a modular monolith.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Zod
- Backend: Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, PostgreSQL
- Authentication: JWT bearer tokens and bcrypt password hashing
- Session renewal: rotating, database-backed refresh tokens in HttpOnly cookies
- Live updates: authenticated WebSocket notifications for booking status changes
- Local infrastructure: Docker Compose

## Production stack

- Frontend: Next.js application deployed on Vercel.
- Backend: FastAPI on Vercel's Python runtime, with WebSocket support.
- Database: Supabase-hosted PostgreSQL. The backend uses Supabase's transaction pooler; Alembic migrations use a direct or session-pooler connection.
- Realtime: WebSocket connections are supported without Redis. The event manager is in process memory, so notifications between different Vercel function instances are best-effort.

## Implemented features

### Customer experience

- Customer registration, sign-in, and session restoration through rotating refresh tokens.
- Browse and search active services; view service descriptions, pricing, and duration.
- Create a booking with date, start time, and optional customer notes.
- View booking history and individual booking details, including status and price.
- Cancel bookings while their status is `PENDING` or `CONFIRMED`.
- Receive live booking status updates over an authenticated WebSocket.

### Administrator experience

- Admin sign-in using the shared login route; role-specific navigation and admin-protected APIs.
- Dashboard counts for bookings, active services, customers, and pending bookings.
- List registered users/customers.
- View and update booking statuses using centrally validated transitions.
- Create and deactivate services in the admin UI. The service API also supports editing service details and pricing.
- Paginate and filter admin booking API results by status, date, and customer.

### Backend, security, and data

- FastAPI REST API with validation, pagination, sorting, consistent error responses, and Swagger/OpenAPI docs.
- Password hashing, short-lived JWT access tokens, persisted hashed refresh tokens, refresh rotation, logout/revocation, and role-based authorization.
- Booking ownership checks; customer IDs are always derived from the authenticated user.
- Booking transition rules, inactive-service checks, past-date checks, row-level locking for concurrent status changes, and immutable booking price snapshots.
- PostgreSQL schema with UUID keys, foreign keys, indexes, numeric prices, soft-deactivated services, and Alembic migrations.
- Docker Compose for PostgreSQL, backend, and frontend; isolated backend tests for authentication, permissions, booking rules, refresh rotation, and WebSockets.

## Architecture

The frontend is organized around customer and administrator route groups and calls the API through a shared typed client. The backend follows `Router -> Service -> Repository -> Database`; API routers only handle HTTP concerns, services own business rules and transactions, and repositories own SQLAlchemy queries.

Important decisions:

- A modular monolith keeps deployment and local development simple while preserving clear API, business, persistence, and UI boundaries.
- PostgreSQL UUID keys, foreign keys, indexes, numeric prices, and a booking price snapshot protect relational integrity and historical totals. Services are soft-deactivated rather than deleted.
- Access JWTs are short-lived. Opaque refresh tokens rotate on use, are stored as hashes, and travel in HttpOnly cookies.
- WebSocket booking events authenticate with an access token sent after connection. The connection manager is in-process; run one backend instance for reliable event fan-out. Vercel supports Python WebSockets, but its function instances do not share this in-memory registry.
- Booking date checks do not claim exclusive time-slot availability; no concurrency-safe availability model exists.

## Database relationships

See [docs/ERD.md](docs/ERD.md) for the standalone schema diagram.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    SERVICES ||--o{ BOOKINGS : includes

    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    SERVICES {
        uuid id PK
        string name
        text description
        numeric price
        integer duration_minutes
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid service_id FK
        date booking_date
        time start_time
        text customer_notes
        enum status
        numeric total_price
        timestamptz created_at
        timestamptz updated_at
    }
```

`total_price` is copied from the service when a booking is created. Services are deactivated rather than deleted. PostgreSQL indexes cover email, booking ownership, service ownership, booking status, and date/status combinations. The system rejects past booking dates and inactive services but does not claim or implement exclusive slot availability.

WebSocket connections are managed in-process; run a single backend instance unless a shared pub/sub layer is introduced.

## Local setup

### Run the complete application with Docker

Docker Compose starts PostgreSQL, the API, and the Next.js frontend.

```bash
docker compose up --build -d
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.db.seed
```

Open `http://localhost:3000`. Swagger is available at `http://localhost:8000/docs`.

### Run services separately

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
.venv/bin/alembic upgrade head
.venv/bin/python -m app.db.seed
.venv/bin/uvicorn app.main:app --reload --port 8000
```

For this mode, provide a PostgreSQL instance and set `DATABASE_URL` in `backend/.env`.
In a second terminal:

```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

Create a new administrator securely:

```bash
cd backend
.venv/bin/python -m app.core.create_admin \
  --name "Administrator" \
  --email "admin@example.com" \
  --password "ReplaceWithAStrongPassword!"
```

For production deployments where the frontend and API are on different sites, configure `REFRESH_COOKIE_SECURE=true` and `REFRESH_COOKIE_SAMESITE=none`. The refresh endpoint also validates the request `Origin` against `CORS_ORIGINS`.

## Demo credentials

These are created by `python -m app.db.seed`:

- Admin: `admin@servicehub.demo` / `Admin123!`
- Customer: `customer@servicehub.demo` / `Customer123!`

These credentials are for local development only.

For this prod test project, demo access credentials are available in the video submitted through google forms, at the last part of the video.

## Tests

```bash
cd backend
.venv/bin/python -m pytest -q
```

The suite uses an isolated in-memory SQLite database and tests registration, login, authorization, ownership, inactive services, and status transitions.

## API

See [docs/API.md](docs/API.md) for endpoint details. The interactive OpenAPI specification is at `http://localhost:8000/docs`.

- Auth: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- Session: `POST /auth/refresh` rotates the HttpOnly refresh cookie; `POST /auth/logout` revokes it
- Services: `GET /services`, `GET /services/{id}`, `POST /services`, `PATCH /services/{id}`, `DELETE /services/{id}`
- Customer bookings: `POST /bookings`, `GET /bookings/me`, `GET /bookings/{id}`, `PATCH /bookings/{id}/cancel`
- Admin: `GET /admin/dashboard`, `GET /admin/bookings`, `PATCH /admin/bookings/{id}/status`, `GET /admin/users`
- Realtime: connect to `/api/v1/ws/bookings`, then send `{"type":"auth","token":"<access-token>"}`. Authenticated administrators receive all booking status changes; customers receive changes for their own bookings.

## Deployment

**Deployed URLs:**

- Frontend: [https://servicehub-test.vercel.app](https://servicehub-test.vercel.app)
- Backend API: [https://backend-amber-nine-72.vercel.app](https://backend-amber-nine-72.vercel.app)
- Swagger UI: [https://backend-amber-nine-72.vercel.app/docs](https://backend-amber-nine-72.vercel.app/docs)

- See the step-by-step [Vercel frontend and backend deployment guide](docs/VERCEL_DEPLOYMENT.md).
- The backend can also run on Render or Railway as a Python web service.
- Database: provision managed PostgreSQL and run `alembic upgrade head` during deployment or as a release command.
- Generate a strong random `JWT_SECRET_KEY`; never use the development fallback in production.

## Submission files

- [API documentation](docs/API.md)
- [Database ER diagram](docs/ERD.md)
- [Vercel deployment guide](docs/VERCEL_DEPLOYMENT.md)
- [Environment variable examples](backend/.env.example) and [frontend environment example](frontend/.env.example)
- [Application screenshots](docs/screenshots/)
- [Deployment instructions](DEPLOYMENT.md)

## Application screenshots

Captured from the running local application with synthetic demo data:

### Customer dashboard

![Customer dashboard](docs/screenshots/customer-dashboard.png)

### Customer service catalog

![Customer service catalog](docs/screenshots/customer-services.png)

### Customer bookings

![Customer bookings](docs/screenshots/customer-bookings.png)

### Administrator dashboard

![Administrator dashboard](docs/screenshots/admin-dashboard.png)

### Administrator booking management

![Administrator booking management](docs/screenshots/admin-bookings.png)

### Administrator service management

![Administrator service management](docs/screenshots/admin-services.png)

### Administrator customer management

![Administrator customer management](docs/screenshots/admin-customers.png)

### Sign-in page

![ServiceHub sign-in page](docs/screenshots/login.png)
