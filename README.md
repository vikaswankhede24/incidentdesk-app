# IncidentDesk (MERN Stack)

Full-stack incident response console built on the **MERN** stack (**MongoDB + Mongoose**, **Express**, **React + Vite + Tailwind CSS**, **Node.js**) in plain JavaScript.

## Architecture

- `server/` — Node.js + Express REST API and Mongoose models (`server/src/index.js`)
- `client/` — React + Vite + React Router + Tailwind CSS v4 frontend (`client/src/App.jsx`)

## Screens

- Overview dashboard (`/`)
- Incidents list with filters (`/incidents`)
- Incident details — acknowledge, resolve, close, assign owner, activity log (`/incidents/:id`)
- Report incident (`/incidents/new`)
- Resolution log with CSV export (`/history`)
- Team members and on-call schedule (`/team`)
- Team settings — notifications, Slack/Zoom integrations, escalation policies, alert channels (`/settings`)

## Screenshots

### Overview

![Overview dashboard](docs/screenshots/overview.png)

### Incidents

![Incidents list with filters](docs/screenshots/incidents.png)

### Resolution Log

![Resolution log](docs/screenshots/resolution-log.png)

### Team

![Team members and on-call](docs/screenshots/team.png)

### Report Incident

![Report new incident form](docs/screenshots/report-incident.png)

## Setup

```bash
npm run install:all
cp .env.example .env   # then set DATABASE_URL (MongoDB) and AUTH_SECRET
npm run db:seed
npm run dev
```

- Frontend (Vite): [http://localhost:5173](http://localhost:5173)
- Backend API (Express): [http://localhost:5000](http://localhost:5000)

Demo login: `jane.d@incidentdesk.com` / `password123`

## Production Build

```bash
npm run build
npm start
```

When `client/dist` exists, Express serves the built React app and all `/api/*` endpoints from `PORT` (default `5000`).

## API

All routes except `POST /api/auth/login` and `POST /api/auth/signup` require the session cookie.

- `POST /api/auth/signup` `{ name, email, password }` (public, password min 8 characters, signs the user in)
- `POST /api/auth/login` `{ email, password }`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/incidents` query: `q`, `status`, `severity`, `ownerId`, `page`, `scope`
- `POST /api/incidents` `{ title, description, severity, service }`
- `GET /api/incidents/export` query: `status`
- `GET /api/incidents/:id`
- `PATCH /api/incidents/:id` `{ action: "acknowledge" | "resolve" | "close" }` or `{ status, ownerId }`
- `POST /api/incidents/:id/updates` `{ body }`
- `GET/POST /api/team`
- `GET/PUT /api/settings`
- `POST/PATCH/DELETE /api/settings/channels`
- `POST/PATCH/DELETE /api/settings/policies`
- `GET /api/stats`

## Working on this project with CodeZero (VS Code extension)

[CodeZero](https://marketplace.visualstudio.com/) (also written Code0) is an optional VS Code extension that indexes repositories into a code graph and gives a coding agent that context. It is not required to run IncidentDesk. Indexing runs locally and only a map of symbols, routes and dependencies is shared with your organisation, not your source files. It needs a Frigga account in an organisation, and chats through a free OpenRouter account or a coding-agent CLI you already have (Claude Code, Codex, Copilot CLI, Cursor).

### Setup for this repo

1. Install CodeZero in VS Code (1.90 or newer) and sign in.
2. Open this folder, then in the Files view click `+` (**Code Zero: Add a Repository to Your Team's Graph**).
3. Run **Code Zero: Show Indexing Status** until indexing finishes.

### Where it helps in IncidentDesk

| CodeZero feature | Use in this project |
| --- | --- |
| Code Graph | See how `client/src/pages` calls the Express routes in `server/src/routes`, and what depends on the Mongoose models in `server/src/models` before changing them. |
| Functions (trace) | Follow one request end to end, e.g. `PATCH /api/incidents/:id` from `IncidentActions.jsx` through `routes/incidents.js` and `lib/incidents.js` to the `Incident` and `IncidentUpdate` models. |
| Chat | Ask where something lives (`session.js`, `middleware/auth.js`, the escalation policy settings) without grepping. |
| Git Tree | Visual history, blame and conflict resolution for the repo. |
| Plans and Tasks | Plan larger changes first (for example on-call rotation, notification channels or a new incident status), approve, then let the agent build phase by phase. |

### Built-in specialist agents worth using here

- **Security Reviewer**: check the session-cookie auth (`server/src/lib/session.js`, `middleware/auth.js`), password handling, CORS settings, and that `.env` is gitignored.
- **Bug Hunter**: debug incident status transitions (acknowledge, resolve, close) and pagination or filter issues on `/api/incidents`.
- **Test Writer**: the project has no tests yet; good first targets are the incident lifecycle routes and auth.
- **PR Reviewer** and **Git Helper**: review a branch before raising a PR and untangle merges or rebases.

### Suggested workflow and modes

- Use **Planned** mode for changes that touch both `server/` and `client/`, so nothing is edited until you approve the plan.
- Use **Normal** mode for small fixes, confirming each edit.
- Keep **Coffee** mode for approved plans only; it makes no commits or pushes outside the plan.
- Custom skills can go in `.agents/skills` in this repo, for example a skill describing the incident lifecycle and API conventions.

### Settings

If your checkouts live outside your home directory, add the folder to `code0.repoScanRoots`. Logs are under View, then Output, then CodeZero.
