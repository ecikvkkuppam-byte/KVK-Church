import React from 'react';
import { AlertTriangle } from 'lucide-react';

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
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'Something went wrong while loading this section. Please reload the page.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.operationType && parsed?.error) {
          friendlyMsg = `Database request (${parsed.operationType}) could not be completed. Please sign in again or verify permissions.`;
        }
      } catch {
        // Not a JSON FirestoreErrorInfo string
      }

      return (
        <div className="min-h-[320px] flex items-center justify-center p-6 bg-[#FAF9F6]">
          <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-2xl p-6 text-center space-y-4">
            <AlertTriangle className="w-8 h-8 text-[#C8A45D] mx-auto" />
            <h2 className="font-display text-lg font-semibold text-[#17365D]">
              Unable to Display Section
            </h2>
            <p className="text-sm text-[#6B7280] leading-relaxed">{friendlyMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
