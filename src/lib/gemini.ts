/**
 * @module gemini
 * Server-side Gemini AI service.
 * The `server-only` import prevents this module from being bundled client-side.
 * All AI calls are validated with Zod before being returned to the caller.
 */
import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GeminiResponseSchema, type GeminiResponse, type WellnessRequest } from "./schemas";

/** Returned when GEMINI_API_KEY is absent — keeps the app fully usable for demos. */
const MOCK_RESPONSE: GeminiResponse = {
  wellnessScore: 72,
  message:
    "You're doing great navigating a demanding period. Small consistent steps add up more than you think.",
  studyTip:
    "Use the Pomodoro technique: 25 min focused study, 5 min break. Repeat 4 times then take a longer break.",
  wellnessRecommendation:
    "Step outside for 10 minutes. Fresh air and movement reset your focus better than scrolling.",
};

const MODEL = "gemini-1.5-flash";

const SYSTEM_RULES = [
  "You are a student wellness assistant — NOT a therapist, doctor, or counsellor.",
  "Never diagnose, never provide medical advice, never suggest medication.",
  "Focus exclusively on students preparing for JEE, NEET, UPSC, CAT, GATE, CUET, or Board Exams.",
  "Keep the total combined word count of all fields under 80 words.",
  "Be empathetic, practical, and actionable.",
].join(" ");

function buildPrompt(input: WellnessRequest): string {
  const triggerList = input.triggers.length > 0 ? input.triggers.join(", ") : "none";
  const reflection = input.reflection ?? "none";

  return `${SYSTEM_RULES}

Student data:
- Mood: ${input.mood}
- Stress level: ${input.stressLevel}/10
- Triggers: ${triggerList}
- Reflection: ${reflection}

Respond ONLY with valid JSON — no markdown, no explanation, no code fences:
{
  "wellnessScore": <integer 0-100, higher = better wellness>,
  "message": "<empathetic message, max 30 words>",
  "studyTip": "<actionable study tip, max 25 words>",
  "wellnessRecommendation": "<wellness recommendation, max 25 words>"
}`;
}

/**
 * Calls the Gemini API with the student's wellness data and returns a
 * Zod-validated structured response. Falls back to a static mock response
 * when no API key is configured (useful for demos and local development).
 */
export async function getWellnessSuggestion(input: WellnessRequest): Promise<GeminiResponse> {
  const apiKey = process.env.GEMINI_API_KEY;

  // No key → return deterministic mock so the app is usable without a key
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return MOCK_RESPONSE;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: MODEL });

  const result = await model.generateContent(buildPrompt(input));
  const raw = result.response.text().trim();

  // Strip optional markdown code fences Gemini sometimes adds
  const json = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

  return GeminiResponseSchema.parse(JSON.parse(json) as unknown);
}
