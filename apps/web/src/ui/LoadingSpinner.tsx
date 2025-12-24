type LoadingSpinnerProps = { size?: "sm" | "md" | "lg" | "xl"; label?: string; variant?: "spinner" | "dots" };

const sizeClasses = { sm: "w-4 h-4", md: "w-6 h-6", lg: "w-8 h-8", xl: "w-10 h-10" };
const dotSizeClasses = { sm: "w-1 h-1", md: "w-1.5 h-1.5", lg: "w-2 h-2", xl: "w-2.5 h-2.5" };

export function LoadingSpinner({ size = "lg", label, variant = "spinner" }: LoadingSpinnerProps) {
  if (variant === "dots") {
    return (
      <div className="flex flex-col items-center justify-center gap-2">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`${dotSizeClasses[size]} bg-current rounded-full animate-pulse`}
              style={{ animationDelay: `${i * 160}ms` }} />
          ))}
        </div>
        {label && <div className="text-sm text-current">{label}</div>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <i className={`i-bi-arrow-repeat ${sizeClasses[size]} animate-spin`} />
      {label && <div className="text-sm text-current">{label}</div>}
    </div>
  );
}
