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
| Voice AI | `./voice.html` | Opens the legacy live voice assistant; runtime audio is not verified by this static build |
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

## Preview

Preview URL when this branch is served by a configured preview host:

`/puddle-redesign/`

This documentation change does not deploy the branch, change production data, or alter payment/authentication policy.
