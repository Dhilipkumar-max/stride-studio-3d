"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface ViewerErrorBoundaryProps {
  children: ReactNode;
  /** Called after the error has been logged, so the parent can fall back to 2D. */
  onError?: (error: Error) => void;
}

interface ViewerErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches WebGL / renderer crashes inside the 3D viewer. Errors are logged to the console
 * only — the product page quietly swaps back to the 2D studio shots.
 */
export class ViewerErrorBoundary extends Component<ViewerErrorBoundaryProps, ViewerErrorBoundaryState> {
  state: ViewerErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ViewerErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Stride Studio] 3D viewer failed — falling back to the 2D studio view.", error, info.componentStack);
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
