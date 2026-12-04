"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { generateInternshipLetterPdfBytes } from "@/lib/internship-letter-pdf";
import { resolveClientTemplateLetterheadBytes } from "@/lib/internship-letter-client";
import { renderInternshipTemplateVariables } from "@/lib/internship-letter-defaults";
import type { InternshipLetterTemplate } from "@/types/internship-certificate";

interface TemplateThumbnailPreviewProps {
  template: InternshipLetterTemplate;
  officialLetterheadBytes: Uint8Array | null;
  variables: Record<string, string>;
}

export function TemplateThumbnailPreview({
  template,
  officialLetterheadBytes,
  variables,
}: TemplateThumbnailPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    let activeRenderTask: { cancel: () => void; promise: Promise<unknown> } | null =
      null;
    let loadingTask: { destroy: () => Promise<void> } | null = null;

    const renderThumbnail = async () => {
      try {
        const lhBytes = await resolveClientTemplateLetterheadBytes(
          template,
          officialLetterheadBytes,
        );
        if (cancelled) return;

        const renderedTitle = renderInternshipTemplateVariables(
          template.titleText,
          variables,
        );
        const renderedBody = renderInternshipTemplateVariables(
          template.bodyTemplate,
          variables,
        );

        const { pdfBytes } = await generateInternshipLetterPdfBytes({
          template,
          renderedTitle,
          renderedBody,
          variables,
          verificationUrl: `https://admin.vivexatech.in/verify/${variables.certificate_id || "VTX-INT-2026-001"}`,
          letterheadPdfBytes: lhBytes,
        });
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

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

        const baseVp = page.getViewport({ scale: 1 });
        // Render at high-DPI miniature resolution (320px wide) for crisp card thumbnail
        const targetPixelWidth = 320;
        const scale = targetPixelWidth / baseVp.width;
        const vp = page.getViewport({ scale });

        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));

        const renderTask = page.render({
          canvas,
          viewport: vp,
          background: "rgb(255, 255, 255)",
        });
        activeRenderTask = renderTask;
        await renderTask.promise;

        page.cleanup();
        await pdfDoc.cleanup().catch(() => {});
        await docTask.destroy().catch(() => {});

        if (!cancelled) {
          setStatus("ready");
        }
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
          setStatus("error");
        }
      }
    };

    void renderThumbnail();

    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // ignore
        }
      }
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
    };
  }, [template, officialLetterheadBytes, variables]);

  return (
    <div className="relative aspect-[210/297] w-full overflow-hidden rounded-lg border border-border bg-white shadow-xs">
      <canvas
        ref={canvasRef}
        className={`h-full w-full object-contain transition-opacity ${
          status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      />
      {status === "loading" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-50 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-[10px]">Rendering...</span>
        </div>
      ) : null}
      {status === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-50 p-2 text-center text-muted-foreground">
          <FileText className="h-5 w-5" />
          <span className="text-[10px]">Preview unavailable</span>
        </div>
      ) : null}
    </div>
  );
}
