import { Component, type ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback?: ReactNode | ((error: Error, errorInfo: React.ErrorInfo) => ReactNode);
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  name?: string;
};

type ErrorBoundaryState = { hasError: boolean; error: Error | null; errorInfo: React.ErrorInfo | null };

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    const { onError, name } = this.props;

    if (name) {
      console.error(`Error caught in ${name}:`, error, errorInfo);
    } else {
      console.error("Error caught in ErrorBoundary:", error, errorInfo);
    }

    this.setState({ errorInfo });

    if (onError) {
      onError(error, errorInfo);
    }
  }

  render(): ReactNode {
    const { hasError, error, errorInfo } = this.state;
    const { children, fallback, name } = this.props;

    if (hasError && error) {
      if (typeof fallback === "function" && errorInfo) {
        return fallback(error, errorInfo);
      }

      if (fallback) {
        return fallback as ReactNode;
      }

      return (
        <div className="p-6 m-4 border border-red-600 rounded-lg bg-red-50 text-red-800">
          <h2 className="mb-3 text-lg font-semibold">{name ? `Error in ${name}` : "Something went wrong"}</h2>
          <details className="cursor-pointer">
            <summary className="mb-2 font-medium">{error.message || "An error occurred"}</summary>
            <pre className="mt-2 p-3 bg-red-100 rounded overflow-auto text-xs">
              {error.stack}
              {errorInfo?.componentStack && `\n\nComponent Stack:${errorInfo.componentStack}`}
            </pre>
          </details>
        </div>
      );
    }

    return children;
  }
}
