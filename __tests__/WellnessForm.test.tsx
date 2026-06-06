import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WellnessForm } from "@/components/WellnessForm";
import { WellnessResult } from "@/components/WellnessResult";
import { MoodHistory } from "@/components/MoodHistory";
import type { GeminiResponse, BurnoutLevel, WellnessEntry } from "@/lib/schemas";

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock("@/lib/utils", () => ({
  getEntries: vi.fn(() => []),
  saveEntry: vi.fn(),
}));

/** Make next/dynamic behave synchronously via React.lazy + Suspense. */
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<{ default: React.ComponentType<Record<string, unknown>> }>) => {
    const Lazy = React.lazy(loader);
    function DynamicWrapper(props: Record<string, unknown>) {
      return React.createElement(React.Suspense, { fallback: null }, React.createElement(Lazy, props));
    }
    return DynamicWrapper;
  },
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

const validApiResponse = {
  result: {
    wellnessScore: 65,
    message: "You are managing pressure well.",
    studyTip: "Use the Pomodoro technique.",
    wellnessRecommendation: "Take a 10-minute walk every hour.",
  },
  burnoutLevel: "Medium",
};

function makeOkResponse(body: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function makeErrorResponse(body: unknown, status = 400) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

// ─── WellnessForm Tests ───────────────────────────────────────────────────────

describe("WellnessForm", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("renders all mood options", () => {
    render(<WellnessForm />);
    ["Happy", "Okay", "Sad", "Stressed", "Overwhelmed"].forEach((label) => {
      expect(screen.getByRole("radio", { name: new RegExp(label, "i") })).toBeInTheDocument();
    });
  });

  it("renders the stress level slider with accessible attributes", () => {
    render(<WellnessForm />);
    const slider = screen.getByRole("slider");
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute("aria-valuemin", "1");
    expect(slider).toHaveAttribute("aria-valuemax", "10");
  });

  it("renders all trigger checkboxes", () => {
    render(<WellnessForm />);
    [
      /exams/i,
      /results/i,
      /family pressure/i,
      /time management/i,
      /competition/i,
      /sleep issues/i,
    ].forEach((label) => {
      expect(screen.getByRole("checkbox", { name: label })).toBeInTheDocument();
    });
  });

  it("renders the reflection textarea with label and character count", () => {
    render(<WellnessForm />);
    expect(screen.getByLabelText(/reflection/i)).toBeInTheDocument();
    expect(screen.getByText(/0\/500 characters/i)).toBeInTheDocument();
  });

  it("renders the submit button", () => {
    render(<WellnessForm />);
    expect(screen.getByRole("button", { name: /get wellness guidance/i })).toBeInTheDocument();
  });

  it("updates character count as user types in reflection", async () => {
    const user = userEvent.setup();
    render(<WellnessForm />);

    const textarea = screen.getByLabelText(/reflection/i);
    await user.type(textarea, "Hello");
    expect(screen.getByText(/5\/500 characters/i)).toBeInTheDocument();
  });

  it("updates stress level display when slider changes", () => {
    render(<WellnessForm />);
    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "8" } });
    expect(screen.getByText(/8\/10/i)).toBeInTheDocument();
  });

  it("changes selected mood when a different radio is clicked", async () => {
    const user = userEvent.setup();
    render(<WellnessForm />);

    const stressedRadio = screen.getByRole("radio", { name: /stressed/i });
    await user.click(stressedRadio);

    expect(stressedRadio).toBeChecked();
  });

  it("toggles trigger on checkbox click", async () => {
    const user = userEvent.setup();
    render(<WellnessForm />);

    const examsCheckbox = screen.getByRole("checkbox", { name: /exams/i });
    await user.click(examsCheckbox);
    expect(examsCheckbox).toBeChecked();

    await user.click(examsCheckbox);
    expect(examsCheckbox).not.toBeChecked();
  });

  it("shows wellness result after successful submission", async () => {
    mockFetch.mockReturnValue(makeOkResponse(validApiResponse));
    const user = userEvent.setup();
    render(<WellnessForm />);

    await user.click(screen.getByRole("button", { name: /get wellness guidance/i }));

    await waitFor(() => {
      expect(screen.getByText(/wellness summary/i)).toBeInTheDocument();
    });

    expect(screen.getByText("You are managing pressure well.")).toBeInTheDocument();
    expect(screen.getByText("Use the Pomodoro technique.")).toBeInTheDocument();
  });

  it("disables submit button while loading", async () => {
    let resolvePromise!: (value: Response) => void;
    mockFetch.mockReturnValue(
      new Promise<Response>((resolve) => {
        resolvePromise = resolve;
      }),
    );

    const user = userEvent.setup();
    render(<WellnessForm />);
    await user.click(screen.getByRole("button", { name: /get wellness guidance/i }));

    expect(screen.getByRole("button", { name: /getting guidance/i })).toBeDisabled();

    // Resolve the pending fetch inside act() so React flushes all state updates
    await act(async () => {
      resolvePromise(new Response(JSON.stringify(validApiResponse), { status: 200 }));
      await Promise.resolve();
    });
  });

  it("shows error message on API failure", async () => {
    mockFetch.mockReturnValue(makeErrorResponse({ error: "Invalid input." }, 400));

    const user = userEvent.setup();
    render(<WellnessForm />);
    await user.click(screen.getByRole("button", { name: /get wellness guidance/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Invalid input.");
    });
  });

  it("shows fallback error when API returns no error field", async () => {
    mockFetch.mockReturnValue(makeErrorResponse({}, 500));

    const user = userEvent.setup();
    render(<WellnessForm />);
    await user.click(screen.getByRole("button", { name: /get wellness guidance/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });

  it("shows error message when fetch throws", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    const user = userEvent.setup();
    render(<WellnessForm />);
    await user.click(screen.getByRole("button", { name: /get wellness guidance/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });

  it("sends correct Content-Type and method to the API", async () => {
    mockFetch.mockReturnValue(makeOkResponse(validApiResponse));
    const user = userEvent.setup();
    render(<WellnessForm />);

    await user.click(screen.getByRole("button", { name: /get wellness guidance/i }));
    await waitFor(() => screen.getByText(/wellness summary/i));

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/wellness",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "Content-Type": "application/json" }),
      }),
    );
  });

  it("renders mood history list when entries are present", async () => {
    const { getEntries } = await import("@/lib/utils");
    vi.mocked(getEntries).mockReturnValue([
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        timestamp: "2024-01-15T10:30:00.000Z",
        mood: "okay",
        stressLevel: 3,
        triggers: [],
        result: validApiResponse.result,
        burnoutLevel: "Low",
      },
    ]);

    render(<WellnessForm />);

    await waitFor(() => {
      expect(screen.getByRole("list", { name: /mood history entries/i })).toBeInTheDocument();
    });

    expect(screen.getByText(/stress 3\/10/i)).toBeInTheDocument();

    vi.mocked(getEntries).mockReturnValue([]);
  });
});

