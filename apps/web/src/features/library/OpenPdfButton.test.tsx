import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { OpenPdfButton } from "./OpenPdfButton";

vi.mock("marginalia-adapter", () => ({ openFile: vi.fn() }));

describe("OpenPdfButton", () => {
  test("renders button with correct text", () => {
    const mockOnFileSelected = vi.fn();
    const mockOnError = vi.fn();

    render(<OpenPdfButton onFileSelected={mockOnFileSelected} onError={mockOnError} />);

    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(screen.getByText("Open PDF")).toBeInTheDocument();
  });

  test("calls onFileSelected when file is selected", async () => {
    const user = userEvent.setup();
    const mockOnFileSelected = vi.fn();
    const mockOnError = vi.fn();

    const mockFile = new File(["test"], "test.pdf", { type: "application/pdf" });
    const mockResult = { file: mockFile };

    const { openFile } = await import("marginalia-adapter");
    vi.mocked(openFile).mockResolvedValue([mockResult]);

    render(<OpenPdfButton onFileSelected={mockOnFileSelected} onError={mockOnError} />);

    await user.click(screen.getByRole("button"));

    expect(openFile).toHaveBeenCalledWith({ accept: [".pdf"], multiple: false });
    expect(mockOnFileSelected).toHaveBeenCalledWith(mockResult);
    expect(mockOnError).not.toHaveBeenCalled();
  });

  test("does not call onFileSelected when no file is selected", async () => {
    const user = userEvent.setup();
    const mockOnFileSelected = vi.fn();
    const mockOnError = vi.fn();

    const { openFile } = await import("marginalia-adapter");
    vi.mocked(openFile).mockResolvedValue([]);

    render(<OpenPdfButton onFileSelected={mockOnFileSelected} onError={mockOnError} />);

    await user.click(screen.getByRole("button"));

    expect(openFile).toHaveBeenCalled();
    expect(mockOnFileSelected).not.toHaveBeenCalled();
    expect(mockOnError).not.toHaveBeenCalled();
  });

  test("calls onError when file selection fails", async () => {
    const user = userEvent.setup();
    const mockOnFileSelected = vi.fn();
    const mockOnError = vi.fn();

    const error = new Error("File selection failed");
    const { openFile } = await import("marginalia-adapter");
    vi.mocked(openFile).mockRejectedValue(error);

    render(<OpenPdfButton onFileSelected={mockOnFileSelected} onError={mockOnError} />);

    await user.click(screen.getByRole("button"));

    expect(openFile).toHaveBeenCalled();
    expect(mockOnFileSelected).not.toHaveBeenCalled();
    expect(mockOnError).toHaveBeenCalledWith(error);
  });

  test("does not call onError when user cancels", async () => {
    const user = userEvent.setup();
    const mockOnFileSelected = vi.fn();
    const mockOnError = vi.fn();

    const abortError = new Error("User cancelled");
    abortError.name = "AbortError";

    const { openFile } = await import("marginalia-adapter");
    vi.mocked(openFile).mockRejectedValue(abortError);

    render(<OpenPdfButton onFileSelected={mockOnFileSelected} onError={mockOnError} />);

    await user.click(screen.getByRole("button"));

    expect(openFile).toHaveBeenCalled();
    expect(mockOnFileSelected).not.toHaveBeenCalled();
    expect(mockOnError).not.toHaveBeenCalled();
  });
});
