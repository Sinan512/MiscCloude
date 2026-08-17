# MISC Portal — deployment readiness fixes

Copy the contents of this folder over your project root, keeping the folder
structure (files with the same path get replaced), then run `npm install`.

## Replaced files
- `app.js` — added `trust proxy` (secure session cookies now work behind Render/
  Railway/Nginx/Cloudflare — previously login silently failed in production),
  `sameSite`/named session cookie, login rate limiting (20 attempts / 15 min) and a
  global 300 req/min cap, `GET /health` for platform health checks, `morgan('combined')`
  in production, CSP entries for the Easebuzz payment domains, production guard for
  missing `MONGODB_URI`/`SESSION_SECRET`, `unhandledRejection`/`uncaughtException`
  handlers, and graceful SIGTERM/SIGINT shutdown.
- `config/db.js` — retries the initial connection with backoff (5 attempts) instead of
  exiting immediately, plus disconnect/reconnect/error logging and pool settings.
- `package.json` — removed unused deps `sharp`, `nodemailer`, `body-parser`,
  `express-validator`, `multer-s3` (sharp is a native build that often breaks deploys);
  added `express-rate-limit`.

## New files
- `views/public/academics/journals.hbs` — was missing; `/academics/journals` returned a
  500 because the controller rendered a template that did not exist.
- `views/public/institution-detail.hbs` — was missing; every institution detail page
  silently redirected away.
- `public/images/placeholder.png` — the fallback image `getPublicUrl()` points at.
- `.env.example` — every variable the code reads.
- `.gitignore`, `README.md` — setup, seeding and deployment instructions.

## Delete from your project
- The stray folder `{config,models,routes,controllers,middleware,views` in the project
  root (created by a shell brace-expansion mistake). It is empty and unused.

## Verified
Server boots, `/health` responds, `/academics/journals` renders 200, institution detail
renders with real data, and every route/controller/model loads without errors.
