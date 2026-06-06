/**
 * @module schemas
 * Centralised Zod schemas and TypeScript types for the wellness tracker.
 * All runtime validation — request, Gemini response, and storage — lives here.
 */
import { z } from "zod";

export const MOODS = ["happy", "okay", "sad", "stressed", "overwhelmed"] as const;

export const TRIGGERS = [
  "exams",
  "results",
  "family_pressure",
  "time_management",
  "competition",
  "sleep_issues",
] as const;

export const BURNOUT_LEVELS = ["Low", "Medium", "High"] as const;

/** Validates the inbound request body for the wellness API. */
export const WellnessRequestSchema = z.object({
  mood: z.enum(MOODS),
  stressLevel: z.number().int().min(1).max(10),
  triggers: z.array(z.enum(TRIGGERS)).min(0).max(TRIGGERS.length),
  reflection: z.string().max(500).optional(),
});

/** Validates Gemini's structured JSON output. */
export const GeminiResponseSchema = z.object({
  wellnessScore: z.number().min(0).max(100),
  message: z.string().max(500),
  studyTip: z.string().max(300),
  wellnessRecommendation: z.string().max(300),
});

/** Persisted entry stored in localStorage. */
export const WellnessEntrySchema = WellnessRequestSchema.extend({
  id: z.string().uuid(),
  timestamp: z.string().datetime(),
  result: GeminiResponseSchema,
  burnoutLevel: z.enum(BURNOUT_LEVELS),
});

/** Full response shape returned by the API route. */
export const ApiResponseSchema = z.object({
  result: GeminiResponseSchema,
  burnoutLevel: z.enum(BURNOUT_LEVELS),
});

export type Mood = (typeof MOODS)[number];
export type Trigger = (typeof TRIGGERS)[number];
export type BurnoutLevel = (typeof BURNOUT_LEVELS)[number];
export type WellnessRequest = z.infer<typeof WellnessRequestSchema>;
export type GeminiResponse = z.infer<typeof GeminiResponseSchema>;
export type WellnessEntry = z.infer<typeof WellnessEntrySchema>;
export type ApiResponse = z.infer<typeof ApiResponseSchema>;
