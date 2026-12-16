"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  RefreshCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export interface ViewableFile {
  url: string;
  downloadUrl: string;
  filename: string;
  mimeType: string;
  size?: number;
}

interface FileViewerModalProps {
  file: ViewableFile | null;
  onClose: () => void;
  onConvert?: (file: ViewableFile) => void;
  onNotify?: (message: string, tone?: "success" | "error" | "info") => void;
}

function isPdf(file: ViewableFile): boolean {
  return (
    file.mimeType.toLowerCase() === "application/pdf" ||
    file.filename.toLowerCase().endsWith(".pdf")
  );
}

function isImage(file: ViewableFile): boolean {
  return (
    file.mimeType.toLowerCase().startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|bmp|ico|svg|avif)$/i.test(file.filename)
  );
}

function isVideo(file: ViewableFile): boolean {
  return (
    file.mimeType.toLowerCase().startsWith("video/") ||
    /\.(mp4|webm|mov|ogg)$/i.test(file.filename)
  );
}

function isAudio(file: ViewableFile): boolean {
  return (
    file.mimeType.toLowerCase().startsWith("audio/") ||
    /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.filename)
  );
}

function isTextLike(file: ViewableFile): boolean {
  const m = file.mimeType.toLowerCase();
  return (
    m.startsWith("text/") ||
    m === "application/json" ||
    m === "application/xml" ||
    /\.(txt|md|markdown|json|csv|xml|html|htm|log|js|ts|tsx|jsx|py|kt|java|css|yml|yaml)$/i.test(
      file.filename
    )
  );
}

