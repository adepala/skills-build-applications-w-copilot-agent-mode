# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Implement React route components in `octofit-tracker/frontend/src/components` using the shared API client for every request. Keep rendering and state presentation separate from API transport and use Bootstrap for accessible loading, success, empty, and error states.
- Logic tier decision: Keep Express routes as thin HTTP adapters and implement validation and capability behavior in explicit functions in `octofit-tracker/backend/src/services/octofitService.ts`. Return deliberate 4xx responses for invalid input instead of allowing database cast errors or internal failures.
- Data tier decision: Define required Mongoose fields and defaults in the models, use the shared database configuration, and keep stable demo records idempotent through upserts in `octofit-tracker/backend/src/scripts/seed.ts`.
- Activity tracking approach: Validate and convert IDs, verify that referenced users and teams exist, require activity fields, compute positive points from minutes or established activity rules, set `occurredAt`, and store the result through Mongoose.
- Team management approach: Validate that a team name is present and mascot plus members are supplied or defaulted as appropriate. Create teams through the team service and expose existing members without clearing unrelated data.
- Leaderboard approach: Aggregate `Activity.points` by team, return teams ordered by descending total points, and assign a 1-based rank to each leaderboard entry.
- Workout suggestions approach: Find the user by the URL-decoded email, consider their fitness goal and recent activity pattern, select workouts with a matching focus, include a clear reason, and return a 404 for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — Fails indicate missing Mongoose required fields or defaults, broken seed relationships, or seed behavior that is not idempotent.
- API command: `npm run test:api --prefix octofit-tracker/backend` — Fails indicate missing route/service behavior, incorrect validation or 4xx responses, incorrect activity or team persistence, or wrong leaderboard/workout results.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — Fails indicate missing route rendering, incorrect shared API usage, or absent loading, empty, success, or accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — Fails indicate Express, Mongoose, or TypeScript compilation errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — Fails indicate React, router, shared-client, Bootstrap, or TypeScript/Vite compilation errors.
