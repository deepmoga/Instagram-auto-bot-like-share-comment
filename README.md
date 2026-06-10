# CommentBot

CommentBot is a multi-tenant SaaS platform that automatically classifies and replies to Instagram & Facebook comments using Claude AI, with a superadmin/client dashboard backend, AES-encrypted token storage, and a Bull/Redis processing queue.

---

## Tech Stack

- **Backend:** Node.js + Express.js
- **Database:** MySQL + Sequelize ORM
- **Auth:** JWT (roles: `superadmin`, `client`)
- **AI:** Anthropic Claude API (`claude-haiku-4-5`)
- **Social API:** Meta Graph API v19.0 (Instagram + Facebook)
- **Queue:** Bull + Redis
- **Logger:** Winston
- **Security:** bcrypt, helmet, express-rate-limit, express-validator, AES-256 token encryption

---

## 1. Prerequisites

- Node.js 18+
- MySQL 8+
- Redis 6+
- A Meta App with Instagram/Facebook Graph API access (for production webhooks)
- An Anthropic API key

---

## 2. Setup Steps

### 2.1 Install dependencies

```bash
npm install
```

### 2.2 Configure environment variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

### 2.3 Create the database

```sql
CREATE DATABASE commentbot_db;
```

Sequelize will auto-create/sync tables on server start (`sequelize.sync()`).

### 2.4 Seed the superadmin account

```bash
npm run seed:admin
```

This creates:

```
Email:    admin@commentbot.com
Password: Admin@123
```

### 2.5 Start Redis and MySQL

Make sure both services are running locally (or update `.env` to point to your hosted instances).

### 2.6 Run the server

```bash
npm start
```

For development with auto-reload:

```bash
npm run dev
```

The API will be available at `http://localhost:3000`.

---

## 3. Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Port the Express server listens on (default `3000`) |
| `NODE_ENV` | `development` or `production` (controls error detail exposure) |
| `DB_HOST` | MySQL host |
| `DB_PORT` | MySQL port (default `3306`) |
| `DB_NAME` | MySQL database name |
| `DB_USER` | MySQL username |
| `DB_PASS` | MySQL password |
| `REDIS_HOST` | Redis host |
| `REDIS_PORT` | Redis port (default `6379`) |
| `JWT_SECRET` | Secret used to sign JWTs (use a long random string) |
| `ANTHROPIC_API_KEY` | API key for Anthropic Claude |
| `WEBHOOK_VERIFY_TOKEN` | Token Meta uses to verify your webhook endpoint |
| `META_APP_SECRET` | Meta App secret (for webhook payload verification) |
| `ENCRYPTION_KEY` | Exactly 32 characters — used for AES-256 encryption of social access tokens |
| `FRONTEND_URL` | Allowed CORS origin for the dashboard frontend |

---

## 4. API Endpoints

### Auth (public)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/admin/login` | Admin login → `{ email, password }` → JWT |
| POST | `/api/auth/client/login` | Client login → `{ email, password }` → JWT |

### Super Admin (`Authorization: Bearer <token>`, role: `superadmin`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/dashboard` | Total clients, accounts, comments today, top accounts |
| GET | `/api/admin/clients` | List all clients with account counts |
| POST | `/api/admin/clients` | Create client → `{ name, email, password }` |
| PUT | `/api/admin/clients/:id` | Update client → `{ name, email, is_active }` |
| DELETE | `/api/admin/clients/:id` | Soft-delete client (sets `is_active: false`) |

### Client (`Authorization: Bearer <token>`, role: `client`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/client/dashboard` | My stats: total accounts, comments today, reply rate |
| GET | `/api/client/accounts` | List my social accounts |
| POST | `/api/client/accounts` | Add account → `{ platform, access_token, page_id }` |
| PUT | `/api/client/accounts/:id` | Update account |
| DELETE | `/api/client/accounts/:id` | Remove account |
| GET | `/api/client/accounts/:id/config` | Get reply config for account |
| PUT | `/api/client/accounts/:id/config` | Update reply config |
| GET | `/api/client/accounts/:id/logs` | Comment logs (pagination, filter by `type`/date range) |

### Webhook (public, verified via Meta token)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/webhook/:accountId` | Meta `hub.challenge` verification handshake |
| POST | `/api/webhook/:accountId` | Receive comment events → enqueue for processing → `200 OK` |

---

## 5. Setting Up the Meta Webhook

1. In your Meta App dashboard, go to **Webhooks** and add a subscription for **Instagram** and/or **Page** (Facebook).
2. Set the **Callback URL** to:
   ```
   https://<your-domain>/api/webhook/<social_account_id>
   ```
   where `<social_account_id>` is the `id` of the row in the `social_accounts` table for that account.
3. Set the **Verify Token** to the same value as `WEBHOOK_VERIFY_TOKEN` in your `.env`.
4. Subscribe to the `comments` field (Instagram) and/or `feed` field (Facebook Page).
5. Meta will send a `GET` request to verify the URL — the server responds with `hub.challenge` and marks `webhook_verified = true` on the social account.
6. New comment events are delivered via `POST` to the same URL, persisted to `webhook_events`, and pushed onto the `comment-processing` Bull queue for async handling.

---

## 6. Comment Processing Flow

1. Webhook event received → saved to `webhook_events` → job added to `comment-processing` queue.
2. Worker (`commentProcessor.js`, concurrency 5):
   - Loads the social account + reply config, decrypts the access token.
   - Extracts comment data (Instagram or Facebook payload format).
   - Skips comments made by the account's own user.
   - Classifies the comment via `claudeService.classifyComment`.
   - If abusive/spam and `hide_spam_enabled` → hides the comment, logs, and stops.
   - If `auto_like_enabled` → likes the comment.
   - If `auto_reply_enabled` → generates a reply via `claudeService.generateReply` and posts it.
   - Saves a `comment_logs` row with classification, reply, like/hide status, and processing time.

---

## 7. Project Structure

```
commentbot/
├── src/
│   ├── config/        # database.js, redis.js
│   ├── models/        # Sequelize models + associations
│   ├── routes/        # Express route definitions
│   ├── controllers/   # Request handlers
│   ├── services/      # claudeService, metaService, commentProcessor
│   ├── queues/         # Bull queue setup
│   ├── middleware/     # JWT auth + role guards
│   ├── utils/          # logger, AES encryption helpers
│   └── app.js
├── seeders/
│   └── adminSeeder.js
├── .env.example
├── package.json
└── README.md
```
