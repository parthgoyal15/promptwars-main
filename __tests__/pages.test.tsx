import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorPage from "@/app/error";
import LoadingPage from "@/app/loading";

// ─── Error boundary page ──────────────────────────────────────────────────────

describe("ErrorPage", () => {
  it("renders the error heading", () => {
    render(<ErrorPage error={new Error("test")} reset={vi.fn()} />);
    expect(screen.getByRole("heading", { name: /something went wrong/i })).toBeInTheDocument();
  });

  it("renders a try-again button", () => {
    render(<ErrorPage error={new Error("test")} reset={vi.fn()} />);
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("calls reset when the button is clicked", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    render(<ErrorPage error={new Error("test")} reset={reset} />);
    await user.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("has role=alert for screen-reader announcement", () => {
    render(<ErrorPage error={new Error("test")} reset={vi.fn()} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("logs the error to console.error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErrorPage error={new Error("boom")} reset={vi.fn()} />);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

// ─── Loading page ─────────────────────────────────────────────────────────────

describe("LoadingPage", () => {
  it("renders a loading indicator", () => {
    render(<LoadingPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it("has aria-busy attribute set to true", () => {
    render(<LoadingPage />);
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
  });
});
