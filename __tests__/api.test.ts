import { describe, it, expect, vi, beforeEach } from "vitest";

// vi.hoisted ensures these are initialised before the vi.mock factory runs
const { mockGetWellnessSuggestion, mockCheckRateLimit } = vi.hoisted(() => ({
  mockGetWellnessSuggestion: vi.fn(),
  mockCheckRateLimit: vi.fn(),
}));

vi.mock("@/lib/gemini", () => ({ getWellnessSuggestion: mockGetWellnessSuggestion }));
vi.mock("@/lib/rateLimit", () => ({ checkRateLimit: mockCheckRateLimit }));

// Replace next/server with lightweight Web-API equivalents
vi.mock("next/server", () => ({
  NextRequest: Request,
  NextResponse: {
    json: (body: unknown, init?: ResponseInit) =>
      new Response(JSON.stringify(body), {
        ...init,
        headers: new Headers({ "content-type": "application/json" }),
      }),
  },
}));

import { POST } from "@/app/api/wellness/route";

const validBody = {
  mood: "stressed",
  stressLevel: 8,
  triggers: ["exams"],
  reflection: "Need help focusing.",
};

const validGeminiResponse = {
  wellnessScore: 45,
  message: "You are managing well.",
  studyTip: "Use spaced repetition.",
  wellnessRecommendation: "Sleep 8 hours tonight.",
};

function makeRequest(body: unknown, ip = "127.0.0.1") {
  return new Request("http://localhost/api/wellness", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  }) as unknown as Parameters<typeof POST>[0];
}

describe("POST /api/wellness", () => {
  beforeEach(() => {
    mockCheckRateLimit.mockReset();
    mockGetWellnessSuggestion.mockReset();
    mockCheckRateLimit.mockReturnValue({ allowed: true });
  });

  it("returns 200 with result and burnoutLevel for valid input", async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    const res = await POST(makeRequest(validBody));
    const data = (await res.json()) as { result: unknown; burnoutLevel: string };

    expect(res.status).toBe(200);
    expect(data.result).toEqual(validGeminiResponse);
    expect(data.burnoutLevel).toBe("High");
  });

  it("computes Medium burnout for stressLevel 5", async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    const res = await POST(makeRequest({ ...validBody, stressLevel: 5 }));
    const data = (await res.json()) as { burnoutLevel: string };

    expect(data.burnoutLevel).toBe("Medium");
  });

  it("computes Low burnout for stressLevel 4", async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    const res = await POST(makeRequest({ ...validBody, stressLevel: 4 }));
    const data = (await res.json()) as { burnoutLevel: string };

    expect(data.burnoutLevel).toBe("Low");
  });

  it("returns 429 when rate limit is exceeded", async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: false, retryAfter: 42 });

    const res = await POST(makeRequest(validBody));
    const data = (await res.json()) as { error: string };

    expect(res.status).toBe(429);
    expect(data.error).toMatch(/too many requests/i);
  });

  it("returns 429 with default Retry-After when retryAfter is undefined", async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: false });

    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(429);
  });

  it("returns 400 for invalid mood", async () => {
    const res = await POST(makeRequest({ ...validBody, mood: "furious" }));
    const data = (await res.json()) as { error: string };

    expect(res.status).toBe(400);
    expect(data.error).toBe("Invalid input.");
  });

  it("returns 400 for stressLevel out of range", async () => {
    const res = await POST(makeRequest({ ...validBody, stressLevel: 0 }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for missing required fields", async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  it("returns 500 when Gemini service throws", async () => {
    mockGetWellnessSuggestion.mockRejectedValue(new Error("Service unavailable"));

    const res = await POST(makeRequest(validBody));
    const data = (await res.json()) as { error: string };

    expect(res.status).toBe(500);
    expect(data.error).toBe("Internal server error.");
  });

  it("sanitizes reflection text before forwarding to Gemini", async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    await POST(makeRequest({ ...validBody, reflection: "<script>xss</script>" }));

    const callArg = mockGetWellnessSuggestion.mock.calls[0]?.[0] as { reflection: string };
    expect(callArg.reflection).not.toContain("<");
    expect(callArg.reflection).not.toContain(">");
  });

  it("works when reflection is omitted", async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    const { reflection: _r, ...bodyWithoutReflection } = validBody;
    const res = await POST(makeRequest(bodyWithoutReflection));

    expect(res.status).toBe(200);
  });

  it("returns 400 for malformed JSON body", async () => {
    const req = new Request("http://localhost/api/wellness", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "127.0.0.1" },
      body: "{ not: valid json }",
    }) as unknown as Parameters<typeof POST>[0];

    const res = await POST(req);
    const data = (await res.json()) as { error: string };

    expect(res.status).toBe(400);
    expect(data.error).toBe("Malformed JSON body.");
  });

  it("uses first IP when x-forwarded-for contains multiple addresses", async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    const req = new Request("http://localhost/api/wellness", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.0.1, 192.168.1.1, 172.16.0.1",
      },
      body: JSON.stringify(validBody),
    }) as unknown as Parameters<typeof POST>[0];

    const res = await POST(req);
    expect(res.status).toBe(200);
  });

  it('falls back to "unknown" when x-forwarded-for header is absent', async () => {
    mockGetWellnessSuggestion.mockResolvedValue(validGeminiResponse);

    const req = new Request("http://localhost/api/wellness", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validBody),
    }) as unknown as Parameters<typeof POST>[0];

    const res = await POST(req);
    expect(res.status).toBe(200);
  });
});
