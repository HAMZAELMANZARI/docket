import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  firestoreInfo: FirestoreErrorInfo | null;
}

function parseFirestoreError(rawMessage: string): FirestoreErrorInfo | null {
  try {
    const parsed = JSON.parse(rawMessage) as Partial<FirestoreErrorInfo>;
    if (
      parsed &&
      typeof parsed.error === 'string' &&
      typeof parsed.operationType === 'string'
    ) {
      return parsed as FirestoreErrorInfo;
    }
    return null;
  } catch {
    return null;
  }
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    firestoreInfo: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const firestoreInfo = parseFirestoreError(error.message);
    return {
      hasError: true,
      errorMessage: firestoreInfo ? firestoreInfo.error : error.message,
      firestoreInfo,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      errorMessage: '',
      firestoreInfo: null,
    });
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { firestoreInfo, errorMessage } = this.state;

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div
          role="alert"
          className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-base font-semibold text-slate-900">
                {firestoreInfo ? 'Database Access Error' : 'Unexpected Application Error'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {errorMessage || 'An unexpected error interrupted this workspace session.'}
              </p>
            </div>
          </div>

          {firestoreInfo && (
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 space-y-1 font-mono">
              <p>Operation: {firestoreInfo.operationType}</p>
              <p>Path: {firestoreInfo.path ?? 'unknown'}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dismiss &amp; Retry</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
