import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const SONG_SUGGESTION_PROMPT = `You are a music recommendation assistant. Given a mood, suggest 5–8 real songs that fit that mood. 
Return ONLY a comma-separated list of song names with artist in parentheses, like: "Song One (Artist A), Song Two (Artist B)". 
No numbering, no explanations, no extra text. Just the list.`;

/**
 * Get song suggestions from Gemini for a given mood.
 * @param {string} mood - User's current mood (e.g. "happy", "sad", "energetic")
 * @returns {Promise<string>} Comma-separated song names (e.g. "Song (Artist), ...")
 */
export async function getSongsFromGemini(mood) {
  const prompt = `${SONG_SUGGESTION_PROMPT}\n\nMood: ${mood}`;
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });
  return response?.text?.trim() ?? "";
}


