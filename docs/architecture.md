# WorkTrack codebase

## Repository layout

- `client/` contains the Vite/React application.
- `server/` contains the Express API and MongoDB models.
- `docs/` contains architecture and maintenance notes.

## Frontend

- `client/src/main.jsx` mounts the React application and global stylesheet.
- `client/src/App.jsx` owns application navigation, authenticated session state, and page composition.
- `client/src/hooks/useWorkTrackData.js` owns API-backed dashboard and record state, loading/errors, and automatic refresh.
- `client/src/components/` contains reusable interface controls.
- `client/src/Management.jsx` currently contains the application screens and their feature-specific UI.
- `client/src/api.js` is the shared Axios client. Feature code should use it rather than creating separate HTTP clients.
- `client/src/index.css` contains Tailwind directives and global theme styles.

The UI is being modularized incrementally; keep changes focused and preserve existing page behavior while extracting components and state logic.

## Backend

- `server/src/index.js` loads environment configuration and starts the server.
- `server/src/server.js` configures DNS, connects to MongoDB, ensures the initial admin exists, and starts listening.
- `server/src/app.js` composes Express middleware and mounts API routers.
- `server/src/routes/` contains resource routers under `/api`.
- `server/src/controllers/` is the intended home for request/response orchestration as route modules are split further.
- `server/src/services/` contains reusable business operations that do not belong in HTTP setup.
- `server/src/models.js` defines Mongoose schemas and models.
- `server/src/middleware/` contains authentication, async forwarding, and shared error handling.

### API route prefixes

| Prefix | Responsibility |
| --- | --- |
| `/api/auth` | Login, registration, and account profile |
| `/api/users` | Employee administration |
| `/api/clients` | Client records |
| `/api/plans` | Service plans |
| `/api/projects` | Client projects |
| `/api/tasks` | Project tasks and activity |
| `/api/workflows` | Monthly plan-feature checklist and reporting |
| `/api/dashboard` | Dashboard summaries |

### Adding API behavior

1. Add resource endpoints to the matching router in `server/src/routes/`.
2. Keep authentication and role checks in middleware.
3. Wrap asynchronous handlers with `asyncHandler` so rejected promises reach the shared error handler.
4. Put reusable business rules in `server/src/services/`; keep HTTP status codes and response shapes at the route/controller boundary.
5. Add focused tests under `server/test/`.

API errors use a JSON object with a `message` field. Known validation and malformed-JSON errors return 400, duplicate-key conflicts return 409, unknown routes return 404, and unexpected failures return a generic 500 response.

Public employee registration is disabled by default and always disabled when `NODE_ENV=production`. It can only be enabled for non-production environments with `ALLOW_PUBLIC_REGISTRATION=true`. Production employee accounts should be created by an administrator. Employee client and project reads are limited to clients assigned to that employee.

## Validation

- Run backend tests with `cd server && npm test`.
- Build the frontend with `cd client && npm run build`.
- Keep generated `client/dist/` output out of source changes unless deployment explicitly requires it.
