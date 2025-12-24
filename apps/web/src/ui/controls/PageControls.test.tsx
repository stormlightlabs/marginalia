import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PageControls } from "./PageControls";

describe("PageControls", () => {
  it("renders current page and total pages", () => {
    const onPageChange = vi.fn();
    render(<PageControls currentPage={5} totalPages={10} onPageChange={onPageChange} />);

    expect(screen.getByDisplayValue("5")).toBeInTheDocument();
    expect(screen.getByText("/ 10")).toBeInTheDocument();
  });

  it("calls onPageChange when next button is clicked", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<PageControls currentPage={5} totalPages={10} onPageChange={onPageChange} />);

    const nextButton = screen.getByLabelText("Next page");
    await user.click(nextButton);

    expect(onPageChange).toHaveBeenCalledWith(6);
  });

  it("calls onPageChange when previous button is clicked", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<PageControls currentPage={5} totalPages={10} onPageChange={onPageChange} />);

    const prevButton = screen.getByLabelText("Previous page");
    await user.click(prevButton);

    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("disables previous button on first page", () => {
    const onPageChange = vi.fn();
    render(<PageControls currentPage={1} totalPages={10} onPageChange={onPageChange} />);

    const prevButton = screen.getByLabelText("Previous page");
    expect(prevButton).toBeDisabled();
  });

  it("disables next button on last page", () => {
    const onPageChange = vi.fn();
    render(<PageControls currentPage={10} totalPages={10} onPageChange={onPageChange} />);

    const nextButton = screen.getByLabelText("Next page");
    expect(nextButton).toBeDisabled();
  });

  it("navigates to page when input is submitted", () => {
    const onPageChange = vi.fn();
    render(<PageControls currentPage={5} totalPages={10} onPageChange={onPageChange} />);

    const input = screen.getByLabelText("Current page") as HTMLInputElement;
    const form = input.closest("form")!;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "8" } });
    fireEvent.submit(form);

    expect(onPageChange).toHaveBeenCalledWith(8);
  });
});
