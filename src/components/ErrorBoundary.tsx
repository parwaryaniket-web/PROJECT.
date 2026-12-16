import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading this keepsake.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Keepsake ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF9] border border-[#E8D5C4] p-6 sm:p-8 text-center shadow-sm space-y-4">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
              Unable to open this keepsake right now
            </h2>
            <p className="text-sm text-[#57534E]">
              Please refresh the page to reconnect and load the latest saved story.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#9F1239] hover:bg-[#881337] text-white text-sm font-medium cursor-pointer"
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
