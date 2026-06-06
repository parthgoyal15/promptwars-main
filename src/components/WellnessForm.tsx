"use client";

import { useEffect, useState } from "react";
import {
  MOODS,
  TRIGGERS,
  ApiResponseSchema,
  type ApiResponse,
  type Mood,
  type Trigger,
  type WellnessEntry,
} from "@/lib/schemas";
import { getEntries, saveEntry } from "@/lib/utils";
import { WellnessResult } from "./WellnessResult";

const MOOD_LABELS: Record<Mood, string> = {
  happy: "😊 Happy",
  okay: "😐 Okay",
  sad: "😢 Sad",
  stressed: "😰 Stressed",
  overwhelmed: "😵 Overwhelmed",
};

const TRIGGER_LABELS: Record<Trigger, string> = {
  exams: "Exams",
  results: "Results",
  family_pressure: "Family Pressure",
  time_management: "Time Management",
  competition: "Competition",
  sleep_issues: "Sleep Issues",
};

function MoodHistory({ entries }: { entries: WellnessEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section aria-label="Recent mood history" className="mt-8">
      <h2 className="mb-3 text-base font-semibold text-gray-800">Recent Entries</h2>
      <ol className="space-y-2" aria-label="Mood history entries">
        {entries.map((e) => (
          <li
            key={e.id}
            className="flex items-center justify-between rounded-md bg-white px-4 py-2 text-sm shadow-sm"
          >
            <span className="font-medium capitalize text-gray-700">{e.mood}</span>
            <span className="text-gray-500">Stress {e.stressLevel}/10</span>
            <span className="text-gray-400">{new Date(e.timestamp).toLocaleDateString()}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function WellnessForm() {
  const [mood, setMood] = useState<Mood>("okay");
  const [stressLevel, setStressLevel] = useState(5);
  const [triggers, setTriggers] = useState<Trigger[]>([]);
  const [reflection, setReflection] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [history, setHistory] = useState<WellnessEntry[]>([]);

  useEffect(() => {
    setHistory(getEntries());
  }, []);

  function toggleTrigger(trigger: Trigger) {
    setTriggers((prev) =>
      prev.includes(trigger) ? prev.filter((t) => t !== trigger) : [...prev, trigger],
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch("/api/wellness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood, stressLevel, triggers, reflection: reflection || undefined }),
      });

      const data: unknown = await res.json();

      if (!res.ok) {
        const msg =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Something went wrong. Please try again.";
        setError(msg);
        return;
      }

      const parsed = ApiResponseSchema.parse(data);
      setResponse(parsed);

      const entry: WellnessEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        mood,
        stressLevel,
        triggers,
        reflection: reflection || undefined,
        result: parsed.result,
        burnoutLevel: parsed.burnoutLevel,
      };

      saveEntry(entry);
      setHistory(getEntries());
    } catch {
      setError("Unexpected error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        aria-label="Wellness check-in form"
        className="space-y-6 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
      >
        {/* Mood */}
        <fieldset aria-required="true">
          <legend className="text-sm font-semibold text-gray-700">
            How are you feeling right now?{" "}
            <span className="text-red-500" aria-hidden="true">*</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <label
                key={m}
                className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${
                  mood === m
                    ? "border-blue-500 bg-blue-50 font-medium text-blue-700"
                    : "border-gray-300 text-gray-600 hover:border-gray-400"
                }`}
              >
                <input
                  type="radio"
                  name="mood"
                  value={m}
                  checked={mood === m}
                  onChange={() => setMood(m)}
                  className="sr-only"
                  aria-label={MOOD_LABELS[m]}
                />
                {MOOD_LABELS[m]}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Stress level */}
        <div>
          <label htmlFor="stress-level" className="text-sm font-semibold text-gray-700">
            Stress Level:{" "}
            <span aria-live="polite" className="font-bold text-blue-600">
              {stressLevel}/10
            </span>
          </label>
          <input
            id="stress-level"
            type="range"
            min={1}
            max={10}
            step={1}
            value={stressLevel}
            onChange={(e) => setStressLevel(Number(e.target.value))}
            aria-valuemin={1}
            aria-valuemax={10}
            aria-valuenow={stressLevel}
            aria-valuetext={`${stressLevel} out of 10`}
            className="mt-2 w-full accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-400" aria-hidden="true">
            <span>Low (1)</span>
            <span>High (10)</span>
          </div>
        </div>

        {/* Triggers */}
        <fieldset>
          <legend className="text-sm font-semibold text-gray-700">
            Select stress triggers{" "}
            <span className="font-normal text-gray-400">(optional)</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {TRIGGERS.map((t) => (
              <label
                key={t}
                className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${
                  triggers.includes(t)
                    ? "border-blue-500 bg-blue-50 font-medium text-blue-700"
                    : "border-gray-300 text-gray-600 hover:border-gray-400"
                }`}
              >
                <input
                  type="checkbox"
                  checked={triggers.includes(t)}
                  onChange={() => toggleTrigger(t)}
                  className="sr-only"
                  aria-label={TRIGGER_LABELS[t]}
                />
                {TRIGGER_LABELS[t]}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Reflection */}
        <div>
          <label htmlFor="reflection" className="text-sm font-semibold text-gray-700">
            Reflection{" "}
            <span className="font-normal text-gray-400">(optional, max 500 characters)</span>
          </label>
          <textarea
            id="reflection"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="What's on your mind?"
            aria-describedby="reflection-hint"
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <p id="reflection-hint" className="mt-1 text-xs text-gray-400">
            {reflection.length}/500 characters
          </p>
        </div>

        {/* Error */}
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? "Getting guidance…" : "Get Wellness Guidance"}
        </button>
      </form>

      {response && <WellnessResult result={response.result} burnoutLevel={response.burnoutLevel} />}

      <MoodHistory entries={history} />
    </>
  );
}
