import { useState } from "react";

export interface ZoomControlsProps {
  scale: number;
  onScaleChange: (scale: number) => void;
  minScale?: number;
  maxScale?: number;
}

const ZOOM_LEVELS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 3.0, 4.0];
const ZOOM_STEP = 0.1;

export function ZoomControls({ scale, onScaleChange, minScale = 0.1, maxScale = 5.0 }: ZoomControlsProps) {
  const [customValue, setCustomValue] = useState("");

  const handleZoomIn = () => {
    const newScale = Math.min(scale + ZOOM_STEP, maxScale);
    onScaleChange(Number(newScale.toFixed(2)));
  };

  const handleZoomOut = () => {
    const newScale = Math.max(scale - ZOOM_STEP, minScale);
    onScaleChange(Number(newScale.toFixed(2)));
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseFloat(customValue);
    if (!isNaN(value) && value >= minScale && value <= maxScale) {
      onScaleChange(value);
      setCustomValue("");
    }
  };

  const percentage = Math.round(scale * 100);

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleZoomOut}
        disabled={scale <= minScale}
        className="px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Zoom out">
        <i className="i-bi-zoom-out w-3 h-3" />
      </button>

      <div className="flex items-center gap-1">
        <span className="text-sm text-text-1 font-medium min-w-12 text-center">{percentage}%</span>

        <select
          value={scale}
          onChange={(e) => onScaleChange(parseFloat(e.target.value))}
          className="px-2 py-1 bg-surface-1 text-text-1 border border-border rounded text-sm">
          {ZOOM_LEVELS.map((level) => <option key={level} value={level}>{Math.round(level * 100)}%</option>)}
          <option value="fit-width">Fit Width</option>
          <option value="fit-page">Fit Page</option>
        </select>
      </div>

      <button
        onClick={handleZoomIn}
        disabled={scale >= maxScale}
        className="px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label="Zoom in">
        <i className="i-bi-zoom-in w-3 h-3" />
      </button>

      <form onSubmit={handleCustomSubmit} className="flex items-center gap-1">
        <input
          type="number"
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
          placeholder="Custom %"
          min={minScale * 100}
          max={maxScale * 100}
          step={10}
          className="w-20 px-2 py-1 bg-surface-1 text-text-1 border border-border rounded text-sm" />
      </form>
    </div>
  );
}
