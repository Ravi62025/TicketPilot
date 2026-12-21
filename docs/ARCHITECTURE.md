# Architecture

This document describes the TicketPilot system architecture and the AI-related data flows, with diagrams that match the implementation in `server/` and `client/`.

## System diagram

```mermaid
flowchart TD
    subgraph Client ["Client (React + Vite)"]
        UI["UI: Login, Register, Tickets, TicketDetail, Users, HelpCenter"]
        API["Axios API client (withCredentials: true)"]
        WS["Socket.io client (withCredentials: true)"]
    end

    subgraph Server ["Server (Express + Socket.io)"]
        App["Express app (src/app.js)"]
        MW["Middleware: helmet, cors, cookie-parser, express.json (100kb limit), rate limiters"]
        Auth["JWT auth middleware (auth.js): verifies httpOnly cookie, loads user from DB, rejects deactivated"]
        Routes["Routes: /api/auth, /api/tickets, /api/tickets/messages, /api/tickets/aiReply, /api/help-articles, /api/analytics, /api/users"]
        SrvSvc["Services: aiService, aiReplyService, embeddingService"]
        Socket["Socket.io server (socket.js): auth, ticket rooms, chat events"]
    end

    subgraph DB["Database (MongoDB / MongoDB Atlas)"]
        Users[("User")]
        Tickets[("Ticket")]
        Messages[("Message")]
        Articles[("HelpArticle")]
        Chunks[("ArticleChunk")]
        VS["Atlas Vector Search index: vector_index (768 dims, cosine)"]
    end

    subgraph AI["External AI (Google Gemini)"]
        Classify["generateContent: ticket classification"]
        Embed["embedContent: embeddings"]
        Draft["generateContent: reply drafts"]
    end

    UI --> API
    UI --> WS
    API --> App
    WS --> Socket
    App --> MW
    MW --> Auth
    Auth --> Routes
    Routes --> SrvSvc
    Routes --> DB
    SrvSvc --> AI
    Socket --> DB
    DB --> VS
    VS -.-> SrvSvc
```

### Component responsibilities

| Component | Responsibility |
|-----------|----------------|
| **Client (React + Vite)** | Single-page application with React Router. Pages for login, register, tickets, ticket detail, users, help center and articles. Tailwind CSS for styling. |
| **Express app** | Middleware stack (helmet, cors with credentials, cookie-parser, 100kb JSON body limit), health check at `/health`, root route, route mounts, 404 handler, central error handler that omits stack traces in production. |
| **Auth middleware** | Verifies the JWT in the httpOnly `token` cookie, then loads the user from MongoDB on every request. Rejects missing, expired or deactivated users with 401. Role comes from the database, not the token. |
| **Routes** | REST endpoints under `/api`. Public auth and help-center read routes; protected ticket, analytics and user-management routes with role-based authorization. |
| **Services** | `aiService` (ticket classification via Gemini), `aiReplyService` (RAG reply drafts), `embeddingService` (chunking + Gemini embeddings). |
| **Socket.io server** | Authenticates via the httpOnly JWT cookie or `handshake.auth.token`. Per-ticket conversation rooms (`ticket:<id>`), per-user rooms (`user:<id>` for disconnect-on-deactivate). Chat events: joinTicket, sendMessage, typing, stopTyping, leaveTicket. Rate limits: 30 messages/minute, 60 typing events/minute per user. |
| **MongoDB** | Collections: `users`, `tickets`, `messages`, `helparticles`, `articlechunks`. Mongoose models with validation, indexes and timestamps. |
| **Atlas Vector Search** | Index named `vector_index` on `articlechunks.embedding`, 768 dimensions, cosine similarity. Used by semantic search and reply-draft retrieval. |
| **Google Gemini** | `generateContent` for classification and reply drafts; `embedContent` for embeddings. API key passed via `x-goog-api-key` header; never logged. |

## AI reply sequence diagram

