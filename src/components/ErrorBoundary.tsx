import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected runtime error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Office Survivor ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-950 p-4 text-white">
          <div className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-slate-900 p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-lg font-extrabold">
              Sự cố hiển thị / Render Error
            </h1>
            <p className="mt-2 text-xs text-slate-300">
              Trò chơi gặp lỗi WebGL hoặc bộ nhớ tạm. Bấm tải lại để tiếp tục ngay.
            </p>
            <p className="mt-2 rounded-xl bg-slate-950 p-2 font-mono text-[11px] text-rose-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-indigo-500 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-400"
            >
              <RotateCw className="h-4 w-4" />
              Tải lại game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
