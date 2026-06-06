import { WellnessForm } from "@/components/WellnessForm";

export default function Home() {
  return (
    <main id="main-content" className="mx-auto max-w-xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Student Mental Wellness Tracker</h1>
        <p className="mt-1 text-sm text-gray-600">
          AI-powered support for JEE · NEET · UPSC · CAT · GATE · CUET · Board Exams
        </p>
      </header>
      <WellnessForm />
    </main>
  );
}