// ─── WellnessResult Tests ─────────────────────────────────────────────────────

describe("WellnessResult", () => {
  const result: GeminiResponse = {
    wellnessScore: 72,
    message: "Stay consistent.",
    studyTip: "Review notes daily.",
    wellnessRecommendation: "Meditate for 5 minutes.",
  };

  it("renders wellness score with meter role", () => {
    render(<WellnessResult result={result} burnoutLevel={"Low" as BurnoutLevel} />);
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuenow", "72");
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
  });

  it("renders burnout level badge", () => {
    render(<WellnessResult result={result} burnoutLevel={"Low" as BurnoutLevel} />);
    expect(screen.getByText(/low risk/i)).toBeInTheDocument();
  });

  it("renders all AI fields", () => {
    render(<WellnessResult result={result} burnoutLevel={"Medium" as BurnoutLevel} />);
    expect(screen.getByText("Stay consistent.")).toBeInTheDocument();
    expect(screen.getByText("Review notes daily.")).toBeInTheDocument();
    expect(screen.getByText("Meditate for 5 minutes.")).toBeInTheDocument();
  });

  it("renders High burnout level", () => {
    render(<WellnessResult result={result} burnoutLevel={"High" as BurnoutLevel} />);
    expect(screen.getByText(/high risk/i)).toBeInTheDocument();
  });

  it("renders disclaimer text", () => {
    render(<WellnessResult result={result} burnoutLevel={"Low" as BurnoutLevel} />);
    expect(screen.getByText(/not a substitute for professional/i)).toBeInTheDocument();
  });

  it("has live region for screen reader announcements", () => {
    render(<WellnessResult result={result} burnoutLevel={"Low" as BurnoutLevel} />);
    const section = screen.getByRole("region", { name: /wellness guidance/i });
    expect(section).toHaveAttribute("aria-live", "polite");
  });

  it("renders score label", () => {
    const { container } = render(
      <WellnessResult result={result} burnoutLevel={"Low" as BurnoutLevel} />,
    );
    const scoreBar = within(container).getByRole("meter");
    expect(scoreBar).toHaveAttribute("aria-label", "Wellness score: 72 out of 100");
  });
});

// ─── MoodHistory Tests ────────────────────────────────────────────────────────

describe("MoodHistory", () => {
  const entry: WellnessEntry = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    timestamp: "2024-03-15T10:00:00.000Z",
    mood: "stressed",
    stressLevel: 7,
    triggers: ["exams"],
    result: {
      wellnessScore: 55,
      message: "Keep going.",
      studyTip: "Break tasks down.",
      wellnessRecommendation: "Rest well tonight.",
    },
    burnoutLevel: "Medium",
  };

  it("renders nothing when entries list is empty", () => {
    const { container } = render(<MoodHistory entries={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders a list when entries are present", () => {
    render(<MoodHistory entries={[entry]} />);
    expect(screen.getByRole("list", { name: /mood history entries/i })).toBeInTheDocument();
  });

  it("displays mood, stress level, and date for each entry", () => {
    render(<MoodHistory entries={[entry]} />);
    expect(screen.getByText(/stressed/i)).toBeInTheDocument();
    expect(screen.getByText(/stress 7\/10/i)).toBeInTheDocument();
  });

  it("renders multiple entries", () => {
    const second: WellnessEntry = {
      ...entry,
      id: "550e8400-e29b-41d4-a716-446655440001",
      mood: "happy",
      stressLevel: 2,
      burnoutLevel: "Low",
    };
    render(<MoodHistory entries={[entry, second]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
