import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('IMPRESSION Application Error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = 'Something interrupted your shopping session. Please refresh or return home.';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'Daily database capacity reached. Please try again later.';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'Please sign in with an authorized account to access this section.';
      }

      return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6DFD5] p-8 text-center">
            <p className="font-display text-2xl tracking-[0.18em] uppercase mb-3">IMPRESSION</p>
            <h1 className="font-display text-3xl mb-3">We Encountered an Issue</h1>
            <p className="text-sm text-[#6B6258] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.href = '/';
              }}
              className="px-6 py-3 bg-[#1C1917] text-white text-xs tracking-widest uppercase hover:bg-[#332E2A] transition-boutique cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
