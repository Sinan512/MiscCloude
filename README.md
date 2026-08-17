# MISC Portal

Integrated portal & public website for **Markaz Integrated Studies Council** — public site, admin console, and institution / faculty / student portals.

**Stack:** Node.js + Express 4 · MongoDB (Mongoose) · Handlebars (server-rendered) · Cloudflare R2 storage · Easebuzz payments · PDFKit

## Requirements

- Node.js >= 18
- MongoDB 6+ (MongoDB Atlas recommended in production)

## Local setup

```bash
npm install
cp .env.example .env      # then fill in the values
npm run seed              # creates the admin user and base data
npm run dev               # http://localhost:3000
```

## Environment variables

Every variable the app reads is listed in `.env.example`. Required in production: `MONGODB_URI` and `SESSION_SECRET` — the app refuses to boot without them. R2 variables are needed for uploads; Easebuzz variables for online payments.

## Scripts

| Command        | Purpose                             |
| -------------- | ----------------------------------- |
| `npm start`    | Run the production server           |
| `npm run dev`  | Run with nodemon (auto-reload)      |
| `npm run seed` | Seed admin user and reference data  |

## Deployment

Works on any Node host (Render, Railway, Fly.io, VPS with PM2, Docker).

1. Set all environment variables from `.env.example`, with `NODE_ENV=production`.
2. Build/install command: `npm ci --omit=dev`  ·  Start command: `npm start`
3. Health check path: `/health` (returns 200 when the DB is connected, 503 otherwise).
4. Terminate TLS at the proxy/CDN. The app sets `trust proxy`, so secure session cookies work correctly behind Nginx, Cloudflare, and platform routers.
5. Point `APP_URL` at the live domain — payment callbacks and emails use it.

### Production notes

- Sessions are stored in MongoDB (`connect-mongo`), so multiple instances share login state.
- `SIGTERM`/`SIGINT` are handled for graceful, zero-downtime restarts.
- Login is rate-limited (20 attempts / 15 min per IP); all routes are capped at 300 req/min per IP.
- `helmet` CSP allows jsDelivr, cdnjs, Google Fonts and the Easebuzz payment domains.

## Routes

| Prefix         | Area                            |
| -------------- | ------------------------------- |
| `/`            | Public website                  |
| `/auth`        | Login / logout                  |
| `/admin`       | Administration console          |
| `/institution` | Institution portal              |
| `/student`     | Student portal                  |
| `/faculty`     | Faculty portal                  |
| `/payment`     | Easebuzz payment flow           |
| `/health`      | Health check (JSON)             |
