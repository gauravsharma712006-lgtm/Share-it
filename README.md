# Share-It

Share-It is a full-stack real-time chat, file-sharing, and video/voice calling platform. This repo contains the **web backend** — a Node.js/Express/EJS server that also exposes a JSON API consumed by a companion React Native mobile app.

---

## ✨ Features

- **Authentication** — email/password signup with email verification, JWT-based sessions (cookie for web, Bearer token for mobile), bcrypt password hashing.
- **Friends system** — search users, send/accept/reject friend requests, remove friends, auto-generated shared chat room per friendship.
- **Real-time chat** — Socket.IO powered messaging with typing indicators, online/offline presence, message delivery, and push notifications (FCM) for offline recipients.
- **File & media sharing** — image, video, audio (voice notes), and generic file uploads to AWS S3 via Multer, with automatic MIME-type correction for Chrome's `video/webm` voice-recording quirk.
- **Message deletion** — soft-delete with S3 cleanup and live `message-deleted` broadcast to the room.
- **WebRTC video/voice calling** — peer-to-peer calls with a dedicated call-signaling flow (`call-intent` → `callee-ready` → `call-user`/offer → `call-accepted`/answer → ICE exchange), STUN/TURN fallback, call rooms isolated from chat sockets, and FCM push for incoming calls.
- **AI features** (Groq `llama-3.1-8b-instant`) — smart reply suggestions, chat summarization, and message moderation (fail-open on error).
- **Background jobs** — BullMQ + Redis queue for verification emails, with a Bull Board dashboard at `/admin/queues`.
- **Rate limiting** — Redis-backed rate limiting on auth endpoints.
- **Dual surface** — server-rendered EJS pages for the web app, plus a mirrored `/api` JSON layer for the mobile client.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js, Express |
| Views | EJS |
| Database | MongoDB (Mongoose) |
| Real-time | Socket.IO |
| Calling | WebRTC (STUN/TURN) |
| Cache / Queue | Redis (ioredis), BullMQ |
| Storage | AWS S3 (`@aws-sdk/client-s3`, `multer-s3`) |
| Auth | JWT, bcryptjs, express-session + connect-redis |
| Push Notifications | Firebase Cloud Messaging (firebase-admin) |
| AI | Groq API |
| Email | Nodemailer (Gmail) |

---

## 📁 Project Structure

```
├── public/sounds                 # Ringtone/notification sounds
├── src/
│   ├── config/                   # DB, Redis, S3, Firebase, Multer setup
│   ├── controllers/
│   │   ├── api/                  # JSON API controllers (mobile)
│   │   └── *.controller.js       # EJS/web controllers
│   ├── middleware/                # Auth, error handling, rate limiting, async wrapper
│   ├── models/                    # Mongoose schemas (Profile, Chat)
│   ├── queue/                     # BullMQ email queue + worker
│   ├── routes/
│   │   ├── api/                  # JSON API routes (mobile)
│   │   └── *.routes.js            # EJS/web routes
│   ├── services/                  # Auth, chat, friend, profile business logic
│   ├── utils/                     # Socket.IO server, AI features, response helpers
│   ├── views/                      # EJS templates (login, signup, dashboard, chat, call…)
│   └── app.js                      # Express app setup
├── server.js                       # Entry point
├── package.json
```

---

## 🔌 Architecture Notes

- **Two parallel route trees**: web routes (`/login`, `/dashboard`, `/chat/:id`, `/call`, etc., rendering EJS) and API routes under `/api` (JSON, used by the React Native app). Both share the same underlying services/models.
- **Auth middleware** checks for a cookie token (web) first, then falls back to an `Authorization: Bearer` header (mobile).
- **Socket.IO** authenticates connections via JWT in the handshake (`socket.handshake.auth.token`) and joins every user to a personal name-based room for presence and notifications. Call pages join a separate `call:<username>` room so signaling never leaks into chat sockets.
- **File uploads** go straight to S3; `fileType` metadata is derived from a corrected MIME type so Chrome's voice-recording quirk (`video/webm` for audio-only recordings) renders correctly as an audio player.
- **Session store** (web) and **rate limiter** both use the same Redis singleton, but BullMQ's Queue and Worker use **separate** Redis connections (required, since Worker's blocking `BLPOP` would otherwise starve the Queue).

---

## ⚙️ Environment Variables

Create a `.env` file in the project root:

```env
# Server
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# MongoDB
MONGO_URI=

# Auth
JWT_SECRET=
SESSION_SECRET=

# Redis
REDIS_URL=

# AWS S3
AWS_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_BUCKET_NAME=

# Email (Nodemailer / Gmail)
EMAIL_USER=
EMAIL_PASS=

# Firebase Cloud Messaging
FCM_PROJECT_ID=
FCM_CLIENT_EMAIL=
FCM_PRIVATE_KEY=

# AI (Groq)
GROQ_API_KEY=
```

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start MongoDB and Redis (locally or via managed services)

# Run the server
node server.js
# or, if configured:
npm start
```

The app will be available at `http://localhost:3000` (or your configured port). The Bull Board queue dashboard is available at `/admin/queues` (requires auth).

---

## 📡 Key API Endpoints (`/api`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/login` | Login, returns JWT |
| POST | `/api/signup` | Create account, sends verification email |
| GET | `/api/me` | Get current profile |
| PUT | `/api/me` | Update profile |
| POST | `/api/me/fcm-token` | Save device FCM token |
| GET | `/api/users/search?q=` | Search users |
| GET | `/api/friends` | List friends |
| GET | `/api/friends/requests` | List incoming friend requests |
| POST | `/api/friends/request/:id` | Send friend request |
| POST | `/api/friends/accept/:username` | Accept friend request |
| DELETE | `/api/friends/request/:username` | Reject friend request |
| DELETE | `/api/friends/:id` | Remove friend |
| GET | `/api/chats` | List chat threads |
| GET | `/api/chats/:roomId/messages` | Paginated message history |
| DELETE | `/api/chat/message/:msgId` | Soft-delete a message |
| POST | `/api/upload/profile` | Upload profile picture |
| POST | `/api/upload/chat/:roomId` | Upload a chat file |
| GET | `/api/ai/smart-replies/:roomId` | AI-suggested replies |
| GET | `/api/ai/summarize/:roomId` | AI chat summary |

---

## 🔊 Key Socket.IO Events

| Event | Direction | Purpose |
|---|---|---|
| `join-room` / `room-joined` | client → server → client | Join a chat room |
| `send-message` / `receive-message` | both | Send/receive chat messages |
| `typing` / `stop-typing` / `user-typing` | both | Typing indicators |
| `message-deleted` | server → client | Broadcast message deletion |
| `message-blocked` | server → client | AI moderation blocked a message |
| `call-intent` | caller → server → callee | Notify callee of incoming call |
| `callee-ready` | callee → server → caller | Callee's call page is ready for the offer |
| `call-user` / `incoming-call` | caller → server → callee | SDP offer |
| `call-accepted` | callee → server → caller | SDP answer |
| `ice-candidate` | both | ICE candidate exchange |
| `call-rejected` / `call-ended` | both | Call teardown |
| `user-online` / `user-offline` | server → clients | Presence updates |

---

## 📝 Notes

- Message moderation and AI features are designed to **fail open** — if the Groq API is unavailable, messages are never blocked and AI panels simply show an "unavailable" state.
- Deleted messages are soft-deleted (`deleted: true`) with their S3 object removed and content cleared, not hard-removed from the database, so tombstones ("🗑 Message deleted") render correctly for all participants.
