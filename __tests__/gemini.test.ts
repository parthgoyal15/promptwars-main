import { describe, it, expect, vi, beforeEach } from "vitest";

// ── Mock server-only so it does not throw in the test environment ─────────────
vi.mock("server-only", () => ({}));

// ── Mock the Generative AI SDK ────────────────────────────────────────────────
const mockGenerateContent = vi.fn();
vi.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: vi.fn(() => ({
    getGenerativeModel: vi.fn(() => ({
      generateContent: mockGenerateContent,
    })),
  })),
}));

// Import AFTER mocks are registered
import { getWellnessSuggestion } from "@/lib/gemini";
import type { WellnessRequest } from "@/lib/schemas";

const validInput: WellnessRequest = {
  mood: "stressed",
  stressLevel: 7,
  triggers: ["exams", "time_management"],
  reflection: "Struggling to keep up with the syllabus.",
};

const validGeminiPayload = {
  wellnessScore: 55,
  message: "You are handling a tough period — keep going.",
  studyTip: "Try the Pomodoro technique to stay focused.",
  wellnessRecommendation: "Take a 10-minute walk after each session.",
};

function makeResponse(text: string) {
  return { response: { text: () => text } };
}

describe("getWellnessSuggestion", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("GEMINI_API_KEY", "test-key-123");
    mockGenerateContent.mockReset();
  });

  it("returns parsed GeminiResponse for valid JSON output", async () => {
    mockGenerateContent.mockResolvedValue(makeResponse(JSON.stringify(validGeminiPayload)));

    const result = await getWellnessSuggestion(validInput);

    expect(result.wellnessScore).toBe(55);
    expect(result.message).toBe(validGeminiPayload.message);
    expect(result.studyTip).toBe(validGeminiPayload.studyTip);
    expect(result.wellnessRecommendation).toBe(validGeminiPayload.wellnessRecommendation);
  });

  it("strips markdown code fences before parsing", async () => {
    const fenced = "```json\n" + JSON.stringify(validGeminiPayload) + "\n```";
    mockGenerateContent.mockResolvedValue(makeResponse(fenced));

    const result = await getWellnessSuggestion(validInput);
    expect(result.wellnessScore).toBe(55);
  });

  it("strips plain code fences without language tag", async () => {
    const fenced = "```\n" + JSON.stringify(validGeminiPayload) + "\n```";
    mockGenerateContent.mockResolvedValue(makeResponse(fenced));

    const result = await getWellnessSuggestion(validInput);
    expect(result.wellnessScore).toBe(55);
  });

  it("returns mock response when GEMINI_API_KEY is empty", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const result = await getWellnessSuggestion(validInput);
    expect(result.wellnessScore).toBeGreaterThanOrEqual(0);
    expect(result.message).toBeTruthy();
  });

  it("returns mock response when GEMINI_API_KEY is the placeholder value", async () => {
    vi.stubEnv("GEMINI_API_KEY", "your_gemini_api_key_here");
    const result = await getWellnessSuggestion(validInput);
    expect(result.studyTip).toBeTruthy();
  });

  it("throws ZodError when Gemini returns an invalid schema", async () => {
    mockGenerateContent.mockResolvedValue(makeResponse(JSON.stringify({ foo: "bar" })));
    await expect(getWellnessSuggestion(validInput)).rejects.toThrow();
  });

  it("throws SyntaxError when Gemini returns non-JSON text", async () => {
    mockGenerateContent.mockResolvedValue(makeResponse("Sorry, I cannot help with that."));
    await expect(getWellnessSuggestion(validInput)).rejects.toThrow(SyntaxError);
  });

  it("propagates network errors from the SDK", async () => {
    mockGenerateContent.mockRejectedValue(new Error("Network error"));
    await expect(getWellnessSuggestion(validInput)).rejects.toThrow("Network error");
  });

  it("works with minimal input (no reflection, no triggers)", async () => {
    mockGenerateContent.mockResolvedValue(makeResponse(JSON.stringify(validGeminiPayload)));

    const minimalInput: WellnessRequest = { mood: "okay", stressLevel: 3, triggers: [] };
    const result = await getWellnessSuggestion(minimalInput);
    expect(result).toBeDefined();
  });
});
