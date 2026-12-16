"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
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
  onConvertPdfToImages?: (file: ViewableFile) => void;
  onCopySuccess?: (msg: string) => void;
}

function isPdf(mime: string, name: string): boolean {
  return mime === "application/pdf" || /\.pdf$/i.test(name);
}

function isImage(mime: string, name: string): boolean {
  return (
    mime.startsWith("image/") ||
    /\.(jpg|jpeg|png|gif|bmp|webp|svg|avif)$/i.test(name)
  );
}

function isVideo(mime: string, name: string): boolean {
  return mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogg)$/i.test(name);
}

function isAudio(mime: string, name: string): boolean {
  return mime.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(name);
}

function isTextLike(mime: string, name: string): boolean {
  return (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime === "application/xml" ||
    mime === "application/javascript" ||
    /\.(txt|md|json|csv|js|ts|tsx|jsx|py|html|css|xml|yml|yaml|log|env|sh|sql)$/i.test(
      name
    )
  );
}

export function canPreviewInApp(mime?: string, name?: string): boolean {
  const m = (mime || "").toLowerCase();
  const n = name || "";
  return (
    isPdf(m, n) ||
    isImage(m, n) ||
    isVideo(m, n) ||
    isAudio(m, n) ||
    isTextLike(m, n)
  );
}

export function FileViewerModal({
  file,
  onClose,
  onConvertPdfToImages,
  onCopySuccess,
}: FileViewerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<{
    numPages: number;
    getPage: (n: number) => Promise<{
      getViewport: (opts: { scale: number }) => { width: number; height: number };
      render: (params: {
        canvas: HTMLCanvasElement;
        viewport: { width: number; height: number };
      }) => { promise: Promise<void> };
    }>;
  } | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [file, onClose]);

  useEffect(() => {
    if (!file) {
      setPdfDoc(null);
      setTextContent(null);
      setError(null);
      return;
    }

    const mime = (file.mimeType || "").toLowerCase();
    const name = file.filename;

    if (isPdf(mime, name)) {
      let cancelled = false;
      setLoading(true);
      setError(null);
      setPageNum(1);
      setScale(1.25);

      (async () => {
        try {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
          const res = await fetch(file.url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const bytes = new Uint8Array(await res.arrayBuffer());
          const loadingTask = pdfjs.getDocument({ data: bytes });
          const doc = await loadingTask.promise;
          if (cancelled) return;
          setPdfDoc(doc as unknown as typeof pdfDoc);
          setTotalPages(doc.numPages);
        } catch (err) {
          if (!cancelled) {
            setError(
              err instanceof Error ? err.message : "Failed to load PDF."
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }

    if (isTextLike(mime, name)) {
      let cancelled = false;
      setLoading(true);
      setError(null);
      setTextContent(null);
      fetch(file.url)
        .then(async (r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.text();
        })
        .then((txt) => {
          if (!cancelled) setTextContent(txt);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(
              err instanceof Error ? err.message : "Failed to load file."
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [file]);

  // Render active PDF page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport }).promise;
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render PDF page."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, scale]);

  if (!file) return null;

  const mime = (file.mimeType || "").toLowerCase();
  const name = file.filename;
  const pdfMode = isPdf(mime, name);
  const imageMode = isImage(mime, name);
  const videoMode = isVideo(mime, name);
  const audioMode = isAudio(mime, name);
  const textMode = isTextLike(mime, name);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`File viewer: ${file.filename}`}
      onClick={onClose}
      className="fixed inset-0 z-[110] bg-black/65 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#DEDCFF] dark:border-[#262626] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-[#E5E5E5] dark:border-[#262626] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#3122DD] dark:text-[#A5B4FC] shrink-0" />
            <span className="font-mono text-[13px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED] truncate">
              {file.filename}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {pdfMode && onConvertPdfToImages && (
              <button
                type="button"
                onClick={() => onConvertPdfToImages(file)}
                className="px-3 min-h-[34px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F5F5FF] dark:bg-[#0A0A0A] text-[#3122DD] dark:text-[#A5B4FC] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:border-[#3122DD] transition-colors"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                PDF → Images
              </button>
            )}

            {textMode && textContent !== null && (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(textContent);
                  onCopySuccess?.("Copied file text.");
                }}
                className="px-3 min-h-[34px] rounded-xl border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-[12px] font-medium text-[#0A0A0A] dark:text-[#EDEDED] inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Text
              </button>
            )}

            <a
              href={file.downloadUrl}
              download={file.filename}
              className="px-3 min-h-[34px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>

            <button
              type="button"
              aria-label="Close file viewer"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#262626]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PDF Controls Bar */}
        {pdfMode && totalPages > 0 && (
          <div className="px-4 py-2 border-b border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#111111] flex items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono tabular-nums px-2 text-[#0A0A0A] dark:text-[#EDEDED]">
                Page {pageNum} / {totalPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= totalPages}
                onClick={() => setPageNum((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(0.6, +(s - 0.2).toFixed(2)))}
                aria-label="Zoom out"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717]"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono tabular-nums w-12 text-center text-[#525252] dark:text-[#A3A3A3]">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.6, +(s + 0.2).toFixed(2)))}
                aria-label="Zoom in"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717]"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Viewer Body */}
        <div className="flex-1 overflow-auto p-4 bg-[#F5F5FF]/60 dark:bg-[#0A0A0A] flex items-center justify-center min-h-[260px]">
          {loading ? (
            <div className="text-[13px] text-[#525252] dark:text-[#A3A3A3]">
              Loading preview…
            </div>
          ) : error ? (
            <div className="text-center space-y-2">
              <p className="text-[13px] text-red-600 dark:text-red-400">
                Could not render preview ({error}).
              </p>
              <a
                href={file.downloadUrl}
                download={file.filename}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3122DD] text-white text-[13px] font-semibold"
              >
                <Download className="w-4 h-4" />
                Download File
              </a>
            </div>
          ) : pdfMode ? (
            <div className="overflow-auto max-w-full">
              <canvas
                ref={canvasRef}
                className="mx-auto rounded-lg shadow-sm border border-[#E5E5E5] dark:border-[#262626] bg-white"
              />
            </div>
          ) : imageMode ? (
            <img
              src={file.url}
              alt={file.filename}
              className="max-h-[72vh] w-auto rounded-xl object-contain"
            />
          ) : videoMode ? (
            <video
              src={file.url}
              controls
              className="max-h-[70vh] w-full rounded-xl bg-black"
            />
          ) : audioMode ? (
            <div className="w-full max-w-md p-5 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#171717] space-y-3 text-center">
              <p className="font-mono text-[13px] font-medium">
                {file.filename}
              </p>
              <audio src={file.url} controls className="w-full" />
            </div>
          ) : textMode && textContent !== null ? (
            <pre className="w-full h-full max-h-[70vh] overflow-auto p-4 rounded-xl border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] font-mono text-[13px] text-[#0A0A0A] dark:text-[#EDEDED] whitespace-pre-wrap break-words self-start">
              {textContent}
            </pre>
          ) : (
            <div className="text-center space-y-3">
              <FileText className="w-10 h-10 text-[#3122DD] dark:text-[#A5B4FC] mx-auto" />
              <p className="text-[14px] font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                No inline preview for {file.mimeType}
              </p>
              <a
                href={file.downloadUrl}
                download={file.filename}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3122DD] text-white text-[13px] font-semibold"
              >
                <Download className="w-4 h-4" />
                Download {file.filename}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
