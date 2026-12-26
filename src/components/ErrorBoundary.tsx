import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas-app p-6">
          <div className="max-w-md rounded-2xl border border-canvas-border bg-white p-6 shadow-elevated">
            <h1 className="text-base font-semibold text-ink-900">
              QueryFlow Story encountered an unexpected issue
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary-brand mt-4 rounded-lg px-4 py-2 text-xs font-semibold text-white"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
