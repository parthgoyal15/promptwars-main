/** Shown by Next.js while the page segment is streaming. */
export default function Loading() {
  return (
    <main
      id="main-content"
      className="mx-auto flex max-w-xl items-center justify-center px-4 py-20"
      aria-label="Loading"
      aria-busy="true"
    >
      <p className="text-sm text-gray-500">Loading…</p>
    </main>
  );
}
