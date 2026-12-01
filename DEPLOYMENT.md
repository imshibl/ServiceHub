# Deployment

## Render or Railway backend

Set the working directory to `backend`, install `requirements.txt`, and start:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

Run `alembic upgrade head` against the same database before serving traffic. Configure:

- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `JWT_ALGORITHM=HS256`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `REFRESH_TOKEN_EXPIRE_DAYS`
- `REFRESH_COOKIE_SECURE=true`
- `REFRESH_COOKIE_SAMESITE=none` when frontend and API are on different sites
- `CORS_ORIGINS=https://your-vercel-domain.vercel.app`

For Vercel deployment of both frontend and backend, follow [docs/VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md).
