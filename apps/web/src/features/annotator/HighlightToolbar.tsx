import type { Color } from "marginalia-core";
import { useState } from "react";

interface HighlightToolbarProps {
  selectedText: string;
  onCreateHighlight: (color: Color, createNote: boolean) => void;
  onColorChange?: (color: Color) => void;
  onCancel: () => void;
  position: { x: number; y: number };
}

const HIGHLIGHT_COLORS: { name: string; color: Color }[] = [
  { name: "Yellow", color: "#ffff00" },
  { name: "Green", color: "#00ff00" },
  { name: "Blue", color: "#00ffff" },
  { name: "Pink", color: "#ff00ff" },
  { name: "Orange", color: "#ff9900" },
];

/**
 * HighlightToolbar - Popup toolbar for creating highlights from text selection
 */
export function HighlightToolbar(
  { selectedText, onCreateHighlight, onColorChange, onCancel, position }: HighlightToolbarProps,
) {
  const [selectedColor, setSelectedColor] = useState<Color>(HIGHLIGHT_COLORS[0].color);

  const handleColorClick = (color: Color) => {
    setSelectedColor(color);
    onColorChange?.(color);
  };

  return (
    <div
      className="fixed bg-surface-2 border border-border rounded-lg shadow-lg p-3 z-50"
      style={{ left: position.x, top: position.y, transform: "translate(-50%, -100%) translateY(-8px)" }}>
      <div className="text-xs text-text-2 mb-2 max-w-xs truncate">{selectedText}</div>

      <div className="flex gap-2 mb-3">
        {HIGHLIGHT_COLORS.map((item) => (
          <button
            key={item.name}
            onClick={() => handleColorClick(item.color)}
            className={`w-6 h-6 rounded border-2 transition-all ${
              selectedColor === item.color ? "border-primary scale-110" : "border-transparent"
            }`}
            style={{ backgroundColor: item.color }}
            title={item.name} />
        ))}
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onCreateHighlight(selectedColor, false)}
          className="flex items-center flex-1 px-3 py-1.5 bg-primary text-white rounded hover:bg-primary-hover transition-colors text-sm">
          <span>Highlight</span>
          <i className="i-bi-highlighter w-3 h-3" />
        </button>
        <button
          onClick={() => onCreateHighlight(selectedColor, true)}
          className="flex items-center flex-1 px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-bg transition-colors text-sm">
          <i className="i-bi-plus w-3 h-3" />
          <span>Note</span>
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-1.5 bg-surface-1 text-text-2 border border-border rounded hover:bg-bg transition-colors text-sm">
          <span className="sr-only">Cancel</span>
          <i className="i-bi-x w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
