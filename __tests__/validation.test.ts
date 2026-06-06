import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  WellnessRequestSchema,
  GeminiResponseSchema,
  WellnessEntrySchema,
  ApiResponseSchema,
} from "@/lib/schemas";
import { getBurnoutLevel, sanitizeText, saveEntry, getEntries } from "@/lib/utils";
import { MOOD_LABELS, TRIGGER_LABELS, BURNOUT_STYLES } from "@/lib/constants";
import type { WellnessEntry } from "@/lib/schemas";

// ─── Schema Tests ────────────────────────────────────────────────────────────

describe("WellnessRequestSchema", () => {
  it("accepts a fully valid payload", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "stressed",
      stressLevel: 7,
      triggers: ["exams", "time_management"],
      reflection: "Feeling overwhelmed by the syllabus.",
    });
    expect(result.success).toBe(true);
  });

  it("accepts minimal payload without optional fields", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 3,
      triggers: [],
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid mood", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "ecstatic",
      stressLevel: 5,
      triggers: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects stressLevel below 1", () => {
    const result = WellnessRequestSchema.safeParse({ mood: "okay", stressLevel: 0, triggers: [] });
    expect(result.success).toBe(false);
  });

  it("rejects stressLevel above 10", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 11,
      triggers: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a non-integer stressLevel", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 5.5,
      triggers: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid trigger value", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 5,
      triggers: ["invalid_trigger"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects reflection that exceeds 500 characters", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 5,
      triggers: [],
      reflection: "a".repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it("accepts reflection at exactly 500 characters", () => {
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 5,
      triggers: [],
      reflection: "a".repeat(500),
    });
    expect(result.success).toBe(true);
  });

  it("accepts all valid moods", () => {
    const moods = ["happy", "okay", "sad", "stressed", "overwhelmed"] as const;
    moods.forEach((mood) => {
      const result = WellnessRequestSchema.safeParse({ mood, stressLevel: 5, triggers: [] });
      expect(result.success).toBe(true);
    });
  });

  it("accepts all valid triggers", () => {
    const allTriggers = [
      "exams",
      "results",
      "family_pressure",
      "time_management",
      "competition",
      "sleep_issues",
    ] as const;
    const result = WellnessRequestSchema.safeParse({
      mood: "okay",
      stressLevel: 5,
      triggers: [...allTriggers],
    });
    expect(result.success).toBe(true);
  });
});

