import { Component, isValidElement, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldAlert } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  sectionTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[RoadDefect OS] Uncaught component rendering error caught by ErrorBoundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/overview';
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (typeof this.props.fallback === 'function' && this.state.error) {
        return this.props.fallback(this.state.error, this.handleReset);
      }
      if (isValidElement(this.props.fallback)) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[400px] w-full flex items-center justify-center p-6 bg-[#07070b]">
          <div className="max-w-xl w-full glass-panel p-8 rounded-2xl border border-rose-500/30 shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(244,63,94,0.15)] text-slate-100">
            <div className="flex items-center gap-3.5 mb-4 pb-4 border-b border-purple-500/20">
              <div className="w-12 h-12 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0 shadow-[0_0_20px_rgba(244,63,94,0.25)]">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 font-mono">
                  Fault Isolation Active
                </span>
                <h3 className="text-lg font-bold text-white">
                  {this.props.sectionTitle || 'Interface Render Fault Caught'}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              A runtime rendering fault occurred in this section. The safety isolation boundary prevented the entire application from terminating into a blank display.
            </p>

            {this.state.error && (
              <div className="mb-6 p-3.5 bg-[#0e0c18] border border-purple-500/20 rounded-xl overflow-x-auto">
                <p className="font-mono text-[11px] text-rose-300 font-semibold mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  {this.state.error.name}: {this.state.error.message}
                </p>
                {this.state.error.stack && (
                  <pre className="text-[10px] text-slate-500 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {this.state.error.stack.split('\n').slice(0, 4).join('\n')}
                  </pre>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="sm"
                onClick={this.handleReload}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Reload Page
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={this.handleGoHome}
                icon={<Home className="w-3.5 h-3.5" />}
              >
                Return to Overview
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={this.handleReset}
              >
                Dismiss & Retry Render
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
