import { initializeWorker, loadDocument, type OpenFileResult, type PdfDocumentHandle } from "pdfstorm-adapter";
import { useEffect, useState } from "react";
import { DropTarget } from "./features/library/DropTarget";
import { OpenPdfButton } from "./features/library/OpenPdfButton";
import { PdfViewer } from "./ui/pdf/PdfViewer";

export default function App() {
  const [doc, setDoc] = useState<PdfDocumentHandle | null>(null);
  const [currentFile, setCurrentFile] = useState<OpenFileResult | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    initializeWorker();
  }, []);

  const handleFileSelected = async (fileResult: OpenFileResult) => {
    setLoading(true);
    setError(null);
    setCurrentFile(fileResult);

    try {
      const handle = await loadDocument({ type: "file", file: fileResult.file });
      setDoc(handle);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      setCurrentFile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleError = (err: Error) => {
    setError(err);
  };

  const handleNewDocument = () => {
    setDoc(null);
    setCurrentFile(null);
    setError(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-bg text-text-1">
        <div className="text-center">
          <div className="text-lg">Loading PDF...</div>
        </div>
      </div>
    );
  }

  if (doc) {
    return (
      <div className="h-screen flex flex-col">
        <div className="flex items-center justify-between px-4 py-2 bg-surface-2 border-b border-border">
          <button
            onClick={handleNewDocument}
            className="px-4 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-bg">
            ← Back to Library
          </button>
        </div>
        <div className="flex-1">
          <PdfViewer
            doc={doc.proxy}
            documentTitle={doc.metadata?.title || currentFile?.file.name || "Untitled Document"} />
        </div>
      </div>
    );
  }

  return (
    <DropTarget onFileDropped={handleFileSelected} onError={handleError}>
      <div className="flex flex-col items-center justify-center h-screen bg-bg text-text-1">
        <div className="text-center max-w-2xl px-8">
          <h1 className="text-4xl font-bold mb-4">PDFStorm</h1>
          <p className="text-text-2 mb-8">Open a PDF document to get started</p>

          <div className="space-y-4">
            <OpenPdfButton onFileSelected={handleFileSelected} onError={handleError} />

            <p className="text-sm text-muted">or drag and drop a PDF file anywhere on this page</p>
          </div>

          {error && (
            <div className="mt-8 p-4 bg-danger bg-opacity-10 border border-danger rounded">
              <p className="text-danger font-medium">{error.message}</p>
            </div>
          )}
        </div>
      </div>
    </DropTarget>
  );
}
