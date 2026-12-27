# Teacher Hasan AI Puddle-style PWA preview

This is a responsive progressive web app preview kept separate from the legacy homepage and production deployment.

## Entry points

- Main app: `index.html`
- Responsive styles: `styles.css`
- Client application: `app.js`
- Install metadata: `manifest.json` and `sw.js`

## Integration map

| Module | Route / implementation | Integration status |
|---|---|---|
| AI Chat | Same-origin `POST /api/chat` | Legacy backend API |
| Voice AI | `./voice.html` wrapper embeds the legacy root page (`/`) in an iframe | The wrapper route exists, but automatic entry into the live voice session and microphone/audio runtime are not verified by this static build |
| Speaking Exam | `/speaking-exam.html` | Legacy speaking page; audio evaluation uses backend endpoints |
| English Practice | `./english-practice.html` | Client-side practice |
| CEFR Assessment | `./cefr-assessment.html` | Client-side assessment |
| Reading | `./reading.html` | Client-side practice |
| Listening | `./listening.html` | Client-side practice; do not assume server-side scoring |
| Video Lessons | `./video-lessons.html` | Lesson catalogue; playback availability depends on configured lesson sources |
| Profile | `/profile.html?returnTo=%2Fpuddle-redesign%2F` | Legacy account page |
| Premium | `/profile.html?returnTo=%2Fpuddle-redesign%2F` | Legacy profile/subscription area |
| Login / Register | `/login.html`, `/register.html` | Legacy authentication |
| Admin | `/admin` | Separate legacy admin authentication; not the learner token |

The practice/assessment pages above are not represented as Gemini-powered AI modules unless a specific page is subsequently connected to and verified against an AI endpoint.

## Learner API contract used by the client

- `GET /api/me` is called with `Authorization: Bearer <token>`.
- The unauthenticated contract handled by the client is `{ "authenticated": false }`.
- An authenticated response is expected to include `authenticated: true`, a `user` object with an `id`, and an `access` object.
- `POST /api/chat` sends JSON `{ "message": "..." }`; the client expects `success: true` and `reply`.
- `POST /api/auth/logout` is called with the current Bearer token. The client clears its local token even if the network request fails.
- The browser token key is `th_auth_token`.

The PWA client treats a documented unauthenticated response or HTTP 401 as a signed-out state. A network failure or malformed response is treated as an unavailable account check, not proof that the user is a guest. This preserves the learner's local chat identity during temporary outages.

## Verification boundaries

The repository's Playwright smoke tests use intercepted/mock API responses for browser-flow coverage. A passing smoke test therefore does not prove that Gemini Live, real audio evaluation, PostgreSQL persistence, video playback, or production authentication is operational.

The legacy backend source defines Speaking Exam upload and result endpoints at `/api/speaking/upload` and `/api/speaking/results`; their live behavior must be verified in a separate staging environment before calling the end-to-end integration verified.

## Verified legacy request methods (source audit: 2026-12-27)

The HTTP methods and payload contracts below were checked against the route declarations in `server.js` on this branch:

| Request | Method and request | Success response | Relevant failure responses |
|---|---|---|---|
| Live voice token | `GET /api/live-token`; learner Bearer token is optional for guest access, but entitlement is checked by the backend | `{ success: true, token, model, learner, access }` | Access denial uses its configured status (normally 403); missing Gemini configuration or provider failure returns an error response |
| Speaking audio evaluation | `POST /api/speaking/upload`; Bearer token; multipart field `audio`, plus `level` and `question` | `{ success: true, evaluated: true, level, evaluation }` | 401 unauthenticated, 400 invalid/missing audio or fields, 503 AI unavailable, 502 evaluation failure |
| Save Speaking mock | `POST /api/speaking/results`; Bearer token; JSON with `level`, `estimatedLevel`, `scores`, and `answers` | HTTP 201: `{ success: true, saved: true, resultId, createdAt }` | 401 unauthenticated, 400 invalid result payload, 500 database/save failure |
| Speaking history | `GET /api/speaking/results`; Bearer token | `{ success: true, results: [{ id, result, createdAt }] }` | 401 unauthenticated, 500 database/read failure |

The live-token route is **GET**, not POST. The Speaking upload route evaluates audio but does not itself persist the completed mock; persistence is a separate POST to `/api/speaking/results`. The history route is GET. These are source-defined contracts, not live staging test results.

## Preview

Preview URL when this branch is served by a configured preview host:

`/puddle-redesign/`

This documentation change does not deploy the branch, change production data, or alter payment/authentication policy.

## Authentication persistence status (source audit: 2026-12-25)

The current `redesign/puddle-pwa` branch still uses the legacy in-process learner session store:

- `server.js` declares `userSessions = new Map()`.
- Successful login and registration create a random Bearer token and store `token -> userId` in that Map.
- `GET /api/me` resolves the Bearer token through the Map, then loads the user record from PostgreSQL.
- `POST /api/auth/logout` removes the token from the Map and returns `{ "success": true }`.
- The browser stores the raw token in `localStorage` under `th_auth_token`.

**Important limitation:** user records are stored in PostgreSQL, but learner login sessions on this branch are not. A server restart or a second server instance without the same in-memory Map will not recognize an existing learner token. The PostgreSQL `user_sessions` implementation on `feature/persistent-auth-sessions` is not integrated into this branch. Do not describe Puddle authentication as restart-persistent until that backend change is deliberately integrated and verified.

### Confirmed success response shapes

- `POST /api/auth/login` and `POST /api/auth/register`: `{ success: true, token, user: { id, fullName, email, phone }, access }`.
- `GET /api/me` without a recognized session: `{ authenticated: false }` (HTTP 200).
- `GET /api/me` with a recognized session: `{ authenticated: true, user: { id, fullName, email, phone, createdAt }, access }`.
- `GET /api/live-token`: on success, `{ success: true, token, model, learner, access }`; access denial and provider failures return error payloads instead.
- `POST /api/speaking/upload`: on success, `{ success: true, evaluated: true, level, evaluation }`; the evaluation contains transcript, rubric scores and feedback.
- `POST /api/speaking/results`: saves a completed mock result; `GET /api/speaking/results` returns `{ success: true, results: [{ id, result, createdAt }] }`.

These are source-defined response contracts, not live staging responses. Browser smoke tests intercept API traffic and do not prove real PostgreSQL, Gemini, microphone, or restart behavior.
