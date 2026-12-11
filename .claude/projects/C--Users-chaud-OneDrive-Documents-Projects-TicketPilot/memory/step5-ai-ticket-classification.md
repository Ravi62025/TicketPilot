---
name: step5-ai-ticket-classification
description: Step 5 - AI classification for new tickets (category, priority, sentiment)
metadata:
  type: project
---

Step 5 - All fixes applied and verified:

1. Fixed mismatched brackets in "Correct labels" block (JSX now balanced). Confirmed via `npm run build`.
2. Immediate ticket creation with defaults + aiStatus "pending"; background classification with 8-second timeout; aiStatus set to "done"/"failed"/"corrected". TicketDetail auto-reloads every 5s while pending.
3. "AI suggested" badge shown on category/priority/sentiment labels when aiStatus === "done".
4. Model name read from AI_MODEL env var (default claude-3-haiku-20240307); hard-coded model removed.
5. Ticket text marked as untrusted data inside <<TICKET_TEXT>> delimiters; model told to ignore instructions within; only category/priority/sentiment can change; text length capped.
6. Rate limit ticket creation: 10 per hour per user (fixed window).
7. Category validated on PATCH against allowed list (same as priority/sentiment).
8. Never log ticket text, AI response bodies, or API key.

Files changed:
- Created: server/src/services/aiService.js
- Modified: server/src/controllers/ticketController.js
- Modified: server/src/routes/tickets.js
- Modified: server/src/models/Ticket.js (added aiStatus enum)
- Modified: client/src/pages/NewTicket.jsx (removed category dropdown)
- Modified: client/src/pages/TicketDetail.jsx (badges, label correction, auto-reload)

Verification:
- node --check on aiService.js, ticketController.js, tickets.js, Ticket.js: all OK
- npm run build (client): success

PENDING USER ACTION:
- Add ANTHROPIC_API_KEY and optionally AI_MODEL to server/.env (I was denied permission to modify .env). Without ANTHROPIC_API_KEY, aiService returns null and tickets stay at defaults with aiStatus "failed".
- server/node_modules not installed - need `npm install` in server/ before running.
