import type { OpenFileResult } from "marginalia-adapter";
import { useState } from "react";

type DropTargetProps = {
  onFileDropped: (file: OpenFileResult) => void;
  onError: (error: Error) => void;
  children: React.ReactNode;
};

export function DropTarget({ onFileDropped, onError, children }: DropTargetProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    try {
      const files = Array.from(e.dataTransfer.files);
      const pdfFile = files.find((f) => f.type === "application/pdf");

      if (!pdfFile) {
        onError(new Error("Please drop a PDF file"));
        return;
      }

      onFileDropped({ file: pdfFile });
    } catch (error) {
      onError(error instanceof Error ? error : new Error("Failed to process dropped file"));
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative transition-all
        ${isDragging ? "ring-4 ring-primary ring-opacity-50" : ""}
      `}>
      {isDragging && (
        <div className="absolute inset-0 bg-primary bg-opacity-10 pointer-events-none z-50 flex items-center justify-center">
          <div className="text-2xl font-bold text-primary">Drop PDF here</div>
        </div>
      )}
      {children}
    </div>
  );
}
