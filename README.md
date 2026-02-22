# Mood Music Journal API

REST API backend for a mood journal application. Users authenticate, log their current mood, and receive AI-generated song suggestions (via Google Gemini). Mood entries and associated songs are persisted in PostgreSQL.

---
## 🌍 Live API

Production Base URL:
https://mood-music-journal-api.onrender.com

## Table of Contents

- [Tech Stack](#tech-stack)
- [API Endpoints](#api-endpoints)
- [Authentication](#authentication)
- [Database Schema](#database-schema)
- [Environment Variables](#environment-variables)
- [Local Development](#local-development)
- [Deployment (Render)](#deployment-render)
- [Security](#security)

---

## Tech Stack

| Layer        | Technology                    |
| ------------ | ----------------------------- |
| Runtime      | Node.js                       |
| Framework    | Express 5                     |
| ORM          | Prisma                        |
| Database     | PostgreSQL (Neon)            |
| Auth         | JWT (jsonwebtoken)            |
| Password     | bcrypt                        |
| AI           | Google Gemini (@google/genai) |
| Validation   | validator                     |

---

## API Endpoints

Base URL (local): `http://localhost:5000`  
All request/response bodies use `Content-Type: application/json` unless noted.

---

### Health Check

| Route | Method | Description        |
| ----- | ------ | ------------------ |
| `/`   | GET    | API status check   |

**Response (200)**

```json
{
  "message": "Mood Music Journal API Running 🚀"
}
```

---

### Authentication

#### Sign Up

| Route | Method |
| ----- | ------ |
| `/api/auth/signup` | POST |

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "yourSecurePassword"
}
```

**Success (201)**

```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error examples**

- `400` — Missing email/password or invalid email format.
- `403` — User already exists.

---

#### Log In

| Route | Method |
| ----- | ------ |
| `/api/auth/login` | POST |

**Request Body**

```json
{
  "email": "user@example.com",
  "password": "yourSecurePassword"
}
```

**Success (200)**

```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error examples**

- `400` — Missing email/password or invalid email format.
- `401` — Invalid credentials.

---

### Protected Routes (Mood Entries)

All mood endpoints require a valid JWT.

**Headers**

| Header             | Value                |
| ------------------ | -------------------- |
| `Authorization`    | `Bearer <your_token>` |
| `Content-Type`     | `application/json`   |

---

#### Verify Token (optional)

| Route | Method | Description           |
| ----- | ------ | --------------------- |
| `/api/me` | GET | Returns current user id if token is valid. |

**Headers:** `Authorization: Bearer <token>`

**Success (200)**

```json
{
  "message": "Protected route working",
  "userId": "uuid-of-the-user"
}
```

**Error:** `401` — Missing, invalid, or expired token.

---

#### Create Mood Entry

| Route | Method |
| ----- | ------ |
| `/api/mood` | POST |

The server sends the mood to Gemini, receives 5–8 song suggestions, stores the entry, and returns it.

**Headers:** `Authorization: Bearer <token>`

**Request Body**

```json
{
  "mood": "happy"
}
```

**Success (201)**

```json
{
  "message": "Mood entry created successfully",
  "entry": {
    "id": "uuid",
    "mood": "happy",
    "songs": [
      "Song One (Artist A)",
      "Song Two (Artist B)"
    ],
    "userId": "uuid",
    "createdAt": "2025-02-21T12:00:00.000Z"
  }
}
```

**Error examples**

- `400` — `mood` is required.
- `401` — Unauthorized (invalid or missing token).
- `500` — Gemini or database error.

---

#### Get All Mood Entries

| Route | Method |
| ----- | ------ |
| `/api/mood` | GET |

Returns all mood entries for the authenticated user, newest first.

**Headers:** `Authorization: Bearer <token>`

**Success (200)**

```json
{
  "entries": [
    {
      "id": "uuid",
      "mood": "happy",
      "songs": ["Song One (Artist A)", "Song Two (Artist B)"],
      "userId": "uuid",
      "createdAt": "2025-02-21T12:00:00.000Z"
    }
  ]
}
```

**Error:** `401` — Unauthorized.

---

#### Delete Mood Entry

| Route | Method |
| ----- | ------ |
| `/api/mood/:id` | DELETE |

Deletes the mood entry with the given `id` if it belongs to the authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Success (200)**

```json
{
  "message": "Entry deleted successfully"
}
```

**Error examples**

- `401` — Unauthorized.
- `403` — Entry belongs to another user.
- `404` — Entry not found.

---

## Authentication

- **Mechanism:** JWT (JSON Web Token).
- **Flow:** After sign up or login, the client receives a `token`. For protected routes, send it in the `Authorization` header as:
  ```http
  Authorization: Bearer <token>
  ```
- **Token payload:** `{ userId: "<user-uuid>" }`.
- **Expiry:** 7 days.
- **Verification:** Middleware validates the token and attaches `req.userId`; invalid or expired tokens result in `401 Unauthorized`.

---

## Database Schema

PostgreSQL via Prisma. Overview of main entities:

**User**

| Field      | Type     | Notes                    |
| ---------- | -------- | ------------------------ |
| id         | String   | UUID, primary key        |
| email      | String   | Unique                   |
| password   | String   | Bcrypt hash              |
| createdAt  | DateTime | Default: now             |

**MoodEntry**

| Field     | Type   | Notes                    |
| --------- | ------ | ------------------------ |
| id        | String | UUID, primary key        |
| mood      | String | User-provided mood text  |
| songs     | Json   | Array of song strings    |
| createdAt | DateTime | Default: now          |
| userId    | String | FK → User.id             |

Relationship: `User` has many `MoodEntry`; delete user → entries deleted (cascade).

---

## Environment Variables

Configure these in `.env` (local) or in the Render dashboard (production). Do not commit `.env` or expose secrets.

| Variable        | Required | Description                                |
| --------------- | -------- | ------------------------------------------ |
| `DATABASE_URL`  | Yes      | PostgreSQL connection string (e.g. Neon).  |
| `JWT_SECRET`    | Yes      | Secret used to sign and verify JWTs.       |
| `GEMINI_API_KEY`| Yes      | Google AI (Gemini) API key.                |
| `PORT`          | No       | Server port (default: 5000).               |

**Example `.env` (do not commit):**

```env
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
JWT_SECRET="your-long-random-secret"
GEMINI_API_KEY="your-gemini-api-key"
PORT=5000
```

---

