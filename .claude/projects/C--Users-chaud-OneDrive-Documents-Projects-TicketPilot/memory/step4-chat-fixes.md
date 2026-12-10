---
name: step4-chat-fixes
description: User-approved Step 4 chat fixes to implement
metadata:
  type: project
---

Five approved fixes for Step 4 chat (Chat.jsx, api/socket.js, server socket.js):
1. Fixed height ~480px chat with the message list scrolling inside; scroll container to bottom after history loads and after messages change via an effect on messages.length; no scrollIntoView on the page.
2. Throttle typing events to at most one every 2 seconds; send stopTyping after 2 seconds without typing and when a message is sent.
3. On send failure, show the server's message as the error and keep the typed text.
4. leaveTicket emits a "leaveTicket" event handled by the server (leaves room, clears socket.ticketRoom), using safe payload + callback handling.
5. Remove the redundant initial joinTicket call; join only in the connect handler, and run it if the socket is already connected.

Files to change: client/src/components/Chat.jsx, client/src/api/socket.js, server/src/socket.js.
Status: done (all five fixes applied to Chat.jsx, api/socket.js, server socket.js).
