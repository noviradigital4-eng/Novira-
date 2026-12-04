import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'An unexpected application error occurred.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string };
        if (parsed && typeof parsed.error === 'string') {
          readable = parsed.error;
        } else {
          readable = error.message;
        }
      } catch {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('NOVIRA ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060607] text-[#F5F2EB] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0B0C10] border border-[#342B18] p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-white">
              Something needs a refresh
            </h1>
            <p className="text-xs text-[#A8A29E] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] to-[#C8962E] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload NOVIRA</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
