"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Maximize2, RefreshCw, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PdfCanvasPreviewProps {
  pdfBytes: Uint8Array | null;
  rendering?: boolean;
  onRefresh?: () => void;
  onDownload?: () => void;
  className?: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.15;

export function PdfCanvasPreview({
  pdfBytes,
  rendering = false,
  onRefresh,
  onDownload,
  className,
}: PdfCanvasPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [stageWidth, setStageWidth] = useState<number>(320);
  const [stageHeight, setStageHeight] = useState<number>(640);
  const [measured, setMeasured] = useState(false);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [fitMode, setFitMode] = useState<"width" | "screen">("width");
  const [pageRatio, setPageRatio] = useState(210 / 297);
  const [displaySize, setDisplaySize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const [rasterizing, setRasterizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Track preview viewport container size responsively
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        const pad = rect.width < 480 ? 16 : 40;
        setStageWidth(Math.max(220, Math.floor(rect.width - pad)));
        setMeasured(true);
      }
      if (typeof window !== "undefined") {
        setStageHeight(Math.max(380, window.innerHeight - 230));
      }
    };

    const rafId = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Compute CSS page display size cleanly while preserving exact A4 ratio
  const baseWidthForFit =
    fitMode === "screen"
      ? Math.min(stageWidth, Math.floor(stageHeight * pageRatio))
      : stageWidth;
  const targetWidthPx = Math.max(200, Math.round(baseWidthForFit * zoomMultiplier));
  const targetHeightPx = Math.round(targetWidthPx / pageRatio);

  // Rasterize actual PDF page from pdfBytes onto canvas using PDF.js (no toolbar/chrome)
  useEffect(() => {
    if (!measured || !pdfBytes || pdfBytes.byteLength === 0) return;

    let cancelled = false;
    let activeRenderTask: { cancel: () => void; promise: Promise<unknown> } | null =
      null;
    let loadingTask: { destroy: () => Promise<void> } | null = null;

    const renderPage = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      setRasterizing(true);
      setErrorMsg(null);

      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        // Pass an isolated byte copy so worker transfer never detaches caller buffer
        const docTask = pdfjsLib.getDocument({
          data: new Uint8Array(pdfBytes),
          standardFontDataUrl: "/pdf-standard-fonts/",
        });
        loadingTask = docTask;
        const pdfDoc = await docTask.promise;
        if (cancelled) {
          await docTask.destroy().catch(() => {});
          return;
        }

        const page = await pdfDoc.getPage(1);
        if (cancelled) {
          await docTask.destroy().catch(() => {});
          return;
        }

        const baseViewport = page.getViewport({ scale: 1 });
        const ratio = baseViewport.width / baseViewport.height;
        setPageRatio(ratio);

        const cssScale = Math.max(0.25, targetWidthPx / baseViewport.width);
        const viewport = page.getViewport({ scale: cssScale });
        const outputScale = Math.min(
          Math.max(window.devicePixelRatio || 1, 2),
          3,
        );

        canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
        canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
        setDisplaySize({
          width: Math.round(viewport.width),
          height: Math.round(viewport.height),
        });

        const task = page.render({
          canvas,
          viewport,
          transform:
            outputScale !== 1
              ? [outputScale, 0, 0, outputScale, 0, 0]
              : undefined,
          background: "rgb(255, 255, 255)",
        });
        activeRenderTask = task;

        await task.promise;
        page.cleanup();
        await pdfDoc.cleanup().catch(() => {});
        await docTask.destroy().catch(() => {});
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          (err as { name?: string }).name === "RenderingCancelledException"
        ) {
          return;
        }
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "Unable to render PDF preview.",
          );
        }
      } finally {
        if (!cancelled) {
          setRasterizing(false);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void renderPage();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // ignore cancellation errors
        }
      }
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
    };
  }, [measured, pdfBytes, targetWidthPx]);

  const handleZoomIn = () => {
    setZoomMultiplier((z) =>
      Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))),
    );
  };

  const handleZoomOut = () => {
    setZoomMultiplier((z) =>
      Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))),
    );
  };

  const handleFitScreen = () => {
    setFitMode("screen");
    setZoomMultiplier(1);
  };

  const handleResetZoom = () => {
    setFitMode("width");
    setZoomMultiplier(1);
  };

  const effectivePercent = Math.round(
    (targetWidthPx / Math.max(1, stageWidth)) * 100,
  );

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft",
        className,
      )}
    >
      {/* Minimal Studio Preview Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              A4 Portrait PDF Preview
            </h2>
            <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              210 × 297 mm
            </span>
            {rendering || rasterizing ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                Updating
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onRefresh ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onRefresh}
              disabled={rendering}
              className="h-8 text-xs"
            >
              <RefreshCw
                className={cn("mr-1.5 h-3.5 w-3.5", rendering && "animate-spin")}
              />
              Update Preview
            </Button>
          ) : null}

          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={handleZoomOut}
              disabled={zoomMultiplier <= MIN_ZOOM}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="h-7 w-7"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-[44px] px-1 text-center font-mono text-[11px] font-medium text-foreground">
              {effectivePercent}%
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={handleZoomIn}
              disabled={zoomMultiplier >= MAX_ZOOM}
              title="Zoom In"
              aria-label="Zoom In"
              className="h-7 w-7"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            variant={fitMode === "screen" && zoomMultiplier === 1 ? "secondary" : "ghost"}
            onClick={handleFitScreen}
            title="Fit full page inside screen"
            className="h-8 px-2.5 text-xs"
          >
            <Maximize2 className="mr-1.5 h-3.5 w-3.5" />
            Fit to Screen
          </Button>

          <Button
            type="button"
            size="sm"
            variant={fitMode === "width" && zoomMultiplier === 1 ? "secondary" : "ghost"}
            onClick={handleResetZoom}
            title="Reset zoom to fill preview width"
            className="h-8 px-2.5 text-xs"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Reset
          </Button>

          {onDownload ? (
            <Button
              type="button"
              size="sm"
              onClick={onDownload}
              disabled={!pdfBytes || rendering}
              title="Download preview PDF file"
              className="h-8 px-3 text-xs"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Download PDF
            </Button>
          ) : null}
        </div>
      </div>

      {/* Clean Page Stage — NO browser PDF toolbar, sidebar, or black frame */}
      <div
        ref={stageRef}
        className="w-full overflow-auto bg-slate-100/80 p-3 sm:p-5 dark:bg-slate-900/40"
        style={{
          maxHeight: "calc(100vh - 11rem)",
        }}
      >
        <div className="min-w-full w-fit">
          {errorMsg ? (
            <div className="mx-auto flex aspect-[210/297] w-full max-w-md flex-col items-center justify-center rounded-lg border border-destructive/30 bg-white p-6 text-center text-sm text-destructive shadow-sm">
              <p className="font-medium">Preview Error</p>
              <p className="mt-1 text-xs text-muted-foreground">{errorMsg}</p>
            </div>
          ) : !pdfBytes ? (
            <div
              className="mx-auto flex aspect-[210/297] max-w-full items-center justify-center rounded-sm border border-slate-200 bg-white text-sm text-muted-foreground shadow-[0_12px_36px_-12px_rgba(15,23,42,0.16)]"
              style={{ width: targetWidthPx }}
            >
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating A4 PDF page...
              </span>
            </div>
          ) : (
            <div
              className="mx-auto overflow-hidden rounded-sm border border-slate-200/90 bg-white shadow-[0_14px_38px_-12px_rgba(15,23,42,0.2)] transition-[width] duration-150"
              style={{
                width: displaySize?.width ?? targetWidthPx,
                height: displaySize?.height ?? targetHeightPx,
              }}
            >
              <canvas
                ref={canvasRef}
                aria-label="Live A4 Portrait Internship Letter PDF Preview"
                className="block h-full w-full"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
