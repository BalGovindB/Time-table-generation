/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
const currentDir = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// Lazy-loaded Gemini Client to prevent startup crashes if key is initially absent
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'MY_GEMINI_API_KEY') {
       throw new Error('GEMINI_API_KEY environment variable is not configured. Please add your key in Settings > Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing with a high limit for base64 files
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // API endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Timetable parser endpoint
  app.post('/api/generate-timetable', async (req, res) => {
    try {
      const { fileData, mimeType, customRules } = req.body;

      if (!fileData || !mimeType) {
        return res.status(400).json({ error: 'Missing fileData or mimeType in request body.' });
      }

      // Check if fileData has the data-url prefix and strip it if necessary
      let base64String = fileData;
      if (fileData.includes(';base64,')) {
        base64String = fileData.split(';base64,')[1];
      }

      const ai = getGeminiClient();

      const imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: base64String,
        },
      };

      const systemInstruction = 
        "You are an expert school scheduler and digital administrator. " +
        "Your task is to analyze the uploaded document (PDF or image) representing a teacher's schedule or school timetable, " +
        "and convert it into a highly structured, valid JSON format. " +
        "Be extremely meticulous: identify every block/period of time, match subjects with teachers and class rooms, " +
        "and properly designate academic sessions versus breaks/recess/assembly blocks. " +
        "Make sure to extract all days present (e.g. Monday through Friday/Saturday). " +
        "Correct standard abbreviations where obvious (e.g., 'Math' -> 'Mathematics', 'Tchr' -> 'Teacher', 'Phy Ed' -> 'Physical Education'). " +
        "If some periods don't specify a room or teacher, leave them empty rather than fabricating data.";

      const promptText = `
        Analyze the attached timetable and extract the weekly class schedule.
        Include all detected periods for each weekday.
        Ensure that timestamps are read correctly from the document, e.g. "09:00 AM to 09:45 AM" or "13:00 - 14:00".
        
        Additional instructions/rules requested by the user:
        ${customRules || "None specified. Extract the timetable exactly as depicted."}
      `;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "A suitable title for the extracted timetable, e.g., 'Grade 10-A Science Section' or 'Mr. Harrison\\'s Physics Schedule'."
          },
          description: {
            type: Type.STRING,
            description: "General remarks, guidelines, half-day warnings, notes, or instructions found on the schedule."
          },
          days: {
            type: Type.ARRAY,
            description: "Weekly schedule grouped by days.",
            items: {
              type: Type.OBJECT,
              properties: {
                dayName: {
                  type: Type.STRING,
                  description: "Name of the day (e.g., 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')."
                },
                periods: {
                  type: Type.ARRAY,
                  description: "List of periods or blocks on this day in chronological order.",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: {
                        type: Type.STRING,
                        description: "Unique string/ID for the period (can be random, e.g. 'p1', 'p2', 'p3')."
                      },
                      subject: {
                        type: Type.STRING,
                        description: "Name of the subject, activity, break, lunch, or event (e.g., 'Mathematics', 'Chemistry', 'Lunch Break', 'Morning Assembly')."
                      },
                      teacher: {
                        type: Type.STRING,
                        description: "Name of the teacher, instructor, or tutor (optional)."
                      },
                      room: {
                        type: Type.STRING,
                        description: "Classroom number, room name, or laboratory (optional)."
                      },
                      startTime: {
                        type: Type.STRING,
                        description: "Starting time formatted nicely, e.g. '08:30 AM' or '09:00'."
                      },
                      endTime: {
                        type: Type.STRING,
                        description: "Ending time formatted nicely, e.g. '09:20 AM' or '09:45'."
                      },
                      type: {
                        type: Type.STRING,
                        description: "Classification. Must be one of: 'academic' (lessons/labs), 'break' (lunch, recess, breaks), 'assembly' (chapel, homeroom, morning assembly), or 'other' (sports, free study, etc.)"
                      }
                    },
                    required: ["id", "subject", "startTime", "endTime", "type"]
                  }
                }
              },
              required: ["dayName", "periods"]
            }
          },
          metadata: {
            type: Type.OBJECT,
            properties: {
              schoolName: {
                type: Type.STRING,
                description: "Name of the school/college if visible (optional)."
              },
              academicYear: {
                type: Type.STRING,
                description: "Academic year or semester if visible (optional)."
              },
              effectiveDate: {
                type: Type.STRING,
                description: "Date from which this schedule is effective (optional)."
              },
              teachersDetected: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of all unique teacher names detected."
              },
              subjectsDetected: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of all unique subject/activity names detected."
              },
              roomsDetected: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of all unique rooms/labs detected."
              }
            },
            required: ["teachersDetected", "subjectsDetected", "roomsDetected"]
          }
        },
        required: ["title", "days", "metadata"]
      };

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [imagePart, { text: promptText }],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error('No content returned from Gemini API.');
      }

      // Parse and return the generated structured JSON
      const timetableData = JSON.parse(responseText.trim());
      res.json(timetableData);

    } catch (error: any) {
      console.error('Error in generate-timetable API:', error);
      res.status(500).json({ 
        error: error.message || 'An error occurred while parsing the timetable.',
        details: error.stack 
      });
    }
  });

  // Setup Vite development server or production static serving
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT} (isProduction: ${isProduction})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Express sever:', err);
});
