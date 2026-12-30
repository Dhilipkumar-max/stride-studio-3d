"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { ViewerErrorBoundary } from "./ViewerErrorBoundary";
import type { Viewer3DProps } from "./Viewer3D";

const Viewer3D = dynamic(() => import("./Viewer3D").then((module) => module.Viewer3D), {
  ssr: false,
  loading: () => <ViewerSkeleton />,
});

/** Friendly placeholder shown while the 3D chunk downloads and the WebGL context warms up. */
export function ViewerSkeleton() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/80 shadow-soft">
        <LoaderCircle size={22} className="animate-spin text-ink" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-semibold text-ink">Warming up the 3D studio…</p>
        <p className="mt-0.5 text-xs text-muted">Loading the interactive model</p>
      </div>
    </div>
  );
}

function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return false;
    // Release the probe context so the real canvas gets a clean GPU slot.
    const lose = (context as WebGLRenderingContext).getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export interface Viewer3DLoaderProps extends Viewer3DProps {
  /** Called once when WebGL is unavailable, the GLB fails to load, or the canvas crashes. */
  onError: (reason: string) => void;
}

/**
 * Gateway to the R3F viewer:
 *  1. probes for WebGL support before mounting anything heavy,
 *  2. lazy-loads the Canvas on the client only,
 *  3. guards it with an ErrorBoundary that catches GLB/render failures and reports them upward
 *     so the product page can fall back to the 2D photo gallery.
 */
export function Viewer3DLoader({ onError, onReady, ...viewerProps }: Viewer3DLoaderProps) {
  const [ready, setReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const failedRef = useRef(false);

  const fail = useCallback(
    (reason: string) => {
      if (failedRef.current) return;
      failedRef.current = true;
      onError(reason);
    },
    [onError],
  );

  const handleReady = useCallback(() => {
    setSceneReady(true);
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    let cancelled = false;
    // Probe on the next tick so the lightweight skeleton paints first and the check stays off
    // the critical path. The callback also keeps the state update out of the effect body.
    const probe = window.setTimeout(() => {
      if (cancelled) return;
      if (supportsWebGL()) setReady(true);
      else fail("WebGL is not available in this browser.");
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(probe);
    };
  }, [fail]);

  if (!ready) {
    return (
      <div className="absolute inset-0">
        <ViewerSkeleton />
      </div>
    );
  }

  return (
    <>
      <ViewerErrorBoundary onError={(error) => fail(error.message || "The 3D viewer hit an unexpected error.")}>
        <Viewer3D {...viewerProps} onReady={handleReady} />
      </ViewerErrorBoundary>
      {!sceneReady && (
        <div className="pointer-events-none absolute inset-0">
          <ViewerSkeleton />
        </div>
      )}
    </>
  );
}
