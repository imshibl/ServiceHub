# ServiceHub database schema

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    SERVICES ||--o{ BOOKINGS : includes
    USERS ||--o{ REFRESH_TOKENS : owns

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

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }
```

## Constraints and relationships

- Each booking belongs to one user and one service; a user/service may have many bookings.
- Each refresh-token record belongs to one user. Only a SHA-256 digest of the opaque token is persisted.
- Booking `total_price` is a numeric snapshot captured at creation, not a live reference to service pricing.
- Services are soft-deactivated; foreign keys restrict hard deletion when booking history references them.
- `users.email` is unique. Booking user, service, and status columns are indexed, as is `(booking_date, status)`.
- Price and duration constraints prevent negative prices and non-positive durations.
