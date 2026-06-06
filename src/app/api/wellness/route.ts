import { type NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { WellnessRequestSchema } from "@/lib/schemas";
import { getWellnessSuggestion } from "@/lib/gemini";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBurnoutLevel, sanitizeText } from "@/lib/utils";

export async function POST(req: NextRequest): Promise<NextResponse> {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim();

  const { allowed, retryAfter } = checkRateLimit(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfter ?? 60) } },
    );
  }

  try {
    const body: unknown = await req.json();
    const parsed = WellnessRequestSchema.parse(body);

    if (parsed.reflection) {
      parsed.reflection = sanitizeText(parsed.reflection);
    }

    const result = await getWellnessSuggestion(parsed);
    const burnoutLevel = getBurnoutLevel(parsed.stressLevel);

    return NextResponse.json({ result, burnoutLevel });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid input.", details: error.flatten().fieldErrors },
        { status: 400 },
      );
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Malformed JSON body." }, { status: 400 });
    }
    // Avoid leaking internal details to the client
    console.error("[wellness/route] Unhandled error:", error);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
