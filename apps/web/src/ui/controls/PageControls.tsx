import { useCallback, useState } from "react";

type PageControlsProps = { currentPage: number; totalPages: number; onPageChange: (page: number) => void };

export function PageControls({ currentPage, totalPages, onPageChange }: PageControlsProps) {
  const [inputValue, setInputValue] = useState("");

  const handlePrevious = useCallback(() => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  }, [currentPage, onPageChange]);

  const handleNext = useCallback(() => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  }, [currentPage, totalPages, onPageChange]);

  const handleInputSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const page = parseInt(inputValue, 10);
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      onPageChange(page);
      setInputValue("");
    }
  }, [inputValue, onPageChange, setInputValue, totalPages]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, [setInputValue]);

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={handlePrevious}
        disabled={currentPage <= 1}
        className="h-9 w-9 flex items-center justify-center bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label="Previous page"
        title="Previous page">
        <i className="i-bi-chevron-left w-4 h-4" />
      </button>

      <div className="flex items-center gap-1.5">
        <form onSubmit={handleInputSubmit} className="flex items-center">
          <input
            type="number"
            value={inputValue || currentPage}
            onChange={handleInputChange}
            onFocus={() => setInputValue("")}
            onBlur={() => setInputValue("")}
            min={1}
            max={totalPages}
            className="h-9 w-14 px-1 bg-surface-1 text-text-1 border border-border rounded text-sm text-center focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
            aria-label="Current page" />
        </form>
        <span className="text-sm text-text-2 font-medium whitespace-nowrap">/ {totalPages}</span>
      </div>

      <button
        onClick={handleNext}
        disabled={currentPage >= totalPages}
        className="h-9 w-9 flex items-center justify-center bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label="Next page"
        title="Next page">
        <i className="i-bi-chevron-right w-4 h-4" />
      </button>
    </div>
  );
}
