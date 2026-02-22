import prisma from "../lib/prisma.js"
import "dotenv/config";
import jwt from "jsonwebtoken";
import { getSongsFromGemini } from "../utils/gemini.js";


async function createMood(req, res) {
  const userId = req.userId; 
  const { mood } = req.body;

  if (!mood) {
    return res.status(400).json({
      message: "Mood is required"
    });
  }

  try {
    const songsText = await getSongsFromGemini(mood);

    
    const songsArray = songsText
      .split(",")
      .map(song => song.trim())
      .filter(song => song.length > 0);

  
    const entry = await prisma.moodEntry.create({
      data: {
        mood,
        songs: songsArray,   
        userId
      }
    });

    return res.status(201).json({
      message: "Mood entry created successfully",
      entry
    });

  } catch (error) {
    console.error("Create Mood Error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
}



async function getEntries(req, res) {
    const userId = req.userId;

    try {
        const entries = await prisma.moodEntry.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" }
        });

        return res.status(200).json({
            entries
        });

    } catch (e) {
        return res.status(500).json({
            message: e.message
        });
    }
}

async function deleteEntry(req, res) {
    const entryId = req.params.id;
    const userId = req.userId;

    try {
        const entry = await prisma.moodEntry.findUnique({
            where: { id: entryId }
        });

        if (!entry) {
            return res.status(404).json({
                message: "Entry not found"
            });
        }


        if (entry.userId !== userId) {
            return res.status(403).json({
                message: "Not authorized to delete this entry"
            });
        }

        await prisma.moodEntry.delete({
            where: { id: entryId }
        });

        return res.status(200).json({
            message: "Entry deleted successfully"
        });

    } catch (e) {
        return res.status(500).json({
            message: e.message
        });
    }
}

export { createMood, getEntries, deleteEntry };