# Testing guide

## 1. Automated tests (no database needed)

```bash
cd backend && npm test
```

| Suite | Covers |
|---|---|
| `workflow.test.js` | Every transition targets a valid status, terminal states have no exits, role/ownership rules in `describe()`, thesis scoring flag, receipt gating |
| `fileGuard.test.js` | Real PDF accepted; `.exe` renamed `.pdf`, a ZIP renamed `.pdf`, disallowed extensions, ZIP path traversal and oversize files all rejected |
| `api.test.js` | Health check, security headers, 401 without/with forged token, registration and login validation, JSON 404 |

## 2. API tests with Thunder Client (needs MongoDB + `npm run seed`)

Create an environment variable `base = http://localhost:5000/api` and save the `accessToken` from each login as `{{token}}`.

| # | Request | Expect |
|---|---|---|
| 1 | `GET {{base}}/health` | 200 |
| 2 | `POST /auth/login` student1 / `Password@123` | 200, `accessToken`, `Set-Cookie: refreshToken` |
| 3 | `POST /auth/login` wrong password | 401 |
| 4 | `GET /projects` with no token | 401 |
| 5 | `GET /users` as student | 403 |
| 6 | `POST /projects` as student1 (already has the seeded draft) | 409 |
| 7 | `POST /projects/:id/transition {action:"SUBMIT"}` with no documents | 422 |
| 8 | Upload `kind=PROPOSAL` with a real PDF (Body → Form, field `kind` first, then `files`) | 201 |
| 9 | Upload a `.exe` renamed `.pdf` | 415 |
| 10 | `POST /transition {action:"SUBMIT"}` | 200, status `PROPOSAL_SUBMITTED` |
| 11 | `POST /transition {action:"APPROVE"}` as student | 403 |
| 12 | `POST /projects/:id/assign {guideId}` as HOD | 200 |
| 13 | `POST /transition {action:"START_REVIEW"}` as **guide2** (not assigned) | 403 |
| 14 | START_REVIEW then `REQUEST_CHANGES` without comment as guide1 | 422 |
| 15 | `REQUEST_CHANGES` with comment | 200, status `MODIFICATIONS_REQUESTED` |
| 16 | `GET /documents/:id/download` as student2 | 403 |
| 17 | `GET /projects/:id/receipt` before completion | 409 |
| 18 | Complete the flow, then `GET /receipt` | 200 `application/pdf` |
| 19 | `GET /audit-logs` as admin | 200, one entry per action above |
| 20 | `POST /auth/refresh` twice with the same old cookie | 2nd call 401 and session revoked |

## 3. UI checklist

- Login redirects each role to its own dashboard; visiting another role's URL redirects back.
- Student: create project, validation messages on bad input, upload with progress bar, remove a file before submitting, submit, see feedback and history.
- Guide: sees only assigned projects; approving a thesis requires all five scores.
- HOD: "No guide" filter, assign guide, final approval, department report and CSV export.
- Admin: create HOD/guide/student, deactivate user (their next request fails), add academic year, change upload limit, browse audit log.
- Mobile width (≈ 380 px): sidebar becomes a drawer, tables scroll horizontally.
