# Project & Thesis Submission System

A full-stack MERN application for engineering colleges to manage project proposals, thesis submissions, guide reviews and HOD approvals digitally, with a complete audit trail.

**Stack:** React 18 + Vite + Tailwind CSS + React Router + Axios + React Hook Form + Recharts + Lucide · Node.js + Express 4 + Mongoose · MongoDB · JWT + bcrypt + Multer.

## Features

| Area | What is implemented |
|---|---|
| Roles | Student, Guide, HOD, Admin with server-enforced RBAC and per-project ownership checks |
| Workflow | Explicit state machine: `DRAFT → PROPOSAL_SUBMITTED → UNDER_REVIEW → (MODIFICATIONS_REQUESTED ↺) → PROPOSAL_APPROVED → THESIS_SUBMITTED → UNDER_REVIEW → HOD_REVIEW → COMPLETED` (or `REJECTED`). Every change is stored in `statusHistory` and the audit log |
| Documents | PDF / DOC / DOCX / PPT / PPTX / ZIP, magic-byte validation, ZIP path-traversal and bomb checks, UUID file names, SHA-256 checksums, per-kind version numbers, authorised download and PDF preview |
| Reviews | Approve / reject / request changes with comments, 5-criterion thesis rubric (0–100) |
| Admin | Users, departments, academic years, upload rules, email toggle, audit log viewer |
| Extras | In-app + optional email notifications, deadlines with daily reminder job, progress tracking, similarity report upload, PDF submission receipts, department and academic-year analytics, CSV export |
| Security | bcrypt, short-lived access JWT + rotating httpOnly refresh cookie, helmet, CORS allow-list, rate limiting, NoSQL-injection sanitising, express-validator on every write, centralised error handler, secrets only in `.env` |

## Folder structure

```
project-thesis-system/
├─ frontend/                 React app (Vite + Tailwind)
│  └─ src/ components · context · hooks · layouts · pages · routes · services · utils
├─ backend/                Express API (MVC) + Vercel entry (api/index.js, vercel.json)
│  ├─ config/ controllers/ middleware/ models/ routes/ services/ validators/ utils/ jobs/ tests/
│  ├─ uploads/             private file storage (never served statically)
│  └─ server.js
└─ docs/                   API.md · TESTING.md · DEPLOYMENT.md
```

## Quick start

### Docker Compose

**Prerequisites:** Docker Desktop with the Docker Compose plugin.

From the folder containing `docker-compose.yml`, start the frontend, API, and MongoDB:

```bash
docker compose up --build -d
```

Open `http://localhost:5173`; the API health endpoint is `http://localhost:5000/`.
To create the demo users and sample project, run `docker compose exec backend npm run seed`.
Stop the containers with `docker compose down`. MongoDB data and uploaded files are
kept in Docker volumes. The JWT values in the Compose file are for local development
only; replace them with strong secrets before any production deployment.

### Run directly with Node.js

**Prerequisites:** Node.js 18+, MongoDB 6+ running locally (or an Atlas connection string).

```bash
# 1. API
cd backend
npm install
cp .env.example .env            # Windows: copy .env.example .env
# edit .env: set MONGO_URI and two random JWT secrets
npm run seed                    # demo departments, users and a sample project
npm run dev                     # http://localhost:5000/api/health

# 2. Web app (new terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

Generate secrets with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

### Demo accounts (after `npm run seed`)

All use the password `Password@123` (change `SEED_PASSWORD` in `.env` to override).

| Role | Email |
|---|---|
| Admin | admin@college.edu |
| HOD (CSE) | hod.cse@college.edu |
| Guide | guide1@college.edu, guide2@college.edu |
| Student | student1@college.edu, student2@college.edu |

Students can also self-register. Guides, HODs and admins are created by an administrator (HODs can add students and guides to their own department).

### Try the full workflow

1. **student1** opens *My projects* → the seeded draft → uploads a *Proposal* PDF → **Submit proposal**.
2. **hod.cse** opens *Projects → No guide* → assigns **guide1**.
3. **guide1** → **Start review** → **Request modifications** (comment required).
4. **student1** edits/uploads again → **Resubmit** → guide **Approve**.
5. **student1** uploads a *Thesis* → **Submit thesis**. **guide1** reviews and approves with rubric scores.
6. **hod.cse** → **Give final approval**. The project becomes `COMPLETED` and the student can download the receipt.

## Scripts

| Where | Command | Purpose |
|---|---|---|
| backend | `npm run dev` / `npm start` | Run API with / without nodemon |
| backend | `npm run seed` | Create demo data (idempotent) |
| backend | `npm test` | Jest + Supertest suite |
| frontend | `npm run dev` / `npm run build` | Dev server / production build |

## Design notes

- **One door for status changes.** `backend/services/workflowService.js` holds the transition table. Controllers never set `status` directly, so invalid approvals are impossible whatever the client sends. `GET /projects/:id` returns a `permissions` object, so the UI shows exactly the actions the server will accept.
- **Files are never public.** Uploads live outside any static route. They are streamed by `GET /documents/:id/download` after a role/ownership check, with `nosniff` and `attachment` headers.
- **Sessions.** The access token is kept in memory only. The refresh token is an httpOnly cookie scoped to `/api/auth`, stored hashed server-side and rotated on every refresh. Reuse of an old token revokes the session.
- **Pluggable file storage.** `services/storageService.js` picks a driver by `STORAGE_DRIVER`: `disk` (local/VPS) or `gridfs` (MongoDB, used on Vercel). Add S3/Cloudinary by dropping a `save/stream/remove` module into `services/storage/`.

## Known limitations

- Legacy `.doc`/`.ppt` are OLE containers; any OLE file passes the content check for those extensions. Add an antivirus scan (e.g. ClamAV) for production.
- Only one refresh session per user (signing in on a second device ends the first).
- Plagiarism tracking records an external report (Turnitin/Urkund) and its percentage; it does not detect plagiarism itself.
- Reports aggregate in application code, which is fine for a college's volume; move to MongoDB aggregation pipelines for very large datasets.

## Deploying

`backend/` and `frontend/` deploy as two separate Vercel projects. Follow **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** (Atlas → backend → frontend). Note Vercel's 4.5 MB request limit; the guide also covers Render/Railway for larger files.

See [docs/API.md](docs/API.md), [docs/TESTING.md](docs/TESTING.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
