import type { BurnoutLevel, Mood, Trigger } from "./schemas";

/** Human-readable labels and emoji for each mood option. */
export const MOOD_LABELS: Record<Mood, string> = {
  happy: "😊 Happy",
  okay: "😐 Okay",
  sad: "😢 Sad",
  stressed: "😰 Stressed",
  overwhelmed: "😵 Overwhelmed",
};

/** Human-readable labels for each stress trigger. */
export const TRIGGER_LABELS: Record<Trigger, string> = {
  exams: "Exams",
  results: "Results",
  family_pressure: "Family Pressure",
  time_management: "Time Management",
  competition: "Competition",
  sleep_issues: "Sleep Issues",
};

/** Tailwind CSS classes for each burnout level badge. */
export const BURNOUT_STYLES: Record<BurnoutLevel, string> = {
  Low: "bg-green-100 text-green-800",
  Medium: "bg-yellow-100 text-yellow-800",
  High: "bg-red-100 text-red-800",
};
