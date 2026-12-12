# Deploying on Vercel (two projects: `backend` and `frontend`)

You create **two Vercel projects from the same repo**, one per folder. Order matters: database → backend → frontend → connect them.

```
project-thesis-system/
├─ backend/    → Vercel project #1 (serverless Express API)
└─ frontend/   → Vercel project #2 (static React app)
```

## 0. Read this first: what changes on Vercel

| Limit | What the project does about it |
|---|---|
| Functions have no persistent disk | Files are stored in MongoDB (GridFS): `STORAGE_DRIVER=gridfs` |
| Request bodies are capped at **4.5 MB** | Uploads are limited to about 4 MB per request (`MAX_UPLOAD_MB=4`, and the form warns up front). Large theses (> 4 MB) will not upload on Vercel |
| No long-running processes (`node-cron`) | Vercel Cron calls `/api/cron/deadline-reminders` daily |
| Cold starts | The MongoDB connection is cached; indexes are built once with `npm run sync-indexes` instead of on every start |
| Frontend and backend on different domains breaks cookies in Safari | The frontend proxies `/api/*` to the backend, so the browser only ever talks to one domain |

**If your theses are larger than ~4 MB**, deploy the frontend on Vercel and the backend on Render/Railway with a persistent disk (see section 6). Everything else in this guide still applies.

## 1. Push to GitHub

```bash
cd project-thesis-system
git init && git add . && git commit -m "Initial commit"
# create an empty repo on GitHub, then:
git remote add origin https://github.com/<you>/project-thesis-system.git
git push -u origin main
```

## 2. MongoDB Atlas

1. Create a free cluster. Pick a region close to your Vercel functions (e.g. Mumbai for users in India).
2. *Database Access* → add a user with a strong password.
3. *Network Access* → **Allow access from anywhere (0.0.0.0/0)**. Vercel uses changing IPs, so an allow-list will not work.
4. *Connect → Drivers* → copy the string and add the database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/thesis_system?retryWrites=true&w=majority`
   (URL-encode special characters in the password.)

## 3. Backend project

1. Vercel → **Add New → Project** → import the repo.
2. **Root Directory: `backend`**. Framework preset: *Other*. Leave build/output settings empty.
3. Add **Environment Variables** (Production):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas string |
| `JWT_ACCESS_SECRET` | random 48-byte hex (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `JWT_REFRESH_SECRET` | a different random 48-byte hex |
| `CLIENT_URL` | your frontend URL, e.g. `https://thesis-frontend.vercel.app` (set after step 4, then redeploy) |
| `COOKIE_SAMESITE` | `lax` |
| `TRUST_PROXY` | `true` |
| `STORAGE_DRIVER` | `gridfs` |
| `MAX_UPLOAD_MB` | `4` |
| `AUTO_INDEX` | `false` |
| `CRON_SECRET` | any long random string |
| `SEED_PASSWORD` | (only for seeding; not needed on Vercel) |

   Optional email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.
4. **Deploy**, then open `https://<backend>.vercel.app/api/health`. Expect `{"success":true,"status":"ok",...}`.
   - `503 Service unavailable` means MongoDB or an environment variable is wrong. Check *Logs* in Vercel.

## 4. Create indexes and demo data (once, from your computer)

Use the **same** `MONGO_URI` as production:

```bash
cd backend
npm install
# put MONGO_URI, JWT secrets (any 32+ chars) in backend/.env, then:
npm run sync-indexes      # builds unique/partial indexes (required: AUTO_INDEX is false on Vercel)
npm run seed              # optional demo users and a sample project
```

Change the seeded passwords straight away (or delete the demo users) and create your real admin from Admin → Users.

## 5. Frontend project

1. Open `frontend/vercel.json` and replace `YOUR-BACKEND.vercel.app` with your real backend domain. Commit and push.
2. Vercel → **Add New → Project** → same repo → **Root Directory: `frontend`**. Framework preset: *Vite* (build `npm run build`, output `dist`).
3. Environment variables:

| Name | Value |
|---|---|
| `VITE_API_URL` | *(leave empty)* |
| `VITE_MAX_REQUEST_MB` | `4` |

4. **Deploy**. Copy the frontend URL, put it into the backend's `CLIENT_URL`, and **redeploy the backend** (Deployments → ⋯ → Redeploy) so CORS accepts it.
5. Open the frontend, sign in, and run the workflow once.

### Why `VITE_API_URL` is empty
The browser calls `https://<frontend>/api/...`; Vercel forwards it to the backend. The refresh cookie is therefore first-party, which works in Safari and Chrome with third-party cookies blocked. If you ever call the backend domain directly instead, set `VITE_API_URL=https://<backend>/api`, `COOKIE_SAMESITE=none`, and expect Safari to drop the login on refresh.

## 6. Alternative: backend on Render/Railway (for large files)

- Root directory `backend`, build `npm install`, start `npm start`.
- Same variables as above, but `STORAGE_DRIVER=disk`, `UPLOAD_DIR=/data/uploads` on an attached **persistent disk**, `MAX_UPLOAD_MB=25` (or more), `AUTO_INDEX=true`. Skip `CRON_SECRET` (the built-in cron job runs).
- In `frontend/vercel.json`, point the `/api` rewrite at the Render URL and set `VITE_MAX_REQUEST_MB` to empty.

## 7. Troubleshooting

| Symptom | Fix |
|---|---|
| `/api/health` → 503 | Wrong `MONGO_URI`, Atlas not open to `0.0.0.0/0`, or JWT variables missing/too short |
| Login works but refreshing the page logs you out | Browser is calling the backend directly. Clear `VITE_API_URL`, check the `/api` rewrite in `frontend/vercel.json` |
| 403 "Origin not allowed by CORS" | `CLIENT_URL` on the backend must equal the frontend URL exactly (no trailing slash); redeploy the backend |
| Upload fails with 413 | The request exceeded 4.5 MB in total. Upload fewer or smaller files |
| Duplicate-key errors missing / students can reuse an email | Indexes were not built. Run `npm run sync-indexes` |
| Receipt PDF fails | Ensure `includeFiles` for pdfkit is still in `backend/vercel.json` |
| `bcrypt` build error | In `backend/package.json` replace `bcrypt` with `bcryptjs` and change the two `require('bcrypt')` lines to `bcryptjs` (same hash format) |
| Deadline reminders never arrive | Check *Settings → Cron Jobs* in the backend project, and that `CRON_SECRET` is set |

## 8. Production checklist

- [ ] Strong unique JWT secrets; `.env` never committed
- [ ] Demo accounts removed or passwords changed
- [ ] `CLIENT_URL` equals your real frontend URL only
- [ ] Atlas backups enabled (files live in the same database)
- [ ] Monitor `/api/health`; consider ClamAV scanning if files come from untrusted users
