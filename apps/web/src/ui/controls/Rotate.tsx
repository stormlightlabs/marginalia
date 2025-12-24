type RotateButtonProps = { rotation: number; onRotationChange: (rotation: number) => void };

export function RotateButton({ rotation, onRotationChange }: RotateButtonProps) {
  const handleRotateClockwise = () => {
    const newRotation = (rotation + 90) % 360;
    onRotationChange(newRotation);
  };

  const handleRotateCounterClockwise = () => {
    const newRotation = (rotation - 90 + 360) % 360;
    onRotationChange(newRotation);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleRotateCounterClockwise}
        className="px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2"
        aria-label="Rotate counterclockwise"
        title="Rotate counterclockwise">
        <i className="i-bi-arrow-counterclockwise w-3 h-3" />
      </button>
      <span className="text-sm text-text-2 min-w-12 text-center">{rotation}°</span>
      <button
        onClick={handleRotateClockwise}
        className="px-3 py-1.5 bg-surface-1 text-text-1 border border-border rounded hover:bg-surface-2"
        aria-label="Rotate clockwise"
        title="Rotate clockwise">
        <i className="i-bi-arrow-clockwise w-3 h-3" />
      </button>
    </div>
  );
}
