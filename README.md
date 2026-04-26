# Restaurant reservation — Docker scaffold

This repo contains a minimal Docker-based scaffold for the course project.

Quick start (from repository root):

```bash
cp .env.example .env
docker-compose up --build
```

Environment notes:
- The backend now reads auth/session/rate-limit settings from `.env`.
- `./.env.production.example` is included as a production-oriented template.
- For production-like setup, set at least:
	- `NODE_ENV=production`
	- `TRUST_PROXY=1` (when behind reverse proxy)
	- strong `JWT_SECRET` and `REFRESH_TOKEN_PEPPER`
	- exact public `CLIENT_ORIGIN` value(s)
- Time-based env values that end with `_MS` must be numeric milliseconds.

- Backend: http://localhost:3000/api/health
- Frontend (static): http://localhost:7400/

Notes:
- MongoDB image: `mongo:8.0.17` (container `mongo:27017`)
- Backend Node: `node:24` (LTS) (see `server/Dockerfile`)
- Frontend served by `nginx` (see `client/Dockerfile`)

Next steps I can do for you:
- seed demo data into MongoDB
- implement authentication and session handling
- add REST endpoints for Reservations, Users, Restaurants

Current backend API now includes a first database implementation for a simplified reservation model:

- `POST /api/restaurants`
- `GET /api/restaurants`
- `POST /api/restaurants/:restaurantId/capacity-slots/bulk`
- `GET /api/restaurants/:restaurantId/capacity-slots?from=...&to=...`
- `POST /api/reservations`
- `POST /api/reservations/:reservationId/cancel`

Model summary:
- Admins set accepted guest count per hour slot.
- Reservations consume guest capacity from those slots.
- Reservation preferences are stored (`seatingArea`, `specialOccasion`, `notes`).
- Restaurant services are stored on the restaurant document.

Detailed model document: `docs/database-plan.md`.

Development workflow (simple — dev mode runs from main compose):

1. Create `.env` then start the stack using standard Docker Compose commands.

```bash
# create .env if missing
cp .env.example .env

# stop existing, build images and start detached
docker compose down --volumes --remove-orphans
docker compose up --build -d

# or run in foreground to see logs
docker compose up --build
```

- The backend image installs dependencies at build time, so you normally don't need to run `npm install` on the host.
- If you prefer installing dependencies on the host (for iterative development), run in `server`:

```bash
cd server
npm ci
```

After host install, the container will use the host `node_modules` if you choose to bind-mount in a development workflow.
