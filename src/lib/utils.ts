import { WellnessEntrySchema, type BurnoutLevel, type WellnessEntry } from "./schemas";

const STORAGE_KEY = "wellness_entries";
const MAX_ENTRIES = 5;

/** Maps a stress level (1–10) to a human-readable burnout category. */
export function getBurnoutLevel(stressLevel: number): BurnoutLevel {
  if (stressLevel <= 4) return "Low";
  if (stressLevel <= 7) return "Medium";
  return "High";
}

/** Removes characters that could enable XSS if reflected into the DOM. */
export function sanitizeText(input: string): string {
  return input.trim().replace(/[<>"'&]/g, "");
}

/** Prepends a new entry and keeps at most MAX_ENTRIES in localStorage. */
export function saveEntry(entry: WellnessEntry): void {
  if (typeof window === "undefined") return;
  const existing = getEntries();
  const updated = [entry, ...existing].slice(0, MAX_ENTRIES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

/** Returns validated entries from localStorage, silently ignoring corrupt data. */
export function getEntries(): WellnessEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const result = WellnessEntrySchema.safeParse(item);
      return result.success ? [result.data] : [];
    });
  } catch {
    return [];
  }
}
