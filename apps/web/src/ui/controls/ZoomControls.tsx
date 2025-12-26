import { useCallback } from "react";

export type ZoomCommand = number | "fit-width" | "fit-page";

type ZoomControlsProps = {
  scale: number;
  onScaleChange: (scale: ZoomCommand) => void;
  minScale?: number;
  maxScale?: number;
};

// TODO: use SCALE_PRESETS from marginalia-adapter/move to shared constants
const ZOOM_LEVELS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 3.0, 4.0];
const ZOOM_STEP = 0.1;

export function ZoomControls({ scale, onScaleChange, minScale = 0.1, maxScale = 5.0 }: ZoomControlsProps) {
  const handleSelectChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === "fit-width" || value === "fit-page") {
      onScaleChange(value);
      return;
    }

    const numericValue = parseFloat(value);
    if (!isNaN(numericValue)) {
      onScaleChange(numericValue);
    }
  }, [onScaleChange]);

  const handleZoomIn = useCallback(() => {
    const newScale = Math.min(scale + ZOOM_STEP, maxScale);
    onScaleChange(Number(newScale.toFixed(2)));
  }, [scale, maxScale, onScaleChange]);

  const handleZoomOut = useCallback(() => {
    const newScale = Math.max(scale - ZOOM_STEP, minScale);
    onScaleChange(Number(newScale.toFixed(2)));
  }, [scale, minScale, onScaleChange]);

  const isPresetScale = ZOOM_LEVELS.includes(scale);
  const displayOptions = isPresetScale ? ZOOM_LEVELS : [...ZOOM_LEVELS, scale].sort((a, b) => a - b);

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={handleZoomOut}
        disabled={scale <= minScale}
        className="h-9 w-9 flex items-center justify-center bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label="Zoom out"
        title="Zoom out">
        <i className="i-bi-dash-circle w-4 h-4" />
      </button>
      <div className="flex items-center">
        <select
          value={scale}
          onChange={handleSelectChange}
          className="h-9 min-w-24 px-2 bg-surface-1 text-text-1 border border-border rounded text-sm font-medium focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors appearance-none"
          aria-label="Zoom level">
          {displayOptions.map((level) => <option key={level} value={level}>{Math.round(level * 100)}%</option>)}
          <option value="fit-width">Fit Width</option>
          <option value="fit-page">Fit Page</option>
        </select>
      </div>
      <button
        onClick={handleZoomIn}
        disabled={scale >= maxScale}
        className="h-9 w-9 flex items-center justify-center bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label="Zoom in"
        title="Zoom in">
        <i className="i-bi-plus-circle w-4 h-4" />
      </button>
    </div>
  );
}