export function FileViewerModal({
  file,
  onClose,
  onConvert,
  onNotify,
}: FileViewerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<{
    numPages: number;
    getPage: (n: number) => Promise<unknown>;
  } | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1.25);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    setPdfDoc(null);
    setPageNumber(1);
    setNumPages(0);
    setTextContent(null);
    setErrorMsg(null);

    if (isPdf(file)) {
      setLoading(true);
      (async () => {
        try {
          const res = await fetch(file.url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const bytes = new Uint8Array(await res.arrayBuffer());
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
          const loaded = await pdfjs.getDocument({ data: bytes }).promise;
          if (cancelled) return;
          setPdfDoc(
            loaded as unknown as {
              numPages: number;
              getPage: (n: number) => Promise<unknown>;
            }
          );
          setNumPages(loaded.numPages);
          setPageNumber(1);
        } catch (err) {
          if (!cancelled) {
            setErrorMsg(
              err instanceof Error ? err.message : "Failed to open PDF."
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    } else if (isTextLike(file)) {
      setLoading(true);
      (async () => {
        try {
          const res = await fetch(file.url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const txt = await res.text();
          if (!cancelled) setTextContent(txt);
        } catch (err) {
          if (!cancelled) {
            setErrorMsg(
              err instanceof Error ? err.message : "Failed to load text file."
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    }

    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        const page = (await pdfDoc.getPage(pageNumber)) as {
          getViewport: (opts: { scale: number }) => {
            width: number;
            height: number;
          };
          render: (opts: {
            canvas: HTMLCanvasElement;
            viewport: unknown;
          }) => { promise: Promise<void> };
        };
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale: zoom });
        const canvas = canvasRef.current;
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvas, viewport }).promise;
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to render PDF page."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNumber, zoom]);

  if (!file) return null;

  const pdfMode = isPdf(file);
  const imgMode = isImage(file);
  const videoMode = isVideo(file);
  const audioMode = isAudio(file);
  const textMode = isTextLike(file);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-viewer-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden"
      >
        {/* Viewer Header */}
        <div className="px-4 py-3 border-b border-[#E5E5E5] dark:border-[#262626] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#3122DD] dark:text-[#A5B4FC] shrink-0" />
            <h3
              id="file-viewer-title"
              className="font-mono text-[13px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED] truncate"
            >
              {file.filename}
            </h3>
            <span className="hidden sm:inline font-mono text-[11px] px-1.5 py-0.5 rounded border border-[#E5E5E5] dark:border-[#262626] text-[#525252] dark:text-[#A3A3A3]">
              {file.mimeType}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {pdfMode && numPages > 0 && (
              <div className="flex items-center gap-1 mr-1 border border-[#E5E5E5] dark:border-[#262626] rounded-md px-1 bg-[#FAFAFA] dark:bg-[#0A0A0A]">
                <button
                  type="button"
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="w-8 h-8 inline-flex items-center justify-center text-[#0A0A0A] dark:text-[#EDEDED] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums text-[12px] px-1 text-[#525252] dark:text-[#A3A3A3]">
                  {pageNumber}/{numPages}
                </span>
                <button
                  type="button"
                  disabled={pageNumber >= numPages}
                  onClick={() =>
                    setPageNumber((p) => Math.min(numPages, p + 1))
                  }
                  aria-label="Next page"
                  className="w-8 h-8 inline-flex items-center justify-center text-[#0A0A0A] dark:text-[#EDEDED] disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.25).toFixed(2)))}
                  aria-label="Zoom out"
                  className="w-8 h-8 inline-flex items-center justify-center text-[#525252] dark:text-[#A3A3A3]"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                  aria-label="Zoom in"
                  className="w-8 h-8 inline-flex items-center justify-center text-[#525252] dark:text-[#A3A3A3]"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {textMode && textContent !== null && (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(textContent);
                  onNotify?.("Copied file text.", "success");
                }}
                className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-[12px] font-medium text-[#0A0A0A] dark:text-[#EDEDED]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy
              </button>
            )}

            {onConvert && (
              <button
                type="button"
                onClick={() => onConvert(file)}
                className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] hover:border-[#3122DD] text-[12px] font-medium text-[#3122DD] dark:text-[#A5B4FC]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Convert
              </button>
            )}

            <a
              href={file.downloadUrl}
              download={file.filename}
              className="inline-flex items-center gap-1 px-3 min-h-[34px] rounded-md bg-[#3122DD] hover:bg-[#2518BC] text-white text-[12px] font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close file viewer"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#262626]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 overflow-auto p-4 bg-[#FAFAFA] dark:bg-[#0A0A0A] flex items-center justify-center min-h-[300px]">
          {loading ? (
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3]">
              Loading file preview…
            </p>
          ) : errorMsg ? (
            <div className="text-center space-y-2">
              <p className="text-[13px] text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
              <a
                href={file.downloadUrl}
                download={file.filename}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-md bg-[#3122DD] text-white text-[12px] font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Download Instead
              </a>
            </div>
          ) : pdfMode ? (
            <div className="overflow-auto max-w-full max-h-full p-2">
              <canvas
                ref={canvasRef}
                className="mx-auto border border-[#E5E5E5] dark:border-[#262626] bg-white shadow-sm"
              />
            </div>
          ) : imgMode ? (
            <img
              src={file.url}
              alt={file.filename}
              className="max-h-[72vh] w-auto object-contain rounded-md"
            />
          ) : videoMode ? (
            <video
              src={file.url}
              controls
              className="max-h-[70vh] w-full max-w-2xl rounded-md bg-black"
            />
          ) : audioMode ? (
            <div className="w-full max-w-md p-6 rounded-lg border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] text-center space-y-3">
              <p className="font-mono text-[13px] font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                {file.filename}
              </p>
              <audio src={file.url} controls className="w-full" />
            </div>
          ) : textMode && textContent !== null ? (
            <pre className="w-full h-full max-h-[70vh] overflow-auto p-4 rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] font-mono text-[13px] text-[#0A0A0A] dark:text-[#EDEDED] whitespace-pre-wrap break-words">
              {textContent}
            </pre>
          ) : (
            <div className="text-center space-y-2 max-w-sm">
              <FileText className="w-8 h-8 text-[#525252] dark:text-[#A3A3A3] mx-auto" />
              <p className="text-[14px] font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                Preview unavailable for {file.mimeType}
              </p>
              <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3]">
                Download the file or convert it to another format.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
