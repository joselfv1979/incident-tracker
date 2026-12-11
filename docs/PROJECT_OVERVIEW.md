# Incident Tracker — Project Overview

**English** | [Español](PROJECT_OVERVIEW.es.md)

A learning project built step by step: a web application to **register, assign, track and resolve incidents** for a development or support team.

> Status snapshot: December 2026. The product is complete and tested. What is left is publishing it.

## Contents

1. [Purpose](#1-purpose)
2. [Structure](#2-structure)
3. [Entities and relationships](#3-entities-and-relationships)
4. [Learning objectives by stage](#4-learning-objectives-by-stage)
5. [What has been done so far](#5-what-has-been-done-so-far)
6. [What is left to do](#6-what-is-left-to-do)

## 1. Purpose

### The product

Incident Tracker centralizes incident management in one place:

- Any registered user can **report** a problem.
- Agents **assign** it to an owner, move it through a **status workflow** and discuss it in **comments**, including internal notes that the reporter does not see.
- Every change is kept in a **history**, shown together with the comments in a timeline.
- Agents and administrators consult **statistics**: workload, trends and resolution times.
- Administrators manage the **roles** of the users from the application.

### The roles

| Role | Who they are | What they do |
|------|--------------|--------------|
| `USER` | Whoever reports problems | Creates incidents, follows and comments on their own, reopens their resolved ones |
| `AGENT` | Member of the development or support team | Sees all incidents, changes status and priority, assigns, writes internal notes, sees statistics |
| `ADMIN` | An agent who also administers the system | Everything an agent does, plus managing roles and moderating comments |

Registration is **open**, with **email verification**: everybody starts as `USER`, and an administrator promotes the people who join the team. A **demo mode** with sample data and one-click access lets anyone explore the application in seconds.

### The goal behind the product

The project is also a **portfolio and learning vehicle**. It is built the way a professional team would work: one branch and one pull request per task, automated checks on every change, security considered from the start, and decisions that can be explained and defended.

## 2. Structure

### Technology stack

| Layer | Technology |
|-------|------------|
| Backend | Java 21, Spring Boot 4, Spring Web, Spring Data JPA, Spring Security (OAuth2 resource server, JWT with HS256), Bean Validation, Lombok, Spring Mail |
| Database | PostgreSQL 16, Flyway migrations |
| Frontend | Vue 3 (Composition API), TypeScript, Vite, Pinia, Vue Router, Tailwind CSS, pnpm |
| Quality | JUnit 5, Mockito, Testcontainers · Vitest, Vue Test Utils · Playwright with axe · ESLint, Oxlint, Prettier |
| Tooling | Docker Compose, GitHub Actions, Dependabot |

### Repository layout

```
incident-tracker/
├── backend/                         Spring Boot REST API
│   ├── src/main/java/com/jose/backend/
│   │   ├── auth/                    Login, registration, email verification, JWT
│   │   ├── comment/                 Incident comments, internal notes
│   │   ├── common/                  Error handling, pagination
│   │   ├── config/                  Security, JWT and OpenAPI configuration
│   │   ├── demo/                    Demo mode: sample data, one-click access, daily reset
│   │   ├── health/                  Health check
│   │   ├── history/                 Change history (written by an event listener)
│   │   ├── incident/                Incidents, workflow, filters
│   │   ├── ratelimit/               Rate limiting
│   │   ├── stats/                   Statistics queries
│   │   └── user/                    Users, roles, current user
│   ├── src/main/resources/          Configuration, "demo" profile and Flyway migrations (V1 to V5)
│   └── src/test/                    Unit and integration tests
├── frontend/                        Vue 3 single-page application
│   └── src/                         api, components, composables, router, stores, styles, utils, views
├── e2e/                             Playwright tests (application, demo, accessibility) and screenshots
├── docs/                            Documentation, screenshots and the translations check
├── .github/                         CI workflow, issue forms, pull request template, Dependabot
├── docker-compose.yml               PostgreSQL and Mailpit for development
├── docker-compose.demo.yml          The database of the demo
├── .env.example                     Variables the application needs
└── README.md  CONTRIBUTING.md  LICENSE
```

### API at a glance

| Area | Endpoints |
|------|-----------|
| Health | `GET /api/health` |
| Authentication | `POST /api/auth/login` · `POST /api/auth/register` · `POST /api/auth/verify-email` · `POST /api/auth/resend-verification` · `GET /api/auth/me` |
| Users | `GET /api/users` (admin) · `GET /api/users/assignable` (staff) · `PATCH /api/users/{id}/role` (admin) |
| Incidents | `POST /api/incidents` · `GET /api/incidents` (filters, sorting, pagination) · `GET /api/incidents/{id}` · `PUT /api/incidents/{id}` · `PATCH /api/incidents/{id}/status` · `PATCH /api/incidents/{id}/assignee` |
| History | `GET /api/incidents/{id}/history` |
| Comments | `GET` and `POST /api/incidents/{id}/comments` · `PUT` and `DELETE /api/incidents/{id}/comments/{commentId}` |
| Statistics (staff) | `GET /api/stats/summary` · `GET /api/stats/trend` · `GET /api/stats/resolution-time` |
| Demo | `GET /api/demo/status` · `POST /api/demo/login` (only in demo mode) |

### Frontend routes

`/login` · `/register` · `/verify-email` · `/incidents` · `/incidents/new` · `/incidents/:id` · `/incidents/:id/edit` · `/stats` (staff) · `/admin/users` (administrators) · a "Page not found" page for any other address.

### Key design decisions

- **Stateless API**: JWT in the `Authorization` header, no sessions and no cookies, so no CSRF.
- **Roles are read from the database on every request**, not from the token, so a role change or a deleted account takes effect immediately.
- **Visibility rules live in the backend.** A user asking for somebody else's incident gets `404`, as if it did not exist. The UI only hides what the backend would reject.
- **History through events**: `IncidentService` publishes an `IncidentChanged` event and a listener in the `history` package stores it in the same transaction.
- **Verification emails are sent after the transaction commits**, and only a hash of the token is stored.
- **Rate limiting** per address on registration, login and verification, and per account on failed logins, with a sliding window in memory. IPv6 clients are grouped by their /64 prefix, and the forwarding headers are never read by hand.
- **Demo mode** on a database of its own, with sample data created through the real services, a daily reset that keeps the ids (so open sessions survive) and a guard that refuses to run on a database holding anything else.
- **Statistics are aggregated in the database**, in UTC, and drawn without a charting library: the chart can be read with the keyboard and has a data table.
- **Design system**: color tokens for a light and a dark theme, accessible contrast and visible focus. Accessibility is part of the tests: the end-to-end tests run axe on the main pages in both themes.
- **Tests use a throwaway PostgreSQL** started by Testcontainers.

### Working conventions

- One branch per task: `feat/…`, `fix/…`, `docs/…`, `test/…`, `chore/…`, `ci/…`, `refactor/…`.
- Commits and pull request titles follow Conventional Commits.
- Every pull request uses the template, passes the CI checks and is merged with **squash and merge** into `main`.
- The English documents are the source and each one has a Spanish translation next to it.

## 3. Entities and relationships

### Diagram

```mermaid
erDiagram
    USERS ||--o{ INCIDENTS : "reports (reporter_id)"
    USERS |o--o{ INCIDENTS : "is assigned (assignee_id)"
    INCIDENTS ||--o{ COMMENTS : has
    USERS ||--o{ COMMENTS : writes
    INCIDENTS ||--o{ INCIDENT_HISTORY : "changes recorded in"
    USERS ||--o{ INCIDENT_HISTORY : "performs (actor_id)"
    USERS ||--o{ EMAIL_VERIFICATION_TOKENS : owns

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role
        boolean email_verified
        timestamptz created_at
    }
    INCIDENTS {
        bigint id PK
        varchar title
        text description
        varchar status
        varchar priority
        varchar category
        bigint reporter_id FK
        bigint assignee_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz resolved_at
    }
    COMMENTS {
        bigint id PK
        bigint incident_id FK
        bigint author_id FK
        text body
        boolean internal
        timestamptz created_at
        timestamptz edited_at
    }
    INCIDENT_HISTORY {
        bigint id PK
        bigint incident_id FK
        bigint actor_id FK
        varchar field
        varchar old_value
        varchar new_value
        timestamptz created_at
    }
    EMAIL_VERIFICATION_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz used_at
        timestamptz created_at
    }
```

### The entities

| Entity | Table | What it represents |
|--------|-------|--------------------|
| `User` | `users` | A person with an account. The table is plural because `user` is reserved in PostgreSQL |
| `Incident` | `incidents` | A reported problem, with a status, a priority, a reporter and an optional assignee |
| `Comment` | `comments` | A message on an incident. It can be an internal note, visible only to staff |
| `IncidentHistory` | `incident_history` | One recorded change of an incident: what changed, from what, to what and who did it |
| `EmailVerificationToken` | `email_verification_tokens` | A single-use, expiring token to confirm an email address. Only its SHA-256 hash is stored |

### The relationships

| Relationship | Meaning | On delete |
|--------------|---------|-----------|
| `users` 1 — N `incidents` (reporter) | Every incident has exactly one reporter | Not allowed: a user with incidents cannot be deleted |
| `users` 0..1 — N `incidents` (assignee) | An incident may have an owner, who must be an agent or an administrator | Not allowed |
| `incidents` 1 — N `comments` | A thread per incident | Comments are deleted with the incident |
| `users` 1 — N `comments` (author) | Who wrote it | Not allowed |
| `incidents` 1 — N `incident_history` | The audit trail of an incident | History is deleted with the incident |
| `users` 1 — N `incident_history` (actor) | Who made the change | Not allowed |
| `users` 1 — N `email_verification_tokens` | A user may have several tokens, only the latest is valid | Tokens are deleted with the user |

### Enumerations

They are stored as strings with `CHECK` constraints, so adding a value is a one-line migration.

| Enumeration | Values |
|-------------|--------|
| `Role` | `USER`, `AGENT`, `ADMIN` |
| `IncidentStatus` | `OPEN`, `IN_PROGRESS`, `IN_REVIEW`, `RESOLVED`, `CLOSED` |
| `IncidentPriority` | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |
| `ChangedField` (history) | `CREATED`, `STATUS`, `PRIORITY`, `ASSIGNEE`, `TITLE`, `DESCRIPTION`, `CATEGORY` |

### Status workflow

| From | To |
|------|----|
| `OPEN` | `IN_PROGRESS` |
| `IN_PROGRESS` | `IN_REVIEW`, `OPEN` |
| `IN_REVIEW` | `RESOLVED`, `IN_PROGRESS` |
| `RESOLVED` | `CLOSED`, `OPEN` (reopen) |
| `CLOSED` | `OPEN` (reopen) |

Any other transition returns `409`. `resolved_at` is set when an incident is resolved and cleared when it is reopened. A reporter can only reopen their own resolved incidents.

### Permissions

| Action | USER | AGENT | ADMIN |
|--------|:----:|:-----:|:-----:|
| Create an incident | ✅ | ✅ | ✅ |
| See incidents | own only | all | all |
| Edit title, description and category | own, while open | all | all |
| Change the priority | ❌ | ✅ | ✅ |
| Change the status | reopen own resolved | ✅ | ✅ |
| Assign an incident | ❌ | ✅ | ✅ |
| Comment | on visible incidents | ✅ | ✅ |
| Write or see internal notes | ❌ | ✅ | ✅ |
| Edit a comment | own | own | own |
| Delete a comment | own | own | any |
| See statistics | ❌ | ✅ | ✅ |
| List users and change roles | ❌ | ❌ | ✅ (not their own role) |

### Migrations

| Version | Content |
|---------|---------|
| `V1__init` | Users, incidents, comments and history, with constraints and indexes |
| `V2__email_verification` | `users.email_verified` and the verification tokens table |
| `V3__backfill_incident_history` | A "created" entry for incidents that existed before the history |
| `V4__comment_internal_and_edited` | `comments.internal` and `comments.edited_at` |
| `V5__stats_indexes` | Indexes on `created_at` and `resolved_at` |

## 4. Learning objectives by stage

For each stage: what you practice, and a question to check that you can explain it without looking.

### Stage 0 — Repository, workflow and security basics

**Objectives**

- Work with branches, pull requests and squash merges, and write Conventional Commits.
- Configure the repository: `.gitignore`, `.editorconfig`, `.gitattributes`, license and templates.
- Set up continuous integration with GitHub Actions and protect `main` with required checks.
- Reduce supply-chain risk: pnpm with a release quarantine and blocked install scripts, Dependabot with a cooldown, least-privilege workflow permissions.
- Keep a personal project isolated from a work environment.

**Self-check:** why does squash merge make `git branch -d` complain, and why is that safe?

### Stage 1 — Relational modeling and persistence

**Objectives**

- Design tables, keys, constraints and indexes.
- Evolve a schema with versioned Flyway migrations, and never edit an applied one.
- Map tables to JPA entities with lazy relationships, and understand why `ddl-auto=validate` is the companion of Flyway.

**Self-check:** what happens if you modify `V1__init.sql` after it has been applied?

### Stage 2 — Authentication and authorization

**Objectives**

- Hash passwords with BCrypt and issue and validate JWTs with Spring Security.
- Authorize by role, reading roles from the database instead of the token.
- Build open registration with email verification: random single-use tokens stored as hashes, expiry, resend cooldown, and responses that do not reveal which emails exist.
- On the frontend: a Pinia auth store, route guards, an HTTP client that reacts to `401`, and avoiding open redirects.

**Self-check:** why does login answer the same way for an unknown email and a wrong password?

### Stage 3 — REST API and state machine

**Objectives**

- Design endpoints, DTOs and validation, and handle errors consistently with `ProblemDetail`.
- Model a workflow as an explicit state machine, with the rules in one testable place.
- Enforce visibility by role, answering `404` instead of `403` to avoid leaking existence.
- Build dynamic filters with JPA Specifications, escape search text and whitelist sort fields.

**Self-check:** why is the sort field restricted to a closed list?

### Stage 4 — Domain events and audit trails

**Objectives**

- Decouple modules with Spring events, choosing between a plain listener and an after-commit listener.
- Record an audit trail atomically with the change it describes.
- Merge two sources of data into one chronological timeline, and handle partial failures in the UI.

**Self-check:** why is the history written inside the transaction while the verification email is sent after it?

### Stage 5 — Aggregation and data visualization

**Objectives**

- Aggregate in the database with JPQL, native queries and projections, and handle time zones deliberately.
- Draw charts without a library, and make them accessible: not relying on color alone, a data table, and keyboard reading.

**Self-check:** why is it better to count in SQL than to load every incident into Java?

### Stage 6 — Quality: testing and documentation

**Objectives**

- Test against a real database with Testcontainers, sharing one container across the whole run.
- Document the API with OpenAPI, and write end-to-end tests of the main flows that also run in CI.
- Write contribution guidelines and keep the documentation in two languages in sync.

**Self-check:** why is a real PostgreSQL better than an in-memory database for these tests?

### Stage 7 — Interface design and accessibility

**Objectives**

- Build a design system with Tailwind: color tokens, light and dark themes, reusable components and no dead CSS.
- Make the interface accessible: contrast, visible focus, skip link, focus moved to the heading after a navigation, accessible names, and automatic checks with axe.
- Handle every state of a screen: loading, empty, error and retry.

**Self-check:** why does the focus move to the heading when the page changes in a single-page application?

### Stage 8 — Hardening and the demo

**Objectives**

- Rate-limit the endpoints that can be abused, and understand the trade-offs: a lock per account lets someone annoy a user, and counters in memory do not scale to several instances.
- Design a public demo: sample data, one-click access with no shared passwords, a daily reset and no registration.
- Protect operations that delete data: the demo refuses to run on a database that holds anything else.

**Self-check:** what could go wrong if the reset of the demo ran against the development database?

### Stage 9 — Deployment

**Objectives**

- Package the application with Docker and choose where to host it.
- Manage secrets outside the repository, serve it over HTTPS behind a reverse proxy, and configure the forwarding headers safely.

**Self-check:** which settings must differ between development and production, and where does each one come from?

## 5. What has been done so far

### Phase 0 — Repository foundations ✅

- Repository configuration, MIT license, Spring Boot and Vue projects with pnpm and its security settings, Docker Compose, CI with required checks on `main`, issue and pull request templates, and Dependabot.
- A dedicated development environment kept apart from the work one.

### Phase 1 — Database and domain ✅

- Migration `V1`, enums, JPA entities and repositories, and a health check that validated the whole chain from browser to database.

### Phase 2 — Authentication ✅

- Login with BCrypt and JWT, role-based security, open registration with email verification and Mailpit for development.
- The users API and the frontend: login, registration and verification, auth store, route guards and session expiry handling.

### Phase 3 — Incident management ✅

- The incident API with filters, workflow rules, assignment and visibility by role, and its screens: list, detail and form.

### Phase 4 — History and comments ✅

- Change history through events, comments with internal notes, and the timeline in the incident detail.

### Phase 5 — Statistics ✅

- The statistics API and the dashboard, with a chart that can be read with the keyboard, plus resilience when the server is unavailable.

### Phase 6 — Quality ✅

- Integration tests on a throwaway PostgreSQL with Testcontainers, OpenAPI documentation with Swagger UI and end-to-end tests with Playwright, including accessibility checks.

### Interface redesign ✅

- Tailwind, a design system with a light and a dark theme, base components, redesigned pages, a skip link, focus management and page titles, a "Page not found" page, and the removal of the legacy CSS.

### Hardening and demo ✅

- Rate limiting with metrics, the user administration page, and the demo mode on its own database with sample data, one-click access and a daily reset.

### Documentation ✅

- README, contribution guide and this overview, screenshots generated from the demo, and Spanish translations of the three documents with a check that keeps them in sync.

### Problems solved along the way

| Problem | Lesson |
|---------|--------|
| A managed enterprise account could not create pull requests | A managed account is tied to its company; use the personal account for personal projects |
| Maven could not download dependencies (TLS errors) | Distinguish network problems from build problems; a corporate network can interfere |
| `Failed to resolve component` with no build error | A missing import in a template is not a compile error; tests that mount the real view catch it |
| CORS errors in development | The Vite proxy keeps a single origin; a stale `VITE_API_URL` bypassed it |
| Logged out when the backend stopped | Only a rejected token should end a session, not any network error |
| End-to-end tests hit the registration rate limit | A protection that works must be turned off where tests legitimately act like an attacker |
| axe flagged a Vue DevTools button | Development tools should not be part of the pages the tests inspect |
| The demo did not seed on the development database | A job that deletes data needs its own database and a guard that refuses to touch anything else |
| `router-link-active` did not apply to sibling routes | Libraries decide by route hierarchy: say what "inside a section" means in your own code |

## 6. What is left to do

### Deployment

- [ ] Choose the hosting: a VPS of your own or a managed platform.
- [ ] Dockerfiles for the backend and the frontend, and a production Compose file with a persistent volume for the database.
- [ ] Production configuration: secrets outside the repository, a reverse proxy with HTTPS and the forwarding headers set safely. A real SMTP server is only needed if registration is open.
- [ ] Expose the rate limit metrics to administrators only.
- [ ] Publish the live demo and link it from the README.

### Optional improvements

- [ ] A Spanish version of the application interface, with a language switch.
- [ ] Clean up expired verification tokens with a scheduled task.
- [ ] Pin GitHub Actions to commit hashes, and decide whether to move the token to an `HttpOnly` cookie (which also needs CSRF protection).
- [ ] A partial-update `PATCH` for incidents, so `PUT` can stay a full replacement.
- [ ] A search box in the user administration, for when there are many users.

### Backlog

- Attachments on incidents.
- Email or webhook notifications.
- Custom labels and categories.
- SLAs and due-date alerts.
- `@user` mentions in comments.
- CSV export.

### Pending decisions

- Whether to adopt a charting library if richer charts are needed.
- Whether to cache the statistics if the data grows.