describe("GeminiResponseSchema", () => {
  it("accepts a valid Gemini response", () => {
    const result = GeminiResponseSchema.safeParse({
      wellnessScore: 72,
      message: "You are doing well.",
      studyTip: "Try the Pomodoro technique.",
      wellnessRecommendation: "Take a 10-minute walk.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects wellnessScore below 0", () => {
    const result = GeminiResponseSchema.safeParse({
      wellnessScore: -1,
      message: "msg",
      studyTip: "tip",
      wellnessRecommendation: "rec",
    });
    expect(result.success).toBe(false);
  });

  it("rejects wellnessScore above 100", () => {
    const result = GeminiResponseSchema.safeParse({
      wellnessScore: 101,
      message: "msg",
      studyTip: "tip",
      wellnessRecommendation: "rec",
    });
    expect(result.success).toBe(false);
  });

  it("accepts boundary score 0", () => {
    const result = GeminiResponseSchema.safeParse({
      wellnessScore: 0,
      message: "msg",
      studyTip: "tip",
      wellnessRecommendation: "rec",
    });
    expect(result.success).toBe(true);
  });

  it("accepts boundary score 100", () => {
    const result = GeminiResponseSchema.safeParse({
      wellnessScore: 100,
      message: "msg",
      studyTip: "tip",
      wellnessRecommendation: "rec",
    });
    expect(result.success).toBe(true);
  });
});

describe("WellnessEntrySchema", () => {
  const validEntry: WellnessEntry = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    timestamp: "2024-01-15T10:30:00.000Z",
    mood: "stressed",
    stressLevel: 8,
    triggers: ["exams"],
    reflection: "Hard day",
    result: {
      wellnessScore: 40,
      message: "You are managing well.",
      studyTip: "Break tasks into smaller chunks.",
      wellnessRecommendation: "Sleep 7–8 hours tonight.",
    },
    burnoutLevel: "High",
  };

  it("accepts a valid entry", () => {
    expect(WellnessEntrySchema.safeParse(validEntry).success).toBe(true);
  });

  it("rejects an invalid burnoutLevel", () => {
    const result = WellnessEntrySchema.safeParse({ ...validEntry, burnoutLevel: "Critical" });
    expect(result.success).toBe(false);
  });

  it("rejects a non-UUID id", () => {
    const result = WellnessEntrySchema.safeParse({ ...validEntry, id: "not-a-uuid" });
    expect(result.success).toBe(false);
  });
});

describe("ApiResponseSchema", () => {
  it("accepts a valid API response", () => {
    const result = ApiResponseSchema.safeParse({
      result: {
        wellnessScore: 60,
        message: "Keep going.",
        studyTip: "Use spaced repetition.",
        wellnessRecommendation: "Hydrate regularly.",
      },
      burnoutLevel: "Medium",
    });
    expect(result.success).toBe(true);
  });
});

// ─── Utility Tests ───────────────────────────────────────────────────────────

// ─── Constants Tests ──────────────────────────────────────────────────────────

describe("MOOD_LABELS", () => {
  it("has a label for every mood", () => {
    const moods = ["happy", "okay", "sad", "stressed", "overwhelmed"] as const;
    moods.forEach((m) => expect(MOOD_LABELS[m]).toBeTruthy());
  });
});

describe("TRIGGER_LABELS", () => {
  it("has a label for every trigger", () => {
    const triggers = [
      "exams",
      "results",
      "family_pressure",
      "time_management",
      "competition",
      "sleep_issues",
    ] as const;
    triggers.forEach((t) => expect(TRIGGER_LABELS[t]).toBeTruthy());
  });
});

describe("BURNOUT_STYLES", () => {
  it("has Tailwind classes for each burnout level", () => {
    (["Low", "Medium", "High"] as const).forEach((level) => {
      expect(BURNOUT_STYLES[level]).toContain("bg-");
    });
  });
});

describe("getBurnoutLevel", () => {
  it("returns Low for stress 1", () => expect(getBurnoutLevel(1)).toBe("Low"));
  it("returns Low for stress 4", () => expect(getBurnoutLevel(4)).toBe("Low"));
  it("returns Medium for stress 5", () => expect(getBurnoutLevel(5)).toBe("Medium"));
  it("returns Medium for stress 7", () => expect(getBurnoutLevel(7)).toBe("Medium"));
  it("returns High for stress 8", () => expect(getBurnoutLevel(8)).toBe("High"));
  it("returns High for stress 10", () => expect(getBurnoutLevel(10)).toBe("High"));
});

describe("sanitizeText", () => {
  it("trims leading and trailing whitespace", () => {
    expect(sanitizeText("  hello  ")).toBe("hello");
  });

  it("removes < and > characters", () => {
    expect(sanitizeText("<script>alert(1)</script>")).toBe("scriptalert(1)/script");
  });

  it("removes double-quote characters", () => {
    expect(sanitizeText('say "hello"')).toBe("say hello");
  });

  it("removes single-quote characters", () => {
    expect(sanitizeText("it's fine")).toBe("its fine");
  });

  it("removes ampersands", () => {
    expect(sanitizeText("cats & dogs")).toBe("cats  dogs");
  });

  it("returns clean text unchanged", () => {
    expect(sanitizeText("I feel great today")).toBe("I feel great today");
  });
});

// ─── localStorage Utility Tests ──────────────────────────────────────────────

const mockEntry: WellnessEntry = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  timestamp: "2024-01-15T10:30:00.000Z",
  mood: "happy",
  stressLevel: 2,
  triggers: [],
  result: {
    wellnessScore: 90,
    message: "Great!",
    studyTip: "Keep it up.",
    wellnessRecommendation: "Celebrate small wins.",
  },
  burnoutLevel: "Low",
};

describe("getEntries / saveEntry — server-side guards", () => {
  it("saveEntry is a no-op when window is undefined", () => {
    const original = globalThis.window;
    // @ts-expect-error — intentionally simulating SSR environment
    delete globalThis.window;
    expect(() => saveEntry(mockEntry)).not.toThrow();
    globalThis.window = original;
  });

  it("getEntries returns [] when window is undefined", () => {
    const original = globalThis.window;
    // @ts-expect-error — intentionally simulating SSR environment
    delete globalThis.window;
    expect(getEntries()).toEqual([]);
    globalThis.window = original;
  });
});

describe("getEntries / saveEntry", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("returns an empty array when localStorage is empty", () => {
    expect(getEntries()).toEqual([]);
  });

  it("saves and retrieves a single entry", () => {
    saveEntry(mockEntry);
    const entries = getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0]?.id).toBe(mockEntry.id);
  });

  it("prepends new entries (most recent first)", () => {
    const older: WellnessEntry = { ...mockEntry, id: "550e8400-e29b-41d4-a716-446655440001" };
    const newer: WellnessEntry = { ...mockEntry, id: "550e8400-e29b-41d4-a716-446655440002" };
    saveEntry(older);
    saveEntry(newer);
    const entries = getEntries();
    expect(entries[0]?.id).toBe(newer.id);
    expect(entries[1]?.id).toBe(older.id);
  });

  it("keeps at most 5 entries", () => {
    for (let i = 0; i < 7; i++) {
      saveEntry({
        ...mockEntry,
        id: `550e8400-e29b-41d4-a716-44665544000${i}`,
      });
    }
    expect(getEntries()).toHaveLength(5);
  });

  it("returns empty array when localStorage contains invalid JSON", () => {
    localStorage.setItem("wellness_entries", "not-valid-json{{");
    expect(getEntries()).toEqual([]);
  });

  it("returns empty array when localStorage contains a non-array", () => {
    localStorage.setItem("wellness_entries", JSON.stringify({ foo: "bar" }));
    expect(getEntries()).toEqual([]);
  });

  it("silently skips corrupt entries and keeps valid ones", () => {
    localStorage.setItem(
      "wellness_entries",
      JSON.stringify([{ bad: "data" }, mockEntry]),
    );
    const entries = getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0]?.id).toBe(mockEntry.id);
  });
});
