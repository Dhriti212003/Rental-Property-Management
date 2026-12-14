import { AlertTriangle, Building2, RefreshCw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";

import { Button } from "./ui/Button";

type AppErrorBoundaryProps = { children: ReactNode };
type AppErrorBoundaryState = { hasError: boolean };

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled application error", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="route-state">
          <div className="route-state__card">
            <div className="route-state__brand">
              <span className="brand-mark" aria-label="Rental Management">
                <span className="brand-mark__icon" aria-hidden="true">
                  <Building2 size={20} />
                </span>
                <span className="brand-mark__copy">
                  <span className="brand-mark__name">Rental Management</span>
                  <span className="brand-mark__tagline">
                    Property operations
                  </span>
                </span>
              </span>
            </div>
            <span className="route-state__icon">
              <AlertTriangle size={24} aria-hidden="true" />
            </span>
            <p className="route-state__code">Something went wrong</p>
            <h1 className="route-state__title">This view could not load</h1>
            <p className="route-state__description">
              An unexpected interface error occurred. Your session and data are
              safe. Reload the page to continue.
            </p>
            <div className="route-state__actions">
              <Button
                onClick={() => window.location.reload()}
                icon={<RefreshCw size={16} aria-hidden="true" />}
              >
                Reload page
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  window.location.href = "/workspaces";
                }}
              >
                Go to workspaces
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
