# REST API reference

Base URL: `http://localhost:5000/api`. All bodies are JSON unless noted. Authenticated routes need `Authorization: Bearer <accessToken>`.

Success: `{ "success": true, "data": ..., "meta": { page, limit, total, pages } }`
Error: `{ "success": false, "message": "...", "details": [{ "field", "message" }] }`

Status codes: 400 bad input · 401 not signed in · 403 not allowed · 404 not found · 409 conflict / invalid state · 413 file too large · 415 file type rejected · 422 validation failed · 429 rate limited.

List endpoints accept `page`, `limit` (max 100), `search`, `sort` (prefix `-` for descending).

## Auth — `/auth`

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | Student only. Body: `name, email, password, rollNumber, department, [academicYear, semester, phone]`. Returns `accessToken` and sets the refresh cookie |
| POST | `/auth/login` | public | `email, password`. Rate limited |
| POST | `/auth/refresh` | cookie | Rotates the refresh token, returns a new `accessToken` |
| POST | `/auth/logout` | any | Revokes the refresh token |
| GET | `/auth/me` | signed in | `{ user, student }` |
| PATCH | `/auth/change-password` | signed in | `currentPassword, newPassword` |

## Reference data

| Method | Path | Access |
|---|---|---|
| GET | `/departments`, `/academic-years` | public |
| POST / PUT / DELETE | `/departments[/:id]`, `/academic-years[/:id]` | Admin (delete refused when in use) |
| GET | `/config` | signed in |
| PUT | `/config` | Admin — `maxFileSizeMB, allowedExtensions, emailNotifications, deadlineReminderDays` |

## Users — `/users` (Admin, HOD)

| Method | Path | Notes |
|---|---|---|
| GET | `/users?role=&department=&isActive=&search=` | HOD sees only students and guides of their department |
| POST | `/users` | `name, email, password, role, department, [rollNumber, semester]`. HOD limited to STUDENT/GUIDE in own department |
| PATCH | `/users/:id` | `name, isActive, password` (+ `role, department` for Admin). Deactivating ends the user's session |

## Projects — `/projects`

Visibility: Student → own; Guide → assigned; HOD → own department; Admin → all.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/projects` | Student | `title, abstract, domain, [description, type]`. One active project per student |
| GET | `/projects` | all | Filters: `status, domain, academicYear, department (admin), guide, unassigned=true, overdue=true, search` |
| GET | `/projects/:id` | party | Returns `project, documents, submissions, reviews, assignments, permissions` |
| PUT | `/projects/:id` | Student owner | Only in `DRAFT` / `MODIFICATIONS_REQUESTED` |
| POST | `/projects/:id/transition` | party | Body: `action, [comment, scores]` — see below |
| POST | `/projects/:id/assign` | HOD, Admin | `guideId` (must be an active guide of the same department) |
| POST | `/projects/:id/documents` | Student owner | `multipart/form-data`: text field `kind` (`PROPOSAL, THESIS, SOURCE, SUPPORTING`) **before** up to 5 `files` |
| POST | `/projects/:id/similarity` | Guide, HOD, Admin | multipart: `percent`, optional `report` file |
| PATCH | `/projects/:id/progress` | Guide, HOD, Admin | `progressPercent` 0–100 |
| PATCH | `/projects/:id/deadline` | HOD, Admin | `deadline` ISO date or `null` |
| GET | `/projects/:id/receipt` | party | PDF; only when `COMPLETED` |

### Transition actions

| Action | From status | Role | Result |
|---|---|---|---|
| `SUBMIT` | DRAFT | Student | PROPOSAL_SUBMITTED (needs a PROPOSAL document) |
| `START_REVIEW` | PROPOSAL_SUBMITTED, THESIS_SUBMITTED | Assigned guide | UNDER_REVIEW |
| `APPROVE` | UNDER_REVIEW | Assigned guide | PROPOSAL_APPROVED, or (thesis stage) GUIDE_APPROVED → HOD_REVIEW. Thesis approval needs `scores: {originality, methodology, implementation, documentation, presentation}` each 0–20 |
| `REQUEST_CHANGES` | UNDER_REVIEW | Assigned guide | MODIFICATIONS_REQUESTED (comment ≥ 5 chars) |
| `REJECT` | UNDER_REVIEW | Assigned guide | REJECTED (comment required) |
| `RESUBMIT` | MODIFICATIONS_REQUESTED | Student | UNDER_REVIEW (needs new documents) |
| `SUBMIT_THESIS` | PROPOSAL_APPROVED | Student | THESIS_SUBMITTED (needs a THESIS document) |
| `HOD_APPROVE` | HOD_REVIEW | HOD of department, Admin | COMPLETED |
| `HOD_RETURN` | HOD_REVIEW | HOD of department, Admin | MODIFICATIONS_REQUESTED (comment required) |

## Documents — `/documents`

| Method | Path | Notes |
|---|---|---|
| GET | `/documents/:id/download` | Authorised stream. `?inline=1` shows PDFs inline |
| DELETE | `/documents/:id` | Student, only from the still-open (unsubmitted) submission |

## Notifications — `/notifications`

`GET /` (adds `meta.unread`), `PATCH /:id/read`, `PATCH /read-all`.

## Reports — `/reports`

| Path | Access | Notes |
|---|---|---|
| `GET /reports/summary` | all | Dashboard numbers scoped to the caller |
| `GET /reports/department?department=&academicYear=&format=csv` | HOD, Admin | HOD is locked to their department. CSV cells are escaped against formula injection |
| `GET /reports/academic-year/:id` | HOD, Admin | Totals by status, guide, domain, department |

## Audit log — `GET /audit-logs` (Admin)

Filters: `entityType, entityId, action, actor, from, to`. The collection is append-only (update/delete are blocked at the model).
