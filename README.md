# 🐞 Incident Tracker

[![CI](https://github.com/joselfv1979/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/joselfv1979/incident-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A web application to **register, assign, track and resolve incidents** for a development or support team.

Anyone can create an account (with email verification) and report a problem. Agents assign it, move it through a status workflow, discuss it in comments (including internal notes) and consult statistics. Every change is kept in a history.

## Screenshots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/incidents-dark.png">
  <img alt="The incident list with filters, status and priority badges" src="docs/screenshots/incidents-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/incident-detail-dark.png">
  <img alt="An incident with its details, status actions and the activity timeline" src="docs/screenshots/incident-detail-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/statistics-dark.png">
  <img alt="The statistics page with the trend chart and a tooltip" src="docs/screenshots/statistics-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/statistics-chart-dark.png">
  <img alt="The trend chart with the values of a day" src="docs/screenshots/statistics-chart-light.png" width="100%">
</picture>

<details>
<summary>More screenshots</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/users-dark.png">
  <img alt="The user administration page" src="docs/screenshots/users-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/login-dark.png">
  <img alt="The login page" src="docs/screenshots/login-light.png" width="50%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/incidents-mobile-dark.png">
  <img alt="The incident list on a phone" src="docs/screenshots/incidents-mobile-light.png" width="30%">
</picture>

</details>

## Features

- **Open registration with email verification**, and JWT authentication.
- **Roles**: `USER` reports and follows their own incidents, `AGENT` works on all of them, `ADMIN` also manages roles.
- **Incidents** with status workflow (`OPEN → IN_PROGRESS → IN_REVIEW → RESOLVED → CLOSED`, with reopening), priority, category and assignee.
- **Search and filters** by text, status, priority, assignee and dates, with pagination. Filters live in the URL.
- **Comments**, including **internal notes** visible only to staff, with editing and deletion.
- **Change history**, shown with the comments in a single timeline.
- **Statistics** for staff: totals, workload per assignee, created vs resolved per day and average resolution time.
- **Interactive API documentation** (OpenAPI and Swagger UI).

## Tech stack

| Layer | Technology |
|-------|-----------|
| Backend | Java 21, Spring Boot 4, Spring Data JPA, Spring Security (JWT), Bean Validation, Spring Mail |
| Database | PostgreSQL 16, Flyway migrations |
| Frontend | Vue 3 (Composition API), TypeScript, Vite, Pinia, Vue Router, pnpm |
| Tests | JUnit 5, Mockito, Testcontainers · Vitest, Vue Test Utils · Playwright |
| Tooling | Docker Compose, GitHub Actions, Dependabot, ESLint, Oxlint, Prettier |

## Quick start

### Requirements

- Java 21 or newer
- Node.js 20.19 or newer and [pnpm](https://pnpm.io) (the version is pinned in `frontend/package.json`)
- Docker or Podman

### Run it

```bash
git clone https://github.com/joselfv1979/incident-tracker.git
cd incident-tracker

# 1. Configuration: edit .env and set at least JWT_SECRET (openssl rand -base64 48)
cp .env.example .env

# 2. PostgreSQL and a development mail server
docker compose up -d db mailpit

# 3. Backend, http://localhost:8080
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run
```

In another terminal:

```bash
# 4. Frontend, http://localhost:5173
cd frontend
pnpm install
pnpm dev
```

| What | Where |
|------|-------|
| Application | http://localhost:5173 |
| API documentation | http://localhost:8080/swagger-ui.html |
| Emails sent by the application (Mailpit) | http://localhost:8025 |

Register an account in the application and open the verification link from Mailpit. The administrator defined by `ADMIN_EMAIL` and `ADMIN_PASSWORD` is created at startup; it can promote users to agents with `PATCH /api/users/{id}/role` (see the API documentation).

The development servers proxy `/api` to the backend, so the browser only talks to one origin.

## Configuration

The backend reads its configuration from environment variables. `.env.example` lists them with development values, and `.env` is ignored by Git.

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_URL` | PostgreSQL JDBC URL | none |
| `DB_USER`, `DB_PASSWORD` | Database credentials | none |
| `DB_NAME` | Database name used by Docker Compose | `incidents` |
| `JWT_SECRET` | Key that signs the tokens, at least 32 bytes | none |
| `JWT_EXPIRATION` | Token lifetime | `1h` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Administrator created at startup if it does not exist | none |
| `MAIL_HOST`, `MAIL_PORT` | SMTP server | `localhost`, `1025` |
| `MAIL_FROM` | Sender of the emails | `no-reply@incident-tracker.local` |
| `APP_BASE_URL` | Frontend URL used in the emailed links | `http://localhost:5173` |
| `VERIFICATION_TOKEN_TTL` | Lifetime of a verification link | `24h` |
| `VERIFICATION_RESEND_COOLDOWN` | Minimum time between verification emails | `60s` |
| `API_DOCS_ENABLED` | Serve the OpenAPI specification and Swagger UI | `true` |
| `SERVER_PORT` | Backend port | `8080` |
| `DEMO_ENABLED` | Also enabled by the demo profile | `false` |
| `DEMO_RESET_TIME` | Reset de database each 4 hours | `04:00` |
| `DEMO_ZONE` | Time zone | `Europe/Madrid` |

The values in `.env.example` are for local development. **Any public deployment must use its own random `JWT_SECRET`, a strong administrator password and a real SMTP server.**

## Rate limiting

Registration, login, resending the verification email and verifying an email are
rate limited per client address, and failed logins are limited per account:

| What | Limit |
|------|-------|
| Login, per address | 20 per 5 minutes |
| Failed logins, per account | 10 per 15 minutes (the account is locked for that time) |
| Registration, per address | 5 per hour |
| Resend verification, per address | 5 per hour |
| Verify email, per address | 20 per hour |

Refused requests get `429 Too Many Requests` with a `Retry-After` header. The limits
are in `application.properties` (`app.rate-limit.*`) and can be turned off with
`RATE_LIMIT_ENABLED=false`, which is handy for local experiments.

The counters live in memory: they reset when the application restarts and are not
shared between instances. With several instances, move the limit to a shared store
or to the reverse proxy.

**Behind a reverse proxy**, every request arrives from the proxy's address unless
Spring is told to trust the forwarding headers, and then the limit would apply to
all users together. Set `SERVER_FORWARD_HEADERS_STRATEGY=native`, make sure the
proxy overwrites `X-Forwarded-For` (never appends to what the client sent) and that
the application is only reachable through the proxy. Otherwise a client could
invent the header and bypass the limit.

## Project structure

```
incident-tracker/
├── backend/        Spring Boot REST API (packages: auth, user, incident, comment, history, stats...)
├── frontend/       Vue 3 single-page application
├── e2e/            Playwright end-to-end tests, with their own isolated environment
├── docs/           Project documentation
├── .github/        CI workflow, issue forms, pull request template and Dependabot
└── docker-compose.yml   PostgreSQL and Mailpit for development
```

`docs/PROJECT_OVERVIEW.md` explains the purpose, the structure, the entities and relationships, the learning objectives and the roadmap in more detail.

## API documentation

With the backend running, the interactive documentation is at http://localhost:8080/swagger-ui.html and the OpenAPI specification at http://localhost:8080/v3/api-docs.

To try the protected endpoints, call `POST /api/auth/login`, copy the `accessToken`, click **Authorize** and paste it. Set `API_DOCS_ENABLED=false` to turn the documentation off.

## Running the tests

```bash
# Backend: needs Docker or Podman. It starts its own PostgreSQL with Testcontainers,
# so neither .env nor the development database are needed.
cd backend && ./mvnw verify

# Frontend
cd frontend && pnpm lint && pnpm build && pnpm test:unit --run
```

### End-to-end tests

The `e2e/` folder holds Playwright tests that drive a real browser against the whole system. They use their own isolated environment (PostgreSQL on 5433, Mailpit on 8026, backend on 8081 and frontend on 5174), so they do not touch the development data.

```bash
cd frontend && pnpm install        # once
cd ../e2e
pnpm install
pnpm exec playwright install chromium
pnpm services:up
pnpm test
pnpm report                        # HTML report
pnpm services:down
```

## Demo mode

The demo is meant to be explored in a few seconds, with no registration and no data to
create. It runs the same application in a mode where:

- Six made-up users and fifteen incidents over four weeks are created when it starts
  with an empty database: different statuses and priorities, comments, an internal note
  and statistics with activity.
- The login page offers one-click access as an administrator, an agent or a user.
  There are no passwords to share: the access exists only in demo mode.
- Registration is disabled (there is no mail server and the content is public).
- The data is reset every day at `DEMO_RESET_TIME` (`04:00` in `DEMO_ZONE`). The ids
  stay the same, so an open session keeps working after a reset.
- A banner says it is a demo and when it resets.

### Try it locally

The demo has a database of its own, in its own container, so it never touches your
development data:

```bash
# 1. The demo database: port 5434, in memory, empty on every start
docker compose -f docker-compose.demo.yml up -d --wait

# 2. The backend with the "demo" profile (JWT_SECRET still comes from .env)
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo

# 3. The frontend, as usual (in another terminal)
cd frontend && pnpm dev
```

Stop the development backend first: both use port 8080. When you are done:

```bash
docker compose -f docker-compose.demo.yml down
```

The demo deletes and recreates everything every day, so it **refuses to start, and
refuses to reset, on a database that holds anything but demo data**. If you see that
error, you are pointing it at the wrong database. Do not set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in the demo either: the reset would delete that administrator.

| Database | Port | Used by |
|----------|------|---------|
| `incidents` | 5432 | Development (`docker-compose.yml`) |
| `e2e` | 5433 | End-to-end tests (`e2e/docker-compose.yml`) |
| `incidents_demo` | 5434 | The demo (`docker-compose.demo.yml`) |

The screenshots in this README are taken from the demo, so they show what a visitor
sees.

### Screenshots

The images in `docs/screenshots/` are generated, not drawn by hand: a Playwright
script uses the demo mode in the isolated end-to-end environment and photographs
the application in the light and dark themes. Run it again when the interface
changes visibly:

```bash
cd e2e
pnpm screenshots
pnpm services:down
```

It needs Docker (or Podman) and replaces the images in `docs/screenshots/`.
Commit them only when they really changed: every version stays in the history.

## Status

The functional product is complete: authentication and registration, incident management, history and comments, and statistics. The quality phase is under way (integration tests with Testcontainers, API documentation and end-to-end tests are done).

Still to do before a public deployment: rate limiting, production configuration (SMTP, secrets, HTTPS), Dockerfiles and a user administration screen. The full roadmap is in [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: it explains the workflow (one branch and one pull request per task, Conventional Commits), the checks that must pass and the project conventions.

## License

This project is licensed under the [MIT License](LICENSE).
