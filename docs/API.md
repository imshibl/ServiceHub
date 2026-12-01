# ServiceHub API

Base path: `/api/v1`. Interactive Swagger UI and generated OpenAPI are served by FastAPI at `/docs` and `/openapi.json`.

All JSON errors use the shape:

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "PENDING cannot transition to COMPLETED"
  }
}
```

List endpoints return:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "page_size": 12,
  "pages": 0
}
```

The default page size is 12; accepted range is 1–100.

## Authentication and sessions

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a customer account; public registration cannot set a role |
| POST | `/auth/login` | Public | Authenticate with email/password |
| GET | `/auth/me` | Bearer access token | Return the current user |
| POST | `/auth/refresh` | HttpOnly refresh cookie | Rotate refresh token and return a new access token |
| POST | `/auth/logout` | Refresh cookie | Revoke the current refresh token and clear its cookie |

Register and login return an access token:

```json
{ "access_token": "...", "token_type": "bearer" }
```

The refresh token is only delivered as an HttpOnly cookie; it is stored hashed in PostgreSQL. Send the cookie on refresh/logout requests. Browser requests must include credentials. Authenticated API requests use `Authorization: Bearer <access-token>`.

## Services

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/services` | Public | List/search/paginate services |
| GET | `/services/{service_id}` | Public | Read one active service |
| POST | `/services` | Admin | Create a service |
| PATCH | `/services/{service_id}` | Admin | Update service fields |
| DELETE | `/services/{service_id}` | Admin | Deactivate service (soft delete) |

`GET /services` supports `page`, `page_size`, `search`, `active`, and `sort` (`created`, `name`, `price_asc`, `price_desc`). Public listing defaults to active services.

Service create body:

```json
{
  "name": "Home Cleaning",
  "description": "Professional cleaning for homes and apartments.",
  "price": "89.00",
  "duration_minutes": 120,
  "is_active": true
}
```

## Customer bookings

All booking routes require a bearer access token. The customer identity is taken from the token, never the request body.

| Method | Path | Purpose |
|---|---|---|
| POST | `/bookings` | Create a booking |
| GET | `/bookings/me` | List the current customer's bookings |
| GET | `/bookings/{booking_id}` | Read an owned booking |
| PATCH | `/bookings/{booking_id}/cancel` | Cancel an eligible owned booking |

Create booking body:

```json
{
  "service_id": "UUID",
  "booking_date": "2026-12-10",
  "start_time": "10:00:00",
  "customer_notes": "Please arrive at the main entrance."
}
```

`GET /bookings/me` supports `page`, `page_size`, and `status`.

## Administrator

All routes require an admin bearer access token.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/dashboard` | Booking, customer, and active-service counts |
| GET | `/admin/bookings` | Paginated booking list |
| PATCH | `/admin/bookings/{booking_id}/status` | Apply an allowed status transition |
| GET | `/admin/users` | Paginated registered-user list |

`GET /admin/bookings` supports `page`, `page_size`, `status`, `date` (`YYYY-MM-DD`), and `customer_id`. `GET /admin/users` supports `page`, `page_size`, and `search`.

Allowed status transitions:

```text
PENDING     -> CONFIRMED, CANCELLED
CONFIRMED   -> IN_PROGRESS, CANCELLED
IN_PROGRESS -> COMPLETED
COMPLETED   -> (terminal)
CANCELLED   -> (terminal)
```

The API responds with `409` for disallowed transitions and inactive services, `401` for missing/invalid authentication, and `403` for role or ownership violations.

## Live booking status updates

Connect to `ws://localhost:8000/api/v1/ws/bookings` (use `wss://` behind TLS). After connecting, authenticate with the short-lived access token in the first JSON message:

```json
{ "type": "auth", "token": "<access-token>" }
```

The server acknowledges with `{"type":"connected"}`. Status changes are sent as:

```json
{
  "type": "booking.status.updated",
  "booking_id": "UUID",
  "status": "CONFIRMED",
  "updated_at": "2026-12-01T10:00:00+00:00"
}
```

Admins receive all booking status changes; customers receive events only for their own bookings. Connections are tracked in process memory, so run a single backend instance for reliable fan-out. A client disconnected during an event should refresh its booking data from the REST API after reconnecting.
