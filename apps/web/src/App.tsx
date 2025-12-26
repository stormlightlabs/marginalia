import {
  FileHandleStore,
  initializeWorker,
  loadDocument,
  type OpenFileResult,
  type PdfDocumentHandle,
} from "marginalia-adapter";
import { type DocId, docId, type RecentEntry } from "marginalia-core";
import { useCallback, useEffect, useState } from "react";
import { DropTarget } from "./features/library/DropTarget";
import { OpenPdfButton } from "./features/library/OpenPdfButton";
import { RecentList } from "./features/library/RecentList";
import { useLibrary } from "./features/library/useLibrary";
import { AppStoreProvider } from "./store/AppStoreContext";
import { PdfViewer } from "./ui/pdf/PdfViewer";

export default function App() {
  const [doc, setDoc] = useState<PdfDocumentHandle | null>(null);
  const [currentFile, setCurrentFile] = useState<OpenFileResult | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(false);
  const library = useLibrary();

  useEffect(() => {
    initializeWorker();
  }, []);

  const handleFileSelected = useCallback(async (fileResult: OpenFileResult) => {
    setLoading(true);
    setError(null);
    setCurrentFile(fileResult);

    try {
      const handle = await loadDocument({ type: "file", file: fileResult.file });
      setDoc(handle);

      const backupRef = await library.copyToLibrary(fileResult.file);

      const source = fileResult.handleId
        ? { type: "web-handle" as const, handleId: fileResult.handleId }
        : {
          type: "bytes" as const,
          bytes: new Uint8Array(await fileResult.file.arrayBuffer()),
          name: fileResult.file.name,
        };

      await library.addRecent(source, {
        title: handle.metadata?.title || fileResult.file.name,
        authors: handle.metadata?.author ? [handle.metadata.author] : [],
        lastOpenedAt: new Date().toISOString(),
        pageCount: handle.numPages,
        fileSize: fileResult.file.size,
        backupStorageRef: backupRef || undefined,
      }, docId(handle.fingerprint));
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
      setCurrentFile(null);
    } finally {
      setLoading(false);
    }
  }, [library]);

  const handleRecentSelected = useCallback(async (entry: RecentEntry) => {
    setLoading(true);
    setError(null);

    try {
      if (entry.source.type === "web-handle") {
        let file: File | null = null;

        try {
          const handleStore = new FileHandleStore();
          await handleStore.initialize();
          const fileHandle = await handleStore.getHandle(entry.source.handleId);

          if (fileHandle) {
            file = await fileHandle.getFile();
          }
        } catch (handleError) {
          console.warn("Failed to access file handle, will try OPFS backup:", handleError);
        }

        if (!file && entry.metadata.backupStorageRef) {
          const bytes = await library.readFromStorage(entry.metadata.backupStorageRef);
          if (bytes) {
            const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
            file = new File([buffer], entry.metadata.title || "document.pdf");
          }
        }

        if (!file) {
          throw new Error("File not found. The file handle is unavailable and no backup exists.");
        }

        const handle = await loadDocument({ type: "file", file });
        setDoc(handle);
        setCurrentFile({ file, handleId: entry.source.handleId });

        await library.addRecent(
          entry.source,
          { ...entry.metadata, lastOpenedAt: new Date().toISOString() },
          docId(handle.fingerprint),
        );
      } else if (entry.source.type === "bytes") {
        const handle = await loadDocument({ type: "bytes", bytes: entry.source.bytes });
        setDoc(handle);
        setCurrentFile({
          file: new File([entry.source.bytes.buffer as ArrayBuffer], entry.source.name || "document.pdf"),
        });

        await library.addRecent(
          entry.source,
          { ...entry.metadata, lastOpenedAt: new Date().toISOString() },
          docId(handle.fingerprint),
        );
      } else {
        setError(new Error("Unsupported document source type"));
      }
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
  }, [library]);

  const handleError = useCallback((err: Error) => {
    setError(err);
  }, []);

  const handleNewDocument = useCallback(() => {
    setDoc(null);
    setCurrentFile(null);
    setError(null);
  }, []);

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
      <AppStoreProvider currentDocId={docId(doc.fingerprint)}>
        <div className="min-h-screen flex flex-col overscroll-contain">
          <PdfViewer
            doc={doc.proxy}
            docId={doc.fingerprint}
            documentTitle={doc.metadata?.title || currentFile?.file.name || "Untitled Document"}
            onBackToLibrary={handleNewDocument} />
        </div>
      </AppStoreProvider>
    );
  }

  return (
    <DropTarget onFileDropped={handleFileSelected} onError={handleError}>
      <div className="flex flex-col items-center justify-center min-h-screen bg-bg text-text-1 py-8 overscroll-none">
        <div className="w-full max-w-4xl px-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">Marginalia</h1>
            <p className="text-text-2 mb-8">Open a PDF document to get started</p>
            <div className="space-y-4 flex flex-col items-center">
              <OpenPdfButton onFileSelected={handleFileSelected} onError={handleError} />
              <p className="text-sm text-muted">or drag and drop a PDF file anywhere on this page</p>
            </div>

            {error && (
              <div className="mt-8 p-4 bg-danger bg-opacity-10 border border-danger rounded">
                <p className="text-danger font-medium">{error.message}</p>
              </div>
            )}
          </div>

          {library.recentEntries.length > 0 && (
            <div className="mt-12">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold">Recent Documents</h2>
                {library.recentEntries.length > 0 && (
                  <button
                    onClick={() => library.clearRecent()}
                    className="text-sm text-text-2 hover:text-danger transition-colors">
                    Clear All
                  </button>
                )}
              </div>
              <RecentList
                entries={library.recentEntries}
                onSelect={handleRecentSelected}
                onRemove={(docId) => library.removeRecent(docId as DocId)} />
            </div>
          )}
        </div>
      </div>
    </DropTarget>
  );
}
