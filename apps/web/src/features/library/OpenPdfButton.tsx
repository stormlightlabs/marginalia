import { openFile, type OpenFileResult } from "marginalia-adapter";

type OpenPdfButtonProps = { onFileSelected: (file: OpenFileResult) => void; onError: (error: Error) => void };

export function OpenPdfButton({ onFileSelected, onError }: OpenPdfButtonProps) {
  const handleClick = async () => {
    try {
      const results = await openFile({ accept: [".pdf"], multiple: false });

      if (results.length > 0) {
        onFileSelected(results[0]);
      }
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === "AbortError" || error.message.includes("cancelled")) {
          return;
        }
        onError(error);
      } else {
        onError(new Error("Failed to open file"));
      }
    }
  };

  return (
    <button
      onClick={handleClick}
      className="flex items-center gap-2 px-4 py-2 bg-primary text-bg rounded-lg hover:bg-accent transition-colors font-medium">
      <span>Open PDF</span>
      <i className="i-bi-file-pdf" />
    </button>
  );
}
