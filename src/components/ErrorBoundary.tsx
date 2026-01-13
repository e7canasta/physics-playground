/**
 * Error Boundary Component
 *
 * Catches React errors and prevents app crashes.
 * Shows user-friendly error screen with recovery options.
 *
 * Usage:
 * ```tsx
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 * ```
 */

import React, { Component, ReactNode, ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(_error: Error): Partial<State> {
    // _error is unused but required by React's type signature
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error to console
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Update state
    this.setState({
      error,
      errorInfo,
    });

    // Send to analytics if available
    if (typeof window !== 'undefined' && (window as any).analytics) {
      (window as any).analytics.track('error_boundary_caught', {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      });
    }

    // TODO: Send to error tracking service (Sentry, etc.)
    // if (import.meta.env.PROD) {
    //   Sentry.captureException(error, { extra: errorInfo });
    // }
  }

  reset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback(this.state.error!, this.reset);
      }

      // Default error UI
      return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-gray-800 border-4 border-red-500 p-8">
            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
              <div className="text-6xl">💥</div>
              <div>
                <h1 className="text-3xl font-black text-red-500">
                  Oops! Something went wrong
                </h1>
                <p className="text-gray-400 mt-1">
                  The game crashed, but we can recover!
                </p>
              </div>
            </div>

            {/* Error details (dev mode only) */}
            {import.meta.env.DEV && this.state.error && (
              <div className="mb-6">
                <h2 className="text-lg font-bold text-gray-300 mb-2">
                  Error Details:
                </h2>
                <div className="bg-gray-900 p-4 rounded border-2 border-gray-700">
                  <p className="text-red-400 font-mono text-sm mb-2">
                    {this.state.error.name}: {this.state.error.message}
                  </p>
                  {this.state.errorInfo && (
                    <details className="mt-2">
                      <summary className="text-gray-400 cursor-pointer hover:text-gray-300">
                        Component Stack
                      </summary>
                      <pre className="text-xs text-gray-500 mt-2 overflow-auto max-h-48">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <button
                onClick={this.reset}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 border-4 border-green-800 hover:border-green-900 transition-all"
              >
                🔄 Try Again
              </button>

              <button
                onClick={() => window.location.reload()}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 border-4 border-blue-800 hover:border-blue-900 transition-all"
              >
                🔁 Reload Page
              </button>

              <button
                onClick={() => {
                  localStorage.clear();
                  window.location.reload();
                }}
                className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-4 px-6 border-4 border-yellow-800 hover:border-yellow-900 transition-all"
              >
                ⚠️ Reset All Progress & Reload
              </button>
            </div>

            {/* Help text */}
            <div className="mt-6 p-4 bg-gray-900 border-2 border-gray-700">
              <p className="text-sm text-gray-400">
                <strong className="text-gray-300">What happened?</strong><br />
                A JavaScript error occurred that prevented the game from continuing.
              </p>
              {import.meta.env.DEV && (
                <p className="text-sm text-gray-400 mt-2">
                  <strong className="text-gray-300">For developers:</strong><br />
                  Check the browser console for full error details.
                </p>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Hook version of ErrorBoundary for function components.
 * Must be used with ErrorBoundary wrapper.
 */
export function useErrorHandler(): (error: Error) => void {
  const [, setError] = React.useState();

  return React.useCallback((error: Error) => {
    setError(() => {
      throw error;
    });
  }, []);
}

/**
 * Custom fallback for specific error scenarios.
 */
export function GameErrorFallback({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}): JSX.Element {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gray-800 border-4 border-red-500 p-8 text-center">
        <div className="text-6xl mb-4">🎮</div>
        <h1 className="text-2xl font-black text-red-500 mb-2">
          Game Error
        </h1>
        <p className="text-gray-400 mb-6">
          {error.message}
        </p>
        <button
          onClick={reset}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 border-4 border-green-800"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
