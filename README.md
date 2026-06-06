# Student Mental Wellness Tracker

An AI-powered wellness check-in tool for students preparing for competitive exams (JEE, NEET, UPSC, CAT, GATE, CUET, Board Exams).

---

## Architecture

```
src/
├── app/
│   ├── api/wellness/route.ts   # POST handler — rate limit → validate → Gemini → respond
│   ├── layout.tsx              # Root layout with skip-nav and metadata
│   ├── page.tsx                # Server component entry point
│   └── globals.css             # Tailwind base + focus-visible styles
├── components/
│   ├── WellnessForm.tsx        # Client component — form state, API call, history
│   └── WellnessResult.tsx      # Pure display component for AI response
└── lib/
    ├── schemas.ts              # All Zod schemas and derived TypeScript types
    ├── gemini.ts               # Server-only Gemini service (validated I/O)
    ├── rateLimit.ts            # In-memory IP rate limiter (10 req/min)
    └── utils.ts                # Burnout level, sanitize, localStorage helpers
```

### Key design decisions

| Concern | Decision |
|---|---|
| AI calls | Server-side only via `/api/wellness` — API key never exposed to browser |
| Validation | Zod on both request **and** Gemini response — invalid AI output is rejected |
| Rate limiting | In-memory per-IP (10 req/min) — sufficient for demo, swap for Redis in production |
| Persistence | `localStorage` — no database needed, last 5 entries validated on read |
| State | `useState` / `useEffect` — no external state library |
| Security | `server-only` package prevents `gemini.ts` from being bundled client-side |

---

## Features

- **Mood selection** — happy · okay · sad · stressed · overwhelmed
- **Stress level** — 1–10 slider with live label
- **Trigger selection** — exams, results, family pressure, time management, competition, sleep issues
- **Optional reflection** — free text, max 500 characters, sanitized server-side
- **AI wellness response** — score, message, study tip, recommendation (Gemini 1.5 Flash)
- **Burnout indicator** — Low (1–4) / Medium (5–7) / High (8–10)
- **Mood history** — last 5 entries from localStorage

---

## Security

- Gemini API key stored in `.env.local`, never sent to the browser
- `server-only` import guard on `gemini.ts`
- Zod validation on every inbound request
- Zod validation on every Gemini response before returning to client
- Input sanitization (`<>'"&` stripped) on reflection text
- IP-based rate limiting (429 with `Retry-After` header)
- Safe error messages — no stack traces or internal details sent to client

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Set your Gemini API key
cp .env.example .env.local
# Edit .env.local and paste your key

# 3. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint check |
| `npm test` | Run all tests |
| `npm run test:coverage` | Run tests with coverage report |

---

## Testing

```bash
npm test
npm run test:coverage
```

Test suite:

| File | What it covers |
|---|---|
| `validation.test.ts` | All Zod schemas, `getBurnoutLevel`, `sanitizeText`, localStorage helpers |
| `rateLimit.test.ts` | Rate limiter — allow, block, per-IP isolation, window reset |
| `gemini.test.ts` | Gemini service — valid parse, code-fence stripping, error paths |
| `api.test.ts` | API route — all HTTP responses, sanitization, burnout levels |
| `WellnessForm.test.tsx` | Form interactions, submission, result display, accessibility attributes |

Target: **≥ 80% line/branch/function/statement coverage**

---

## Accessibility

- Semantic HTML (`<main>`, `<header>`, `<section>`, `<fieldset>`, `<legend>`)
- Every input has an associated `<label>`
- Skip-to-content link for keyboard users
- `aria-live="polite"` on result section
- `role="meter"` with `aria-valuenow/min/max` on wellness score
- `role="alert"` on error messages
- `aria-busy` on submit button during loading
- Visible focus ring via `focus-visible` CSS

---

## Disclaimer

This tool provides general wellness support only. It is **not** a substitute for professional mental health care.
