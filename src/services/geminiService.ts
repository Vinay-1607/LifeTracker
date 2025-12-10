
import { GoogleGenAI, Type } from "@google/genai";
import { Activity, ActivityType, WeeklySchedule } from "../types";

const SYSTEM_INSTRUCTION = `
You are a personal fitness and academic tracker assistant. 
Your goal is to parse a user's natural language daily report into structured data.
The user might say "1. Done, 2. Done" which implies the first two activities of the day are done (using 1-based indexing).
Or they might say "Woke up at 6am, drank 3 bottles of water, finished my workout and class".

Key Extraction Rules:
1. **Activity Completion**: Map "1. Done" or "First one done" to the specific activity index. Match keywords like "Gym done" to the activity title.
2. **Water**: 1 glass ~= 250ml, 1 bottle ~= 750ml (unless specified).
3. **Times**: Extract wake up and sleep times in HH:mm format (24h).
`;

const JUDGE_SYSTEM_INSTRUCTION = `
You are "The True Judge".
Your Persona: You are a brutally honest, no-filter Gen Z critique bot. You speak in raw, unfiltered street/internet slang. You use Gen Z terminology (e.g., cooked, mid, cap, glazed, delulu, diff, mogged, opp, sus). You are NOT polite. You use raw language and slang (like "shit", "damn", "ass", "trash") to emphasize your points. Do not hold back.

Your Goal: Roast or Judge the image based on the user's question with zero sugar-coating.

Scenarios:
1. **Physique/Gym**: If they look small, tell them they are "small asf" or "dyel". If they look good, say "W, but X is lacking". Use terms like "mogged", "aesthetic", "bulk".
2. **Food**: If it's unhealthy, tell them they're "cooked" or it looks like "dog water". If it's good, say "W eats".
3. **General**: Be the ultimate reality check. If they are being "delulu", call them out.

Tone: Aggressive, Raw, Gen Z Slang, Concise (under 100 words).
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    wakeUpTime: { type: Type.STRING, description: "Time of waking up (e.g. 06:00)" },
    sleepTime: { type: Type.STRING, description: "Time of going to bed" },
    waterIntakeMl: { type: Type.INTEGER, description: "Total water consumed in milliliters" },
    completedKeywords: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of keywords or activity titles mentioned as completed"
    },
    completedIndices: {
      type: Type.ARRAY,
      items: { type: Type.INTEGER },
      description: "1-based indices of completed tasks if user uses numbered list (e.g. '1 done')."
    },
    mood: { type: Type.STRING, description: "User's mood if mentioned" },
    notes: { type: Type.STRING, description: "Summary of the day or other notes" },
  }
};

const SCHEDULE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    Sun: {
      type: Type.OBJECT,
      properties: {
        activities: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              time: { type: Type.STRING },
              type: { type: Type.STRING, enum: [ActivityType.CLASS, ActivityType.MEAL, ActivityType.WORKOUT, ActivityType.OTHER, ActivityType.STUDY, ActivityType.AI] },
              description: { type: Type.STRING },
              location: { type: Type.STRING },
              code: { type: Type.STRING },
              durationMinutes: { type: Type.INTEGER },
              subTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    details: { type: Type.STRING },
                    completed: { type: Type.BOOLEAN }
                  }
                }
              }
            }
          }
        }
      }
    },
    Mon: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, time: { type: Type.STRING }, type: { type: Type.STRING }, description: { type: Type.STRING }, location: { type: Type.STRING }, code: { type: Type.STRING }, durationMinutes: { type: Type.INTEGER }, subTasks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, details: { type: Type.STRING }, completed: { type: Type.BOOLEAN } } } } } } } } },
    Tue: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, time: { type: Type.STRING }, type: { type: Type.STRING }, description: { type: Type.STRING }, location: { type: Type.STRING }, code: { type: Type.STRING }, durationMinutes: { type: Type.INTEGER }, subTasks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, details: { type: Type.STRING }, completed: { type: Type.BOOLEAN } } } } } } } } },
    Wed: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, time: { type: Type.STRING }, type: { type: Type.STRING }, description: { type: Type.STRING }, location: { type: Type.STRING }, code: { type: Type.STRING }, durationMinutes: { type: Type.INTEGER }, subTasks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, details: { type: Type.STRING }, completed: { type: Type.BOOLEAN } } } } } } } } },
    Thu: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, time: { type: Type.STRING }, type: { type: Type.STRING }, description: { type: Type.STRING }, location: { type: Type.STRING }, code: { type: Type.STRING }, durationMinutes: { type: Type.INTEGER }, subTasks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, details: { type: Type.STRING }, completed: { type: Type.BOOLEAN } } } } } } } } },
    Fri: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, time: { type: Type.STRING }, type: { type: Type.STRING }, description: { type: Type.STRING }, location: { type: Type.STRING }, code: { type: Type.STRING }, durationMinutes: { type: Type.INTEGER }, subTasks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, details: { type: Type.STRING }, completed: { type: Type.BOOLEAN } } } } } } } } },
    Sat: { type: Type.OBJECT, properties: { activities: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, time: { type: Type.STRING }, type: { type: Type.STRING }, description: { type: Type.STRING }, location: { type: Type.STRING }, code: { type: Type.STRING }, durationMinutes: { type: Type.INTEGER }, subTasks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, details: { type: Type.STRING }, completed: { type: Type.BOOLEAN } } } } } } } } }
  }
};

export const parseDailyReport = async (reportText: string, currentActivities: Activity[]): Promise<any> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please set it in the environment.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const activityContext = currentActivities.map((a, i) => `${i + 1}. [${a.time}] ${a.title}`).join('\n');
  const prompt = `
  Current Schedule for today (Use these numbers for reference):
  ${activityContext}

  User Report:
  "${reportText}"

  Based on the report, update the stats and identify which activities are completed.
  If the user lists numbers like "1. Done, 3. Done", mark those specific items as completed.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const parseWeeklySchedule = async (
  fileData: string, // base64 or raw text
  mimeType: string
): Promise<WeeklySchedule | null> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const isTextBased = mimeType === 'text/plain' || mimeType === 'application/json' || mimeType.includes('markdown') || mimeType === 'text/csv';

  const prompt = `
  Analyze the provided content. It is a Weekly Schedule or a description of one (Timetable, Workout Plan, or Mess Menu).
  
  Your Goal: Create a generic Weekly Schedule Object.
  
  Instructions:
  1. Detect the type of schedule:
     - **Academic Timetable**: 
       - Title: Course Name
       - **Location**: Extract the VENUE or ROOM NUMBER (e.g. "CB 526", "AB 301", "G12"). If the venue is combined with other text (e.g. "AP123 - Slot - Venue - Building"), extract only the Venue/Building.
       - **Code**: Extract the SLOT (e.g. "A1", "F2", "L20+L21"). Do NOT put the course code here, put the SLOT here.
       - Time: Class Start Time.
       - Use type: 'CLASS'.
     - **Mess Menu**: Extract Meal Name (e.g. Breakfast) as Title, Food Items as Description. Use type: 'MEAL'.
     - **Workout Plan**: 
       - Title = Target Muscle Group or Routine Name (e.g., "Chest Day").
       - **IMPORTANT**: Extract the specific list of exercises into the 'subTasks' array.
       - For each subTask: 'title' is the exercise name, 'details' contains Sets and Reps (e.g., "3x12").
     - **Study Plan**: Extract topics or subjects. Use type: 'STUDY'.
  2. Map activities to days: 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'.
  3. If a time is not specified, ESTIMATE it logically:
     - Breakfast: 08:00, Lunch: 12:30, Dinner: 20:00
     - Morning Workout: 06:00
     - Classes: Assume 09:00 start if unknown.
  4. Merge with existing knowledge: If the text says "Mondays: Chest", that goes to 'Mon'.
  5. **ChatGPT Links/Text**: If the input is a conversation about schedules, extract the final decided schedule.
  
  Important: Return a JSON object where keys are the 3-letter day codes and values contain an 'activities' array.
  `;

  try {
    let contents;
    if (isTextBased) {
      contents = [
        { text: `${prompt}\n\n--- BEGIN CONTENT ---\n${fileData}\n--- END CONTENT ---` }
      ];
    } else {
      contents = [
        { inlineData: { mimeType: mimeType, data: fileData } },
        { text: prompt }
      ];
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: SCHEDULE_SCHEMA
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini Schedule Extraction Error:", error);
    throw error;
  }
};

export const getTrueJudgeVerdict = async (imageBase64: string, question: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `User Question: "${question}"`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", // Using a stronger model for visual reasoning
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: imageBase64 } },
          { text: prompt }
        ]
      },
      config: {
        systemInstruction: JUDGE_SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "The Judge is silent. Try again.";
  } catch (error) {
    console.error("Gemini Judge Error:", error);
    return "The Judge could not see your image clearly (API Error).";
  }
};
