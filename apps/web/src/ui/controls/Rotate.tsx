import { useCallback } from "react";

type RotateButtonProps = { rotation: number; onRotationChange: (rotation: number) => void };

export function RotateButton({ rotation, onRotationChange }: RotateButtonProps) {
  const handleRotateClockwise = useCallback(() => {
    const newRotation = (rotation + 90) % 360;
    onRotationChange(newRotation);
  }, [rotation, onRotationChange]);

  const handleRotateCounterClockwise = useCallback(() => {
    const newRotation = (rotation - 90 + 360) % 360;
    onRotationChange(newRotation);
  }, [rotation, onRotationChange]);

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleRotateCounterClockwise}
        className="flex items-center px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 transition-colors"
        aria-label="Rotate counterclockwise"
        title="Rotate counterclockwise">
        <i className="i-bi-arrow-counterclockwise w-4 h-4" />
      </button>
      <span className="text-sm text-text-2 font-medium min-w-12 text-center">{rotation}°</span>
      <button
        onClick={handleRotateClockwise}
        className="flex items-center px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2 transition-colors"
        aria-label="Rotate clockwise"
        title="Rotate clockwise">
        <i className="i-bi-arrow-clockwise w-4 h-4" />
      </button>
    </div>
  );
}
