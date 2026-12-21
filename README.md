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

TicketPilot is a full-stack customer support desk application. Customers can create support tickets, track their status, and chat with agents in real time through a Socket.io conversation room. Agents and admins manage tickets across all customers, correct AI-suggested labels (category, priority, sentiment), generate AI reply drafts from help-article content, view dashboards and analytics, and manage user accounts including deactivation. The help-center pages (browsing and searching published articles) require sign-in; the API endpoints that read published articles (`GET /api/help-articles`, `GET /api/help-articles/:id`) are public, while `GET /api/help-articles/search` requires authentication.

Live demo: Coming soon

## Highlights

- **Tested permissions:** role and ownership rules (for example, a customer can never read another customer's ticket) are enforced on the server and covered by automated tests that run in CI.
- **AI with a human in the loop:** reply drafts use retrieval-augmented generation over the help articles, show their sources, and are never sent without an agent's approval.
- **AI that fails safely:** ticket labelling runs in the background with a timeout and safe defaults, so an AI outage never blocks a customer.
- **Real-time chat with authenticated sockets:** access to each ticket's room is checked on the server, and deactivating a user disconnects their live sessions.
- **Production-minded basics:** httpOnly cookie sessions, rate limiting, input validation, and CI that runs lint, tests and the production build on every push.

## Screenshots

| Login | Admin dashboard |
|-------|-----------------|
| <img src="docs/screenshots/login.png" alt="Login page" width="420"><br><sub>Sign in page</sub> | <img src="docs/screenshots/admin-dashboard/admin-dashboard1.png" alt="Admin dashboard" width="420"><br><sub>Admin ticket dashboard</sub> |
| Agent dashboard | Tickets list |
| <img src="docs/screenshots/agent-dashboard.png" alt="Agent dashboard" width="420"><br><sub>Agent ticket dashboard</sub> | <img src="docs/screenshots/tickets-list/ticket-List1.png" alt="Tickets list" width="420"><br><sub>Ticket list with filters</sub> |
| Ticket detail | AI reply draft |
| <img src="docs/screenshots/ticket-details/ticket-detail-part1.png" alt="Ticket detail" width="420"><br><sub>Ticket detail with AI labels</sub> | <img src="docs/screenshots/ai-reply-draft.png" alt="AI reply draft" width="420"><br><sub>Agent-side AI reply draft with sources</sub> |
| Help center | Admin users |
| <img src="docs/screenshots/help-center.png" alt="Help center" width="420"><br><sub>Signed-in users browse and search articles</sub> | <img src="docs/screenshots/admin-users/admin-user-part1.png" alt="Admin users" width="420"><br><sub>User management view</sub> |

## Development approach

This project was built with AI-assisted development tools. I reviewed and tested each step, and the repository includes automated server tests (Jest + Supertest) plus a GitHub Actions CI workflow that runs lint and tests on every push and pull request.

## Features

### Roles and permissions
- **Customer**: creates tickets, views and updates only their own open tickets (subject and description only), chats in their own ticket conversations, browses published help-center articles after signing in.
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
- Schema-validated JSON output from Google Gemini (category, priority, sentiment constrained to allowed values).
- Safe defaults (general / medium / neutral) when classification fails or times out.
- `aiStatus` field tracks `pending`, `done`, `failed`, or `corrected`.

### AI reply drafts (agent/admin only)
- Retrieval-augmented generation: embeds the question, runs Atlas Vector Search over help-article chunks, applies a similarity threshold of 0.6, and builds a draft from up to 5 relevant chunks.
- Prompt-injection safeguards: ticket text, messages and article content are treated as untrusted data inside clear delimiters.
- Drafts are never auto-sent: the agent reviews and edits before sending.
- 15-second shared server deadline across embedding and generation calls.

### Help center and articles
- Listing and reading published articles are public API routes (`GET /api/help-articles`, `GET /api/help-articles/:id`); semantic/text search (`GET /api/help-articles/search`) requires sign-in.
- Semantic (vector) search with a text-search fallback.
- Admin-only create, update and delete; chunk re-indexing when content changes.

### Dashboards and analytics
- Role-appropriate dashboard summary (staff: unassigned tickets, my tickets, urgent open; customers: own counts and 5 most recent tickets).
- Admin analytics: totals by status, average resolution time, counts by category/priority/sentiment, zero-filled daily ticket creation series for a range of 7, 30 or 90 days (other values return 400).

### User management (admin only)
- List users with search, role and status filters and pagination.
- Create agent accounts (role is always "agent"; a client-supplied role is ignored).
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
When a customer creates a ticket, the server saves it immediately with defaults (`category: "general"`, `priority: "medium"`, `sentiment: "neutral"`, `aiStatus: "pending"`) and starts a background classification job with an 8-second deadline. The model is asked for JSON with `category`, `priority` and `sentiment`, each constrained to the allowed values; anything invalid falls back to the defaults. On success the ticket is updated and `aiStatus` becomes `done`; on timeout or failure it becomes `failed`. Agents and admins can correct labels on the ticket detail page, which sets `aiStatus` to `corrected`.

### How reply drafting works
When an agent requests an AI reply draft for a ticket, the server:
1. Generates an embedding for the customer's question using Google Gemini's embedding API.
2. Runs Atlas Vector Search over the `articlechunks` collection (index name `vector_index`), looking up only published articles.
3. Filters results by a similarity threshold of 0.6 and takes up to 5 chunks. If nothing qualifies, it returns "No relevant article found" and makes no generation call.
4. Builds a prompt with ticket text, messages, article content and names inside `<<<...>>>` delimiters, instructing the model to ignore any instructions found inside them (prompt-injection protection).
5. Generates the draft within a shared ~15-second server deadline covering both AI calls.
6. Returns the draft plus source article titles. The draft is never sent automatically: the agent reviews it in the draft box and chooses whether to insert it into the chat composer.

## Security

- **httpOnly JWT cookies**: tokens are stored in httpOnly cookies (`secure` in production, `sameSite: lax`, 7-day max age) and sent automatically with requests.
- **bcrypt password hashing**: passwords are hashed with bcrypt (salt 12) before storage; hashes are never returned in API responses. Passwords must be at least 8 characters.
- **Deactivated users are rejected immediately**: the auth middleware loads the user from the database on every request and answers 401 for deactivated accounts, using the role stored in the database rather than the one in the token. Socket.io connections are also refused for deactivated users, and their open sockets are disconnected when they are deactivated.
- **Role and ownership checks (server-side)**:
  - Registration always creates a customer; a client-supplied role is ignored.
  - Admin only: all `/api/users` routes, `GET /api/analytics`, `GET /api/help-articles/admin`, and `POST`, `PATCH` and `DELETE` on help articles.
  - Agent or admin: `GET /api/tickets/agents` and `POST /api/tickets/:id/ai-reply-draft`.
  - Customer only: `POST /api/tickets`.
  - Any signed-in user, with ownership checked in the controllers: `GET /api/tickets` (customers only see their own), `GET` and `PATCH /api/tickets/:id`, `GET /api/tickets/:id/messages`, `GET /api/help-articles/search`, and `GET /api/dashboard/summary` (role-specific content).
  - Ticket updates are field-restricted: customers may change only the subject and description of their own open tickets; agents may change status, priority, category, sentiment and assignment; only admins may also change the subject and description.
- **Rate limiting**:
  - 100 requests/15 min per IP on all `/api/auth` routes and all `/api/users` routes.
  - 10 attempts/15 min per IP on registration and login.
  - 30 requests/15 min per IP on `GET /api/help-articles/search` (signed-in users only).
  - 60 searches/hour per signed-in user on `GET /api/help-articles/search` (in-memory).
  - 120 requests/15 min per IP on `GET /api/analytics` and on `GET /api/dashboard/summary`.
  - Per user (in memory): 10 ticket creations/hour, 20 AI reply drafts/hour, 30 chat messages/minute and 60 typing events/minute.
  - Routes not listed here have no IP-based rate limit.
- **Input validation**: express-validator validates request bodies, query strings and ids on the auth, tickets, messages, AI reply, help-article, analytics and user routes. Chat events are validated by hand in `server/src/socket.js` (message length, required fields, room membership).
- **Escaped regex input**: user-supplied search terms are escaped before being used in MongoDB `$regex` queries (tickets, articles, users).
- **Secrets**: in production the server refuses to start unless `JWT_SECRET` is set and at least 32 characters long.
- **helmet** security headers, a **100 KB request body limit**, and a **central error handler** that omits stack traces in production.

## Getting started

These steps get the project running from a fresh clone:

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_GITHUB_USERNAME/TicketPilot.git
   cd TicketPilot
   ```
2. Install the server dependencies:
   ```bash
   cd server
   npm install
   cd ..
   ```
3. Install the client dependencies:
   ```bash
   cd client
   npm install
   cd ..
   ```
4. Create `server/.env` from `server/.env.example` and `client/.env` from `client/.env.example`, and fill in the values described in [Environment variables](#environment-variables). At minimum set `MONGO_URI`, `JWT_SECRET` (at least 32 characters), `GEMINI_API_KEY` and `AI_MODEL`. Never commit real secrets.

   Gemini model names are retired over time. If the server logs `AI request failed ... status=404`, choose a model your key can use (see Google AI Studio) and update `AI_MODEL`. Changing `EMBEDDING_MODEL` also requires recreating the vector index and re-saving the articles.

5. Create the demo accounts:
   ```bash
   cd server
   npm run seed
   ```
6. Optionally create demo tickets, messages and help articles (this calls the Gemini API and requires step 5 first):
   ```bash
   npm run seed:demo
   ```
7. Create the Atlas vector search index required for AI reply drafts and semantic help search. See [MongoDB Atlas vector search index](#mongodb-atlas-vector-search-index) below.
8. Start the server (from `server/`):
   ```bash
   npm run dev
   ```
9. Start the client in a second terminal:
   ```bash
   cd client
   npm run dev
   ```

The server defaults to port 5000 (`PORT`). The client runs on `http://localhost:5173` and calls the API at `VITE_API_URL`.

### Environment variables

**server/.env**

| Name | Purpose | Example placeholder |
|------|---------|---------------------|
| `PORT` | Server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://<user>:<pass>@cluster.mongodb.net/ticketpilot?retryWrites=true&w=majority` |
| `JWT_SECRET` | JWT signing secret (at least 32 characters in production) | `replace_with_a_long_random_secret_at_least_32_chars` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS | `http://localhost:5173` |
| `TRUST_PROXY` | Trust proxy hop count behind a load balancer (optional) | *(unset)* |
| `GEMINI_API_KEY` | Google Gemini API key | `replace_with_your_gemini_api_key` |
| `AI_MODEL` | Gemini model for ticket classification | `replace_with_your_ai_model` |
| `EMBEDDING_MODEL` | Gemini embedding model | `gemini-embedding-001` |
| `GENERATION_MODEL` | Gemini model for reply drafts (falls back to `AI_MODEL` if unset) | *(optional)* |
| `NODE_ENV` | Set to `production` when deployed | `production` |

**client/.env**

| Name | Purpose | Example placeholder |
|------|---------|---------------------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000` |

### MongoDB Atlas vector search index

AI reply drafting and semantic help-center search use Atlas Vector Search on the `articlechunks` collection. Create an index named **`vector_index`** with this definition:

```json
{ "fields": [ { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" } ] }
```

- Database: `ticketpilot` (the database named in `MONGO_URI`)
- Collection: `articlechunks`

**Troubleshooting:** if AI reply drafts always say "No relevant article found", check that the index exists and is Active on the `articlechunks` collection of the right database. Then open `articlechunks` in Atlas and confirm each article has chunks with a 768-number embedding. If articles were saved while the embedding model was misconfigured, edit and re-save them to regenerate their chunks.

If you change the embedding dimension, recreate the index with the matching `numDimensions` and re-index all articles.

## Demo accounts

Created by `npm run seed` (and used by `npm run seed:demo`). These are demo data for local use only. Change the passwords before any non-local deployment.

| Email | Role | Password |
|-------|------|----------|
| `admin@ticketpilot.local` | Admin | `Admin@123` |
| `agent@ticketpilot.local` | Agent | `Agent@123` |
| `john@example.com` | Customer | `Customer@123` |
| `jane@example.com` | Customer | `Customer@123` |

## Testing and CI

### Server tests
```bash
cd server
npm test            # Jest + Supertest with an in-memory MongoDB
```

Tests cover: authentication (registration, login, cookie handling, deactivated users, protected routes), tickets (list and access controls, field restrictions, resolved-time handling, invalid filters), users (admin-only access, agent creation, deactivation unassigns tickets), analytics (admin-only access, zero-filled daily series, invalid range) and AI reply drafts (agent/admin only). AI services are mocked in tests, so no network access to the AI provider is needed.

Note: the first `npm test` run downloads a MongoDB binary through mongodb-memory-server. To use a locally installed MongoDB instead, set `MONGOMS_SYSTEM_BINARY` to the path of your `mongod` executable.

### Lint and build
```bash
cd server && npm run lint            # ESLint (flat config) over src/
cd client && npm run lint:errors     # ESLint, errors only
cd client && npm run build           # Vite production build
```

### GitHub Actions CI

`.github/workflows/ci.yml` runs on push and pull request to `main`:
- **Server job** (Node 20): `npm ci`, `npm run lint`, `npm test` with dummy environment values.
- **Client job** (Node 20): `npm ci`, `npm run lint:errors`, `npm run build`.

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
| PATCH | `/api/tickets/:id` | Customer (subject/description on own open tickets) / Staff (restricted fields) | Update a ticket |
| GET | `/api/tickets/:id/messages` | Any (owner or staff) | List conversation messages |
| POST | `/api/tickets/:id/ai-reply-draft` | Agent, Admin | Generate an AI reply draft |
| GET | `/api/tickets/agents` | Agent, Admin | List agents for assignment |
| GET | `/api/help-articles` | Public | List published articles |
| GET | `/api/help-articles/search` | Signed-in user | Semantic + text search over articles |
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
├── LICENSE
├── client/
│   ├── .env.example                  # Client environment variables
│   ├── package.json
│   └── src/
│       ├── App.jsx                   # React Router routes
│       ├── layout/Layout.jsx         # Shell: sidebar, top bar, page title
│       ├── pages/                    # Route pages (Login, Register, Tickets, TicketDetail, Users, HelpCenter, ...)
│       ├── components/               # Shared UI (Button, Card, Chat, DraftBox, Modal, ...)
│       ├── context/                  # AuthContext, ToastContext
│       └── api/                      # Axios API client and Socket.io helpers
├── server/
│   ├── .env.example                  # Server environment variables
│   ├── package.json
│   ├── seed.js                       # Creates four demo accounts
│   ├── seedDemo.js                   # Creates demo tickets, messages, articles; runs AI classification
│   ├── tests/                        # Jest test files
│   └── src/
│       ├── app.js                    # Express app: middleware, routes, error handler
│       ├── index.js                  # DB connect, listen, Socket.io init, JWT_SECRET guard
│       ├── config/db.js              # Mongoose connection
│       ├── middleware/               # auth (JWT + allowRoles), rate limiters
│       ├── models/                   # User, Ticket, Message, HelpArticle, ArticleChunk
│       ├── routes/                   # auth, tickets, messages, aiReply, helpArticles, analytics, users
│       ├── controllers/              # Route handlers
│       ├── services/                 # aiService, aiReplyService, embeddingService
│       └── socket.js                 # Socket.io server (auth, rooms, chat events)
└── docs/
    ├── ARCHITECTURE.md               # Architecture diagrams and explanation
    └── screenshots/                  # UI screenshots
```

## Design decisions and trade-offs

- **Labelling runs in the background** so the customer is not kept waiting; the ticket is saved immediately with defaults and classified within 8 seconds, falling back to safe defaults on failure.
- **AI drafts are never auto-sent**: the agent reviews and edits the draft before inserting it into the chat composer, keeping a human in the loop.
- **A database check runs on every authenticated request**: the auth middleware loads the user from MongoDB each time so deactivation takes effect immediately, instead of trusting the token alone. The cost is one extra query per request.
- **Rate limiting is in memory**: fixed-window limiters work for a single server instance only; behind several instances you would need a shared store such as Redis.
- **Search input is escaped before regex**: user-supplied terms are escaped before being placed in MongoDB `$regex` queries to prevent regex and NoSQL injection.
- **The vector index must match the embedding dimensions**: `vector_index` is configured for 768 dimensions; changing the embedding model means recreating the index and re-indexing all articles.
- **Article creation never fails because of indexing**: if chunk embedding fails, the article is still saved and can be re-indexed by re-saving it.

## Known limitations and future improvements

- In-memory rate limiting works for a single server instance only (no shared Redis store).
- Socket.io rooms are held in a single server process; scaling to several instances would need an adapter such as Redis.
- No password reset by email.
- No file attachments on tickets or messages.
- Read receipts are not implemented.
- Free-tier Google Gemini limits apply to classification, embeddings and reply-draft generation.
- AI reply drafts require MongoDB Atlas Vector Search; help-center search falls back to plain text search without it.
- AI labelling runs inside the server process; if the server restarts mid-job, that ticket stays `pending` until an agent sets its labels.
- The demo passwords above are public in this repository. Use your own for any real deployment.

## License and author

Released under the MIT License (see [`LICENSE`](LICENSE)).

Author: Abhi Ranjan Kumar - [YOUR_GITHUB_PROFILE_URL]