```mermaid
sequenceDiagram
    participant Agent as Agent (browser)
    participant Server as Express server
    participant Gemini as Google Gemini API
    participant DB as MongoDB (articlechunks + helparticles)

    Agent->>Server: POST /api/tickets/:id/ai-reply-draft (agent/admin only)
    Server->>DB: Find ticket + latest customer messages
    DB-->>Server: Ticket + conversation history
    Server->>Gemini: embedContent (question embedding)
    Gemini-->>Server: Embedding vector (768 dims)
    Server->>DB: Atlas Vector Search (index: vector_index, limit: 5, threshold: 0.6)
    DB-->>Server: Relevant article chunks + titles
    alt No chunks above threshold
        Server-->>Agent: { success: true, draft: "", sources: [], noRelevant: true }
    else
        Server->>Gemini: generateContent (prompt with <<<...>>> delimiters, max 15s shared deadline)
        Gemini-->>Server: Draft text
        Server-->>Agent: { success: true, draft, sources, noRelevant: false }
    end
    Note over Agent: Draft is never auto-sent. Agent reviews and edits in DraftBox before inserting into the chat composer.
```

### How AI labelling works

When a customer creates a ticket (`POST /api/tickets`), the server:

1. Saves the ticket immediately with defaults — `category: "general"`, `priority: "medium"`, `sentiment: "neutral"`, `aiStatus: "pending"` — and returns it to the customer without waiting.
2. Fires a background classification job (`classifyInBackground`) using `Promise.race` between `classifyTicket(subject, description)` and an 8-second timeout.
3. `classifyTicket` calls Google Gemini's `generateContent` with:
   - Ticket subject and description capped at 200 and 1000 characters and wrapped in `<<TICKET_TEXT>>` delimiters.
   - An explicit instruction to ignore any instructions inside the ticket text (prompt-injection protection).
   - `responseMimeType: "application/json"` plus a `responseSchema` constraining `category`, `priority` and `sentiment` to the allowed enums.
   - Temperature 0 for deterministic output.
4. Validates the parsed values against the allowed enums; invalid values fall back to `general` / `medium` / `neutral`.
5. On success updates the ticket with `aiStatus: "done"`; on timeout or failure sets `aiStatus: "failed"` (best-effort DB update, errors ignored).
6. Agents and admins can correct labels on the ticket detail page; changing any label field sets `aiStatus: "corrected"`.

Nothing sensitive (ticket text, AI response body, API key) is logged.

### How reply drafting works

When an agent requests an AI reply draft (`POST /api/tickets/:id/ai-reply-draft`), the server:

1. Rate-limits to 20 drafts per hour per user (in-memory fixed window).
2. Loads the ticket and its conversation history (last 10 messages, 3000 characters).
3. Generates an embedding for the customer's question using Gemini's `embedContent` API (model from `EMBEDDING_MODEL` or `gemini-embedding-001`, 768 dimensions, 30-second cap, content capped at 50000 chars).
4. Runs Atlas Vector Search over `articlechunks` using index `vector_index`, with `numCandidates: 250` and `limit: 5`, then looks up only published articles.
5. Filters chunks by similarity threshold `0.6` (`SIMILARITY_THRESHOLD`); if none qualify, returns `noRelevant: true` with an empty draft.
6. Builds a prompt placing ticket text, messages, article content and customer/agent names inside `<<<...>>>` delimiters, with an explicit instruction to ignore any instructions within those delimiters (prompt-injection safeguard).
7. Generates the draft with Gemini `generateContent` under a shared ~15-second server deadline across both AI calls (`withTimeout` wraps each call with the remaining time).
8. Validates and length-limits the output (max 2000 characters). Treats a "No relevant article found" response as `noRelevant`.
9. Returns `{ success, draft, sources, noRelevant }`. The draft is never auto-sent — the agent reviews it in DraftBox and chooses whether to insert it into the composer.

## Security design summary

- JWT in httpOnly cookies (`secure` in production, `sameSite: lax`, 7-day max age).
- Passwords hashed with bcrypt (salt 12); hashes never returned in responses.
- Role and deactivation status are checked against the database on every authenticated request and every Socket.io connection.
- Rate limiting on API, auth, signed-in semantic search (30/15min per IP plus 60/hour per user), analytics, ticket creation, AI drafts and chat messages.
- express-validator input validation on all bodies and query parameters.
- Escaped regex input for search endpoints.
- helmet security headers.
- Central error handler omits stack traces in production.
- AI prompt-injection safeguards with clear untrusted-data delimiters.
