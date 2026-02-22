# How the LLM (Gemini) Call Works — Step by Step

This doc traces one request: **user logs a mood** → **API calls Gemini** → **user gets mood + song suggestions back**.

---

## 1. Client sends the request

The frontend (or Postman) sends:

- **Method:** `POST`
- **URL:** `/api/mood`
- **Headers:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`
- **Body:** `{ "mood": "happy" }`

---

## 2. Express receives it (`app.js`)

- `app.use(express.json())` parses the body → `req.body = { mood: "happy" }`.
- Route: `app.post("/api/mood", authMiddleware, createMood)`.
- So the request goes through **authMiddleware first**, then **createMood**.

---

## 3. Auth middleware runs (`authMiddleware.js`)

- Reads `Authorization` header and gets the JWT after `"Bearer "`.
- Verifies the token with `JWT_SECRET` and decodes it.
- Puts `decoded.userId` on the request: `req.userId = decoded.userId`.
- Calls `next()` so the request continues to `createMood`.
- If token is missing/invalid/expired → responds with 401 and **stops** (LLM is never called).

---

## 4. Controller: `createMood` (`moodController.js`)

- **4.1** Reads `userId` from `req.userId` (set by auth) and `mood` from `req.body`.
- **4.2** If `mood` is missing → returns `400` with `"Mood is required"` and **stops**.
- **4.3** Calls the LLM helper:
  ```js
  const songsText = await getSongsFromGemini(mood);
  ```
  So the **LLM call starts here**; the controller waits for it to finish.

---

## 5. Gemini helper: `getSongsFromGemini(mood)` (`utils/gemini.js`)

- **5.1** Builds the **full prompt**:
  - System-style instruction: *“You are a music recommendation assistant. Given a mood, suggest 5–8 real songs…”* (and the format: comma-separated, "Song (Artist)").
  - User input: `"Mood: happy"`.
  - So the string sent to the model is: instruction + `"\n\nMood: "` + mood.
- **5.2** Calls the SDK:
  ```js
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });
  ```
- **5.3** `ai` is a `GoogleGenAI` instance created at the top of the file with `apiKey: process.env.GEMINI_API_KEY`. The SDK uses this key to talk to Google’s API.
- **5.4** Gets the generated text: `response.text` (the model’s reply), trims it, and returns it. If something is missing, returns `""`.

So **this function is the only place** your app talks to the LLM; everything else is HTTP, auth, and DB.

---

## 6. What happens inside the SDK / over the network

- The `@google/genai` library:
  - Turns `generateContent({ model, contents })` into an **HTTP request** to Google’s Gemini API (e.g. `generativelanguage.googleapis.com`).
  - Sends your **API key** in the request (e.g. header or query).
  - Sends **model name** (`gemini-2.5-flash`) and **contents** (your full prompt string).
- Google’s servers run the model, generate the comma-separated song list, and return a **JSON response** with the generated text.
- The SDK parses that and exposes it as `response.text` in your code.

So the “LLM call” is: **your server → HTTPS request to Google → Gemini runs the model → response back to your server**.

---

## 7. Back in the controller (after `getSongsFromGemini` returns)

- **7.1** You now have a string like:
  `"Song One (Artist A), Song Two (Artist B), ..."`
- **7.2** Parse it into an array:
  ```js
  const songsArray = songsText
    .split(",")
    .map(song => song.trim())
    .filter(song => song.length > 0);
  ```
- **7.3** Save to DB with Prisma:
  ```js
  const entry = await prisma.moodEntry.create({
    data: { mood, songs: songsArray, userId },
  });
  ```
- **7.4** Respond to the client:
  ```js
  return res.status(201).json({
    message: "Mood entry created successfully",
    entry   // { id, mood, songs, userId, createdAt, ... }
  });
  ```

If any step throws (e.g. Gemini API error, invalid key, DB error), the `catch` in `createMood` runs and returns `500` with `error.message`.

---

## End-to-end flow (summary)

```
Client
  POST /api/mood  { mood: "happy" }  +  Bearer <token>
       ↓
Express (app.js)
  parse JSON body  →  route: authMiddleware → createMood
       ↓
authMiddleware
  verify JWT  →  req.userId  →  next()
       ↓
createMood (moodController.js)
  read mood, userId  →  getSongsFromGemini(mood)
       ↓
getSongsFromGemini (utils/gemini.js)
  build prompt (instruction + "Mood: happy")
       ↓
  ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt })
       ↓
@google/genai SDK
  HTTPS request to Google Gemini API (with GEMINI_API_KEY)
       ↓
Google Gemini API
  run model  →  return generated text (song list)
       ↓
SDK  →  response.text  →  return to controller
       ↓
createMood
  split text into songsArray  →  prisma.moodEntry.create(...)
       ↓
  res.status(201).json({ message, entry })
       ↓
Client
  receives { message, entry: { id, mood, songs, userId, createdAt } }
```

---

## Files involved

| Step / responsibility | File |
|------------------------|------|
| Route + middleware order | `src/app.js` |
| Auth (JWT, `req.userId`) | `src/middlewares/authMiddleware.js` |
| Use mood, call LLM, parse songs, save, respond | `src/controllers/moodController.js` |
| Build prompt, call Gemini, return text | `src/utils/gemini.js` |
| Actual HTTP call to Google | `@google/genai` (node_modules) |

---

## Env / config

- **`GEMINI_API_KEY`** — Used in `gemini.js` to create `GoogleGenAI`; required for the LLM call.
- **`JWT_SECRET`** — Used in `authMiddleware.js`; required for `POST /api/mood` to reach the controller.

That’s the full path of how the LLM call works from start to finish in your project.
