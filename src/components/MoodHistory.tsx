import { memo } from "react";
import type { WellnessEntry } from "@/lib/schemas";

interface MoodHistoryProps {
  entries: WellnessEntry[];
}

/**
 * Displays the last 5 mood check-in entries stored in localStorage.
 * Renders nothing when the entry list is empty.
 */
export const MoodHistory = memo(function MoodHistory({ entries }: MoodHistoryProps) {
  if (entries.length === 0) return null;

  return (
    <section aria-label="Recent mood history" className="mt-8">
      <h2 className="mb-3 text-base font-semibold text-gray-800">Recent Entries</h2>
      <ol className="space-y-2" aria-label="Mood history entries">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center justify-between rounded-md bg-white px-4 py-2 text-sm shadow-sm"
          >
            <span className="font-medium capitalize text-gray-700">{entry.mood}</span>
            <span className="text-gray-500">Stress {entry.stressLevel}/10</span>
            <span className="text-gray-400">
              {new Date(entry.timestamp).toLocaleDateString()}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
});
