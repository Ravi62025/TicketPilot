# TicketPilot - AI-Powered Customer Support Desk

AI-powered customer support desk: customers create tickets and chat with agents in real time, agents and admins manage tickets and users, and AI helps with ticket labelling and reply drafts.

![CI](https://img.shields.io/github/actions/workflow/status/YOUR_GITHUB_USERNAME/TicketPilot/ci.yml?branch=main&label=CI)
![Node](https://img.shields.io/badge/Node-20-green)
![React](https://img.shields.io/badge/React-18-blue)
![Vite](https://img.shields.io/badge/Vite-5-yellow)
![Tailwind](https://img.shields.io/badge/Tailwind-3-teal)
![Express](https://img.shields.io/badge/Express-4-black)
![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas-green)

## Overview

TicketPilot is a full-stack customer support desk application. Customers can create support tickets, track their status, and chat with agents in real time through a Socket.io conversation room. Agents and admins manage tickets across all customers, correct AI-suggested labels (category, priority, sentiment), generate AI reply drafts from help-article content, view dashboards and analytics, and manage user accounts including deactivation. Public help-center articles are available without signing in.

Live demo: Coming soon

## Screenshots

The following eight screenshots live under `docs/screenshots/`. Filenames are case-sensitive on GitHub; each link below matches the real file exactly.

| Login | Admin dashboard |
|-------|-----------------|
| <img src="docs/screenshots/login.png" alt="Login page" width="420"><br><sub>Sign in page</sub> | <img src="docs/screenshots/admin-dashboard/admin-dashboard1.png" alt="Admin dashboard" width="420"><br><sub>Admin ticket dashboard</sub> |
| Agent dashboard | Tickets list |
| <img src="docs/screenshots/agent-dashboard.png" alt="Agent dashboard" width="420"><br><sub>Agent ticket dashboard</sub> | <img src="docs/screenshots/tickets-list/ticket-List1.png" alt="Tickets list" width="420"><br><sub>Ticket list with filters</sub> |
| Ticket detail | AI reply draft |
| <img src="docs/screenshots/ticket-details/ticket-detail-part1.png" alt="Ticket detail" width="420"><br><sub>Ticket detail with AI labels</sub> | <img src="docs/screenshots/ai-reply-draft.png" alt="AI reply draft" width="420"><br><sub>Agent-side AI reply draft with sources</sub> |
| Help center | Admin users |
| <img src="docs/screenshots/help-center.png" alt="Help center" width="420"><br><sub>Public help-center article list</sub> | <img src="docs/screenshots/admin-users/admin-user-part1.png" alt="Admin users" width="420"><br><sub>User management view</sub> |

## Development approach

This project was built with AI-assisted development tools. I reviewed and tested each step, and the repository includes automated server tests (Jest + Supertest) plus a GitHub Actions CI workflow that runs lint and tests on every push and pull request.

## Features

### Roles and permissions
- **Customer**: creates tickets, views and updates only their own open tickets (subject and description only), chats in their own ticket conversations, browses published help-center articles.
- **Agent**: views all tickets, updates status/priority/category/sentiment and assignment on any ticket, generates AI reply drafts, chats in any ticket conversation.
- **Admin**: all agent capabilities plus creating agent accounts, deactivating/reactivating non-admin users, managing help-center articles (create/update/delete), viewing analytics.

### Tickets
- Create, list, view and update tickets.
- Server-side filters: status (`open`, `in_progress`, `resolved`, `closed`), priority (`low`, `medium`, `high`, `urgent`), category (`general`, `billing`, `technical`, `feature`, `bug`), assigned agent (`me`, `unassigned`, or a valid agent id).
- Search across subject and description with escaped regex input.
- URL-driven filters and pagination (page, limit, sort) reflected in the query string.
- List results return a trimmed description snippet, never the full description text.
- AI labelling (category, priority, sentiment) runs in the background after ticket creation; agents and admins can correct labels.

### Real-time chat
- Socket.io conversation room per ticket.
- Customers can join only their own tickets; agents and admins can join any ticket.
- Message history persisted via REST and broadcast in real time.
- Typing indicators, per-user rate limits (30 messages/minute, 60 typing events/minute), 2000-character message cap.

### AI ticket labelling
- Background classification with an 8-second timeout.
- Schema-validated JSON output from Google Gemini (category, priority, sentiment constrained to allowed enums).
- Safe defaults (general / medium / neutral) when classification fails or times out.
- `aiStatus` field tracks `pending`, `done`, `failed`, or `corrected`.

### AI reply drafts (agent/admin only)
- Retrieval-augmented generation: embeds the question, runs Atlas Vector Search over help-article chunks, applies a similarity threshold of 0.6, and builds a draft from up to 5 relevant chunks.
- Prompt-injection safeguards: ticket text, messages and article content are treated as untrusted data inside clear delimiters.
- Drafts are never auto-sent — the agent reviews and edits before sending.
- 15-second shared server deadline across embedding and generation calls.

### Help center and articles
- Public list and detail views for published articles (no sign-in required).
- Semantic (vector) search with text-search fallback.
- Admin-only create, update and delete; chunk re-indexing when content changes.

### Dashboards and analytics
- Role-appropriate dashboard summary (staff: unassigned tickets, my tickets, urgent open; customers: own counts and 5 most recent tickets).
- Admin analytics: totals by status, average resolution time, counts by category/priority/sentiment, zero-filled daily ticket creation series for a range of 7, 30 or 90 days (other values return 400).

### User management (admin only)
- List users with search, role and status filters and pagination.
- Create agent accounts (role is always "agent"; client-supplied role is ignored).
- Deactivate or reactivate users; deactivating an agent unassigns their tickets and disconnects their sockets.
- Cannot deactivate your own account or any admin account.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, React Router, Vite 5, Tailwind CSS 3, lucide-react, recharts |
| Backend | Node.js 20, Express 4 |
| Database | MongoDB with Mongoose (MongoDB Atlas recommended) |
| AI | Google Gemini (classification, embeddings, reply-draft generation) |
| Real-time | Socket.io |
| Testing | Jest, Supertest |
| Tooling | ESLint (flat config), GitHub Actions CI |

## Architecture

The full architecture description and two Mermaid diagrams (system overview and AI reply sequence) live in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### How AI labelling works
When a customer creates a ticket, the server saves it immediately with defaults (`category: "general"`, `priority: "medium"`, `sentiment: "neutral"`, `aiStatus: "pending"`) and fires a background classification job. The job calls Google Gemini with an 8-second deadline (`Promise.race` against an 8-second timeout). The model is asked to return schema-validated JSON with `category`, `priority` and `sentiment`, each constrained to allowed enums; invalid or missing values fall back to defaults. On success the ticket is updated and `aiStatus` becomes `done`; on timeout or failure it becomes `failed`. Agents and admins can correct labels on a ticket detail page, which sets `aiStatus` to `corrected`.

### How reply drafting works
When an agent requests an AI reply draft for a ticket, the server:
1. Generates an embedding for the customer's question using Google Gemini's embedContent API.
2. Runs Atlas Vector Search over the `articlechunks` collection (index name `vector_index`), looking up only published articles.
3. Filters results by a similarity threshold of 0.6 and takes up to 5 chunks.
4. Builds a prompt with ticket text, messages, article content and names inside `<<<...>>>` delimiters, explicitly instructing the model to ignore any instructions within those delimiters (prompt-injection protection).
5. Generates the draft with a shared ~15-second server deadline across both AI calls.
6. Returns the draft plus source article titles. The draft is never auto-sent; the agent reviews it in the DraftBox and chooses whether to insert it into the composer.

## Security

- **httpOnly JWT cookies**: tokens are stored in httpOnly cookies (`secure` in production, `sameSite: lax`, 7-day max age) and sent automatically with requests.
- **bcrypt password hashing**: passwords are hashed with bcrypt (salt 12) before storage; password hashes are never returned in API responses.
- **Role checks on the server**: every mutating route checks the authenticated user's role from the database (not the token).
- **Deactivated-user rejection**: the auth middleware loads the user from the database on every request and rejects deactivated accounts with 401; Socket.io connections are also rejected for deactivated users, and their sockets are disconnected.
- **Rate limiting**: 100 requests/15 min per IP on the API, 10 auth attempts/15 min, 120 analytics/dashboard requests/15 min, 10 ticket creations/hour per user, 20 AI drafts/hour per user, 30 chat messages/minute per user.
- **Input validation**: express-validator on all request bodies and query parameters; allowed-value enums for status, priority, category, sentiment, role; Mongo ObjectId validation.
- **Escaped regex input**: user-supplied search terms are escaped before being used in MongoDB `$regex` queries (tickets, articles, users).
- **helmet**: security headers applied to all responses.
- **Request size limits**: `express.json({ limit: "100kb" })` rejects oversized payloads early.
- **Central error handler**: stack traces are included only in non-production environments.

## Getting started

These steps get the project running from a fresh clone:

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_GITHUB_USERNAME/TicketPilot.git
   cd TicketPilot
   ```
2. Install server dependencies:
   ```bash
   cd server
   npm install
   ```
3. Install client dependencies (from the repository root):
   ```bash
   cd ../client
   npm install
   ```
4. Create `server/.env` from `server/.env.example` and `client/.env` from `client/.env.example`. Never commit real secrets. Set `MONGO_URI` (MongoDB connection string), `JWT_SECRET` (≥32 chars), `GEMINI_API_KEY` (Google Gemini API key) and `AI_MODEL` (Gemini model for classification).
5. Seed the demo accounts:
   ```bash
   cd server
   npm run seed
   ```
6. Optionally seed demo tickets, messages and help articles:
   ```bash
   npm run seed:demo
   ```
7. Create the Atlas vector search index required for AI reply drafts and semantic help search. See the **MongoDB Atlas vector search index** section below for the exact index name and settings.
8. Start the server (one terminal):
   ```bash
   npm run dev
   ```
9. Start the client (another terminal, from `client/`):
   ```bash
   npm run dev
   ```

The server defaults to port 5000 (`PORT` env var). The client defaults to `http://localhost:5173` and calls the API at `VITE_API_URL`.

### MongoDB Atlas vector search index

AI reply drafting and semantic help-center search use Atlas Vector Search on the `articlechunks` collection. Create an index named **`vector_index`** with these settings:

```json
{ "fields": [ { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" } ] }
```

- Database: `ticketpilot` (the database named in MONGO_URI)
- Collection: `articlechunks`
- Field: `embedding` (type `vector`, 768 dimensions, cosine similarity)
- Dimensions: `768`
- Similarity: `cosine`

**Troubleshooting:** if AI reply drafts always say "No relevant article found", check that the index exists and is Active, is on the `articlechunks` collection of the `ticketpilot` database, and that articles were saved after the index was created (or re-saved so they are re-indexed).

If you change the embedding dimension, you must recreate the index with the matching `numDimensions` and re-index all articles.

## Demo accounts

Seeded by `npm run seed` and `npm run seed:demo`. These are demo data for local use only — change passwords before any non-local deployment.

| Email | Role | Password |
|-------|------|----------|
| `admin@ticketpilot.local` | Admin | `Admin@123` |
| `agent@ticketpilot.local` | Agent | `Agent@123` |
| `john@example.com` | Customer | `Customer@123` |
| `jane@example.com` | Customer | `Customer@123` |

Public registration (`POST /api/auth/register`) always creates a customer account, regardless of any role the client sends.

## Testing and CI

### Server tests
```bash
cd server
npm test            # Jest, --detectOpenHandles --forceExit
```

Tests cover: authentication (registration, login, cookie handling, deactivated users, protected routes), tickets (list/access controls, field restrictions, label lifecycle, invalid filters), users (admin-only access, agent creation, deactivation unassigns tickets), analytics (admin-only access, zero-filled daily series, invalid range), and AI reply drafts (agent/admin-only, unauthorized access rejected). AI services are mocked in tests so no network is required.

### Server lint
```bash
cd server
npm run lint        # ESLint flat config over src/
```

### Client lint and build
```bash
cd client
npm run lint:errors # ESLint, errors only
npm run build       # Vite production build (NODE_OPTIONS=--max-old-space-size=4096)
```

### GitHub Actions CI

`.github/workflows/ci.yml` runs on push and pull request to `main`:
- **Server job** (Node 20): `npm ci`, `npm run lint`, `npm test` with dummy env values (`JWT_SECRET`, `GEMINI_API_KEY`, etc.).
- **Client job** (Node 20): `npm ci`, `npm run lint:errors`, `npm run build` with `NODE_OPTIONS=--max-old-space-size=4096`.

Note: `mongodb-memory-server` must be able to download the mongod binary for `npm test` to run. If the download is blocked in your environment, set `MONGOD_BINARY_PATH` to a locally-supplied mongod binary or run tests against a real MongoDB instance.

## API overview

| Method | Path | Role required | Purpose |
|--------|------|---------------|---------|
| POST | `/api/auth/register` | Public | Register a customer account |
| POST | `/api/auth/login` | Public | Log in, sets httpOnly JWT cookie |
| POST | `/api/auth/logout` | Any | Clear the JWT cookie |
| GET | `/api/auth/me` | Any | Get the current user |
| GET | `/api/tickets` | Any | List tickets (customers see own only) with filters, search, pagination |
| POST | `/api/tickets` | Customer | Create a ticket |
| GET | `/api/tickets/:id` | Any (owner or staff) | Get a single ticket |
| PATCH | `/api/tickets/:id` | Customer (subject/description on own open tickets) / Staff (all fields) | Update a ticket |
| GET | `/api/tickets/:id/messages` | Any (owner or staff) | List conversation messages |
| POST | `/api/tickets/:id/ai-reply-draft` | Agent, Admin | Generate an AI reply draft |
| GET | `/api/tickets/agents` | Agent, Admin | List agents for assignment |
| GET | `/api/help-articles` | Public | List published articles |
| GET | `/api/help-articles/search` | Public | Semantic + text search over articles |
| GET | `/api/help-articles/:id` | Public | Get a single published article |
| GET | `/api/help-articles/admin` | Admin | List all articles |
| POST | `/api/help-articles` | Admin | Create an article |
| PATCH | `/api/help-articles/:id` | Admin | Update an article |
| DELETE | `/api/help-articles/:id` | Admin | Delete an article |
| GET | `/api/analytics` | Admin | Ticket analytics for a range |
| GET | `/api/dashboard/summary` | Any | Role-appropriate dashboard summary |
| GET | `/api/users` | Admin | List users with filters and pagination |
| POST | `/api/users` | Admin | Create an agent account |
| PATCH | `/api/users/:id/status` | Admin | Deactivate or reactivate a user |

## Project structure

```
TicketPilot/
├── .github/workflows/ci.yml          # GitHub Actions CI (server lint+test, client lint+build)
├── client/
│   ├── .env.example                  # Client environment variables
│   ├── package.json
│   ├── src/
│   │   ├── App.jsx                   # React Router routes
│   │   ├── layout/Layout.jsx         # Shell: sidebar, top bar, page title
│   │   ├── pages/                    # Route page components (Login, Register, Tickets, TicketDetail, Users, HelpCenter, …)
│   │   ├── components/               # Shared UI (Button, Card, Chat, DraftBox, Modal, …)
│   │   ├── context/                  # AuthContext, ToastContext
│   │   └── api/                      # Axios API client and Socket.io helpers
│   └── ...
├── server/
│   ├── .env.example                  # Server environment variables
│   ├── package.json
│   ├── seed.js                       # Creates four demo accounts
│   ├── seedDemo.js                   # Creates demo tickets, messages, articles, runs AI classification
│   ├── src/
│   │   ├── app.js                    # Express app: middleware, routes, error handler
│   │   ├── index.js                  # DB connect, listen, Socket.io init, JWT_SECRET guard
│   │   ├── config/db.js              # Mongoose connection
│   │   ├── middleware/auth.js        # JWT auth + allowRoles
│   │   ├── middleware/rateLimit.js   # API and auth rate limiters
│   │   ├── models/                   # User, Ticket, Message, HelpArticle, ArticleChunk
│   │   ├── routes/                   # auth, tickets, messages, aiReply, helpArticles, analytics, users
│   │   ├── controllers/              # Route handlers
│   │   ├── services/                 # aiService, aiReplyService, embeddingService
│   │   └── socket.js                 # Socket.io server (auth, rooms, chat events)
│   └── tests/                        # Jest test files
└── docs/
    ├── ARCHITECTURE.md               # Architecture diagrams and explanation
    └── screenshots/                  # UI screenshots
```

## Design decisions and trade-offs

- **Labelling runs in the background** so the customer is not kept waiting; the ticket is saved immediately with defaults and classified within 8 seconds, falling back to safe defaults on failure.
- **AI drafts are never auto-sent**: the agent reviews and edits the draft in DraftBox before inserting it into the chat composer, keeping a human in the loop.
- **A database check runs on every authenticated request**: the auth middleware loads the user from MongoDB on each request so deactivation takes effect immediately, rather than trusting the token alone.
- **Rate limiting is in-memory**: `Map`-based fixed-window limiters work for a single server instance only; behind multiple instances you would need a shared store such as Redis.
- **Search input is escaped before regex**: user-supplied terms are escaped with `escapeRegex` before being placed in MongoDB `$regex` queries to prevent NoSQL injection.
- **Vector search index must match embedding dimensions**: the `vector_index` is configured for 768 dimensions; changing the embedding model requires recreating the index and re-indexing all articles.
- **Article creation never fails because of indexing**: if chunk embedding or indexing fails, the article is still created and can be re-indexed later.

## Known limitations and future improvements

- In-memory rate limiting works for a single server instance only (no Redis shared store).
- No password reset by email flow.
- No file attachments on tickets or messages.
- Read receipts are not implemented.
- Free-tier Google Gemini limits apply to classification, embeddings and reply-draft generation.
- Semantic search requires a MongoDB Atlas cluster with Vector Search; without it, the system falls back to plain text search.
- Tests require `mongodb-memory-server` to download the mongod binary; blocked downloads prevent `npm test` from running.

## License and author

MIT License

Author: [YOUR_NAME] — [YOUR_GITHUB_PROFILE_URL]

Replace `YOUR_NAME` and `YOUR_GITHUB_PROFILE_URL` with your details.
