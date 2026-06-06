import { memo } from "react";
import type { BurnoutLevel, GeminiResponse } from "@/lib/schemas";
import { BURNOUT_STYLES } from "@/lib/constants";

interface WellnessResultProps {
  result: GeminiResponse;
  burnoutLevel: BurnoutLevel;
}

/**
 * Pure display component for the AI-generated wellness response.
 * Wrapped with React.memo — only re-renders when props change.
 */
export const WellnessResult = memo(function WellnessResult({
  result,
  burnoutLevel,
}: WellnessResultProps) {
  return (
    <section
      aria-label="Wellness guidance"
      aria-live="polite"
      className="mt-8 space-y-4 rounded-lg border border-gray-200 bg-white p-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Your Wellness Summary</h2>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${BURNOUT_STYLES[burnoutLevel]}`}
          aria-label={`Burnout risk: ${burnoutLevel}`}
        >
          {burnoutLevel} Risk
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-600">Wellness Score</span>
        <div
          role="meter"
          aria-valuenow={result.wellnessScore}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Wellness score: ${result.wellnessScore} out of 100`}
          className="flex-1 rounded-full bg-gray-200"
        >
          <div
            className="h-2 rounded-full bg-blue-500 transition-all"
            style={{ width: `${result.wellnessScore}%` }}
          />
        </div>
        <span className="text-sm font-semibold text-gray-700" aria-hidden="true">
          {result.wellnessScore}/100
        </span>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700">Message</h3>
        <p className="mt-1 text-sm text-gray-600">{result.message}</p>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700">Study Tip</h3>
        <p className="mt-1 text-sm text-gray-600">{result.studyTip}</p>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700">Wellness Recommendation</h3>
        <p className="mt-1 text-sm text-gray-600">{result.wellnessRecommendation}</p>
      </div>

      <p className="text-xs text-gray-400">
        This tool provides general wellness support only and is not a substitute for professional
        mental health care.
      </p>
    </section>
  );
});
