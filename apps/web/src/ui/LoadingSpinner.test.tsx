import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoadingSpinner } from "./LoadingSpinner";

describe("LoadingSpinner", () => {
  it("renders spinner variant by default", () => {
    render(<LoadingSpinner />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();
  });

  it("renders dots variant when specified", () => {
    render(<LoadingSpinner variant="dots" />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();
  });

  it("renders label when provided", () => {
    render(<LoadingSpinner label="Loading page..." />);
    expect(screen.getByText("Loading page...")).toBeInTheDocument();
  });

  it("does not render label when not provided", () => {
    render(<LoadingSpinner />);
    expect(screen.queryByText("Loading")).not.toBeInTheDocument();
  });

  it("renders dots variant with label", () => {
    render(<LoadingSpinner variant="dots" label="Processing..." />);
    expect(screen.getByText("Processing...")).toBeInTheDocument();
  });

  it("renders with different sizes", () => {
    const { rerender } = render(<LoadingSpinner size="sm" />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();

    rerender(<LoadingSpinner size="md" />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();

    rerender(<LoadingSpinner size="lg" />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();

    rerender(<LoadingSpinner size="xl" />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();
  });

  it("renders label with all size variants", () => {
    const { rerender } = render(<LoadingSpinner size="sm" label="Small" />);
    expect(screen.getByText("Small")).toBeInTheDocument();

    rerender(<LoadingSpinner size="md" label="Medium" />);
    expect(screen.getByText("Medium")).toBeInTheDocument();

    rerender(<LoadingSpinner size="lg" label="Large" />);
    expect(screen.getByText("Large")).toBeInTheDocument();

    rerender(<LoadingSpinner size="xl" label="Extra Large" />);
    expect(screen.getByText("Extra Large")).toBeInTheDocument();
  });
});
