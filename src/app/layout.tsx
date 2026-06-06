import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Mental Wellness Tracker",
  description:
    "Track your mood and receive AI-powered wellness guidance tailored for students preparing for JEE, NEET, UPSC, CAT, GATE, CUET, and Board Exams.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
