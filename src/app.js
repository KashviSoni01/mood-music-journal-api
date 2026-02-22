import express from "express";
import cors from "cors";
import {createUser, login} from "./controllers/authController.js";
import authMiddleware from "./middlewares/authMiddleware.js";
import { createMood, getEntries, deleteEntry } from "./controllers/moodController.js";
const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Mood Music Journal API Running 🚀" });
});

//endpoint for user to signup
app.post("/api/auth/signup", createUser)


//endpoint for user to login
app.post("/api/auth/login", login)

//endpoint to check the authmiddleware
app.get("/api/me", authMiddleware, async (req, res) => {
  res.json({
    message: "Protected route working",
    userId: req.userId
  });
});

//endpoint for user to send mood
app.post("/api/mood", authMiddleware, createMood);

//endpoint to get all moods
app.get("/api/mood", authMiddleware, getEntries);

//endpoint to delete a entery
app.delete("/api/mood/:id", authMiddleware, deleteEntry)

export default app;
