import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Changing this value (e.g. the open tab) clears the error and tries again */
  resetKey?: unknown;
  /** Smaller message for a single section instead of the whole app */
  section?: boolean;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * If something on screen fails, show a calm message instead of a blank page.
 * Saved data is untouched; the user can try again or move to another section.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Stays in this browser's console only; nothing is reported anywhere
    console.error('[Prana] Something went wrong:', error, info.componentStack);
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const { section } = this.props;
    return (
      <div
        role="alert"
        className={`${section ? 'my-8' : 'min-h-screen flex items-center justify-center p-6'}`}
      >
        <div className="max-w-md mx-auto text-center p-8 rounded-3xl bg-white/80 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 shadow-sm space-y-3">
          <div className="text-3xl" aria-hidden="true">🪷</div>
          <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
            {section ? 'This section could not be shown' : 'Something went wrong'}
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Your saved entries are safe. {section ? 'Try again, or open another section.' : 'Reloading usually fixes it.'}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            {section && (
              <button
                onClick={() => this.setState({ error: null })}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 cursor-pointer"
              >
                Try again
              </button>
            )}
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-xs font-semibold rounded-xl btn-sunrise text-white cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      </div>
    );
  }
}
