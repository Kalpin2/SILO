import { RotateCcw } from 'lucide-react';
import type { ErrorInfo, ReactNode } from 'react';
import { Component } from 'react';

export interface TabErrorBoundaryProps {
  tabLabel: string;
  resetKey: string;
  children: ReactNode;
}

interface TabErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class TabErrorBoundary extends Component<
  TabErrorBoundaryProps,
  TabErrorBoundaryState
> {
  override state: TabErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: unknown): TabErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Terjadi kendala saat memuat tampilan ini.',
    };
  }

  override componentDidUpdate(prevProps: TabErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    return;
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-md border border-[var(--border-strong)] bg-white p-6 text-center">
          <span className="font-mono-spec text-[var(--accent-wishlist)]">
            {this.props.tabLabel} · RECOVERY
          </span>
          <h2 className="font-display mt-2 text-2xl text-[var(--text-primary)]">
            Tampilan Tab Terhenti
          </h2>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
            }}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-4 text-xs font-medium text-white"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            <span>Muat Ulang Tab</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
