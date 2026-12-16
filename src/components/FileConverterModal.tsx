"use client";

import React, { useEffect, useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  Download,
  FileImage,
  FileText,
  ImageDown,
  Mail,
  Send,
  X,
} from "lucide-react";

type ConverterTab = "img-to-pdf" | "pdf-to-img" | "text-to-pdf" | "compress" | "mail";

interface ConvertedImagePage {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
  filename: string;
}

interface FileConverterModalProps {
  open: boolean;
  initialTab?: ConverterTab;
  initialPdfSource?: { url: string; filename: string } | null;
  initialMailBody?: string;
  username: string;
  onClose: () => void;
  onSendFileToBoard: (file: File, caption?: string) => Promise<void>;
  onSendTextToBoard: (text: string) => Promise<void>;
  onNotify: (msg: string, tone?: "success" | "error" | "info") => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileConverterModal({
  open,
  initialTab = "img-to-pdf",
  initialPdfSource,
  initialMailBody = "",
  username,
  onClose,
  onSendFileToBoard,
  onSendTextToBoard,
  onNotify,
}: FileConverterModalProps) {
  const [tab, setTab] = useState<ConverterTab>(initialTab);
  const [busy, setBusy] = useState(false);

  // Image -> PDF state
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [generatedPdfFile, setGeneratedPdfFile] = useState<File | null>(null);

  // PDF -> Image state
  const [pdfPages, setPdfPages] = useState<ConvertedImagePage[]>([]);
  const [pdfFormat, setPdfFormat] = useState<"png" | "jpeg">("png");
  const [pdfSourceName, setPdfSourceName] = useState("");

  // Text -> PDF state
  const [noteTitle, setNoteTitle] = useState("QryBoard Note");
  const [noteBody, setNoteBody] = useState("");
  const [textPdfFile, setTextPdfFile] = useState<File | null>(null);

  // Compress Image state
  const [compressInput, setCompressInput] = useState<File | null>(null);
  const [compressQuality, setCompressQuality] = useState(0.7);
  const [compressedFile, setCompressedFile] = useState<File | null>(null);

  // Mail Quick Send state
  const [mailTo, setMailTo] = useState("");
  const [mailSubject, setMailSubject] = useState("");
  const [mailBody, setMailBody] = useState(initialMailBody);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialMailBody) setMailBody(initialMailBody);
  }, [open, initialTab, initialMailBody]);

  // Auto-convert when opened from a received PDF clip
  useEffect(() => {
    if (!open || !initialPdfSource || initialTab !== "pdf-to-img") return;
    let cancelled = false;

    (async () => {
      setBusy(true);
      setPdfPages([]);
      setPdfSourceName(initialPdfSource.filename);
      try {
        const res = await fetch(initialPdfSource.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        const pages = await renderPdfBytesToImages(
          bytes,
          initialPdfSource.filename,
          pdfFormat
        );
        if (!cancelled) setPdfPages(pages);
      } catch (err) {
        if (!cancelled) {
          onNotify(
            err instanceof Error ? err.message : "PDF conversion failed.",
            "error"
          );
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, initialPdfSource, initialTab, pdfFormat, onNotify]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function renderPdfBytesToImages(
    bytes: Uint8Array,
    sourceName: string,
    format: "png" | "jpeg"
  ): Promise<ConvertedImagePage[]> {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: bytes }).promise;
    const base = sourceName.replace(/\.pdf$/i, "") || "page";
    const out: ConvertedImagePage[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 1.6 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvas, viewport }).promise;
      const mime = format === "jpeg" ? "image/jpeg" : "image/png";
      const dataUrl = canvas.toDataURL(mime, 0.9);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))),
          mime,
          0.9
        );
      });
      out.push({
        pageNumber: i,
        dataUrl,
        blob,
        filename: `${base}_page_${i}.${format === "jpeg" ? "jpg" : "png"}`,
      });
    }
    return out;
  }

  const handleConvertImagesToPdf = async () => {
    if (selectedImages.length === 0) {
      onNotify("Select one or more images first.", "error");
      return;
    }
    setBusy(true);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const imgFile of selectedImages) {
        const rawBytes = await imgFile.arrayBuffer();
        let embedded;
        if (imgFile.type === "image/png") {
          embedded = await pdfDoc.embedPng(rawBytes);
        } else if (
          imgFile.type === "image/jpeg" ||
          imgFile.type === "image/jpg"
        ) {
          embedded = await pdfDoc.embedJpg(rawBytes);
        } else {
          // Convert WebP/GIF/other formats to PNG via canvas first
          const bitmap = await createImageBitmap(imgFile);
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(bitmap, 0, 0);
          const pngBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => (b ? resolve(b) : reject(new Error("Image decode failed"))),
              "image/png"
            );
          });
          embedded = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
        }

        const page = pdfDoc.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, {
          x: 0,
          y: 0,
          width: embedded.width,
          height: embedded.height,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const outName =
        selectedImages.length === 1
          ? selectedImages[0].name.replace(/\.[^.]+$/, "") + ".pdf"
          : `images_${Date.now()}.pdf`;
      const outFile = new File([new Uint8Array(pdfBytes)], outName, {
        type: "application/pdf",
      });
      setGeneratedPdfFile(outFile);
      onNotify(`Converted to ${outName} (${formatBytes(outFile.size)}).`, "success");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Image to PDF conversion failed.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConvertLocalPdfToImages = async (file: File) => {
    setBusy(true);
    setPdfPages([]);
    setPdfSourceName(file.name);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pages = await renderPdfBytesToImages(bytes, file.name, pdfFormat);
      setPdfPages(pages);
      onNotify(`Rendered ${pages.length} page(s).`, "success");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "PDF conversion failed.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTextPdf = async () => {
    if (!noteBody.trim()) {
      onNotify("Enter some text to create a PDF.", "error");
      return;
    }
    setBusy(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const pageWidth = 595;
      const pageHeight = 842;
      const margin = 48;
      const maxWidth = pageWidth - margin * 2;
      const lineHeight = 18;

      let page = pdfDoc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      if (noteTitle.trim()) {
        page.drawText(noteTitle.trim(), {
          x: margin,
          y,
          size: 16,
          font: boldFont,
          color: rgb(0.04, 0.04, 0.04),
        });
        y -= 28;
      }

      const paragraphs = noteBody.split(/\r?\n/);
      for (const para of paragraphs) {
        const words = para.split(/\s+/);
        let line = "";
        for (const word of words) {
          const testLine = line ? `${line} ${word}` : word;
          const width = font.widthOfTextAtSize(testLine, 11);
          if (width > maxWidth && line) {
            if (y < margin + lineHeight) {
              page = pdfDoc.addPage([pageWidth, pageHeight]);
              y = pageHeight - margin;
            }
            page.drawText(line, { x: margin, y, size: 11, font });
            y -= lineHeight;
            line = word;
          } else {
            line = testLine;
          }
        }
        if (y < margin + lineHeight) {
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        if (line) {
          page.drawText(line, { x: margin, y, size: 11, font });
        }
        y -= lineHeight;
      }

      const bytes = await pdfDoc.save();
      const slug =
        (noteTitle.trim() || "note")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "note";
      const file = new File([new Uint8Array(bytes)], `${slug}.pdf`, {
        type: "application/pdf",
      });
      setTextPdfFile(file);
      onNotify(`PDF created (${formatBytes(file.size)}).`, "success");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Failed to build PDF.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompressImage = async () => {
    if (!compressInput) {
      onNotify("Select an image first.", "error");
      return;
    }
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(compressInput);
      const maxDim = 1600;
      const ratio = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Compression failed"))),
          "image/jpeg",
          compressQuality
        );
      });
      const outName =
        compressInput.name.replace(/\.[^.]+$/, "") + "_compressed.jpg";
      const outFile = new File([blob], outName, { type: "image/jpeg" });
      setCompressedFile(outFile);
      onNotify(
        `Compressed ${formatBytes(compressInput.size)} -> ${formatBytes(
          outFile.size
        )}`,
        "success"
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Compression failed.",
        "error"
      );
    } finally {
      setBusy(false);
    }
  };

  const triggerDownload = (file: File | Blob, filename: string) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!open) return null;

  const TABS: Array<{ id: ConverterTab; label: string; icon: React.ElementType }> =
    [
      { id: "img-to-pdf", label: "Image → PDF", icon: FileImage },
      { id: "pdf-to-img", label: "PDF → Image", icon: ImageDown },
      { id: "text-to-pdf", label: "Text → PDF", icon: FileText },
      { id: "compress", label: "Compress", icon: ImageDown },
      { id: "mail", label: "Send Mail", icon: Mail },
    ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="converter-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[110] bg-black/55 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#DEDCFF] dark:border-[#262626] rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 border-b border-[#E5E5E5] dark:border-[#262626] flex items-center justify-between">
          <h2
            id="converter-modal-title"
            className="text-[16px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]"
          >
            File Converters &amp; Quick Mail
          </h2>
          <button
            type="button"
            aria-label="Close converters"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#262626]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2.5 border-b border-[#E5E5E5] dark:border-[#262626] flex flex-wrap gap-1.5 bg-[#F8F8FF] dark:bg-[#111111]">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-xl text-[12px] font-semibold transition-colors ${
                  active
                    ? "bg-[#3122DD] text-white"
                    : "bg-white dark:bg-[#171717] border border-[#DEDCFF] dark:border-[#262626] text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === "img-to-pdf" && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="img-to-pdf-input"
                  className="block text-[13px] font-medium mb-1.5"
                >
                  Select images (PNG, JPG, WebP)
                </label>
                <input
                  id="img-to-pdf-input"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    setSelectedImages(Array.from(e.target.files || []));
                    setGeneratedPdfFile(null);
                  }}
                  className="block w-full text-[13px] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#EEEEFF] file:text-[#3122DD] file:font-semibold"
                />
              </div>

              {selectedImages.length > 0 && (
                <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3] font-mono tabular-nums">
                  {selectedImages.length} image(s) selected
                </p>
              )}

              <button
                type="button"
                disabled={busy || selectedImages.length === 0}
                onClick={handleConvertImagesToPdf}
                className="px-4 min-h-[40px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] disabled:opacity-50 text-white text-[13px] font-semibold transition-colors"
              >
                {busy ? "Converting…" : "Convert to PDF"}
              </button>

              {generatedPdfFile && (
                <div className="p-3.5 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#0A0A0A] flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[13px] font-semibold truncate">
                      {generatedPdfFile.name}
                    </p>
                    <p className="text-[12px] font-mono tabular-nums text-[#525252] dark:text-[#A3A3A3]">
                      {formatBytes(generatedPdfFile.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(generatedPdfFile, generatedPdfFile.name)
                      }
                      className="px-3 min-h-[36px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#171717] text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onSendFileToBoard(generatedPdfFile);
                        onClose();
                      }}
                      className="px-3 min-h-[36px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send to {username || "Board"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "pdf-to-img" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <label
                    htmlFor="pdf-to-img-input"
                    className="block text-[13px] font-medium mb-1.5"
                  >
                    Select a PDF file
                  </label>
                  <input
                    id="pdf-to-img-input"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleConvertLocalPdfToImages(f);
                    }}
                    className="block w-full text-[13px] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#EEEEFF] file:text-[#3122DD] file:font-semibold"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pdf-img-format"
                    className="block text-[12px] font-medium mb-1"
                  >
                    Format
                  </label>
                  <select
                    id="pdf-img-format"
                    value={pdfFormat}
                    onChange={(e) =>
                      setPdfFormat(e.target.value as "png" | "jpeg")
                    }
                    className="px-3 min-h-[38px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-[13px]"
                  >
                    <option value="png">PNG</option>
                    <option value="jpeg">JPG</option>
                  </select>
                </div>
              </div>

              {pdfSourceName && (
                <p className="text-[12px] font-mono text-[#525252] dark:text-[#A3A3A3]">
                  Source: {pdfSourceName} {busy ? "— rendering pages…" : ""}
                </p>
              )}

              {pdfPages.length > 0 && (
                <div className="space-y-3">
                  {pdfPages.map((pg) => (
                    <div
                      key={pg.pageNumber}
                      className="p-3 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#0A0A0A] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold">
                          Page {pg.pageNumber} ({formatBytes(pg.blob.size)})
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              triggerDownload(pg.blob, pg.filename)
                            }
                            className="px-2.5 min-h-[32px] rounded-lg border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#171717] text-[12px] font-medium inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const f = new File([pg.blob], pg.filename, {
                                type: pg.blob.type,
                              });
                              await onSendFileToBoard(f);
                              onClose();
                            }}
                            className="px-2.5 min-h-[32px] rounded-lg bg-[#3122DD] text-white text-[12px] font-semibold inline-flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Send
                          </button>
                        </div>
                      </div>
                      <img
                        src={pg.dataUrl}
                        alt={`Converted page ${pg.pageNumber}`}
                        className="max-h-56 w-auto rounded-lg border border-[#E5E5E5] dark:border-[#262626] mx-auto"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "text-to-pdf" && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="note-pdf-title"
                  className="block text-[12px] font-medium mb-1"
                >
                  Document title
                </label>
                <input
                  id="note-pdf-title"
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-base sm:text-[14px]"
                />
              </div>
              <div>
                <label
                  htmlFor="note-pdf-body"
                  className="block text-[12px] font-medium mb-1"
                >
                  Document text
                </label>
                <textarea
                  id="note-pdf-body"
                  rows={5}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Paste or type text to convert into a PDF..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-base sm:text-[14px]"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleCreateTextPdf}
                className="px-4 min-h-[40px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-semibold"
              >
                {busy ? "Creating…" : "Create PDF"}
              </button>

              {textPdfFile && (
                <div className="p-3.5 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#0A0A0A] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[13px]">
                    {textPdfFile.name} ({formatBytes(textPdfFile.size)})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(textPdfFile, textPdfFile.name)
                      }
                      className="px-3 min-h-[34px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#171717] text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onSendFileToBoard(textPdfFile);
                        onClose();
                      }}
                      className="px-3 min-h-[34px] rounded-xl bg-[#3122DD] text-white text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "compress" && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="compress-img-input"
                  className="block text-[13px] font-medium mb-1.5"
                >
                  Select an image to shrink under 4.5 MB
                </label>
                <input
                  id="compress-img-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    setCompressInput(e.target.files?.[0] || null);
                    setCompressedFile(null);
                  }}
                  className="block w-full text-[13px] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#EEEEFF] file:text-[#3122DD] file:font-semibold"
                />
              </div>

              <div>
                <label
                  htmlFor="compress-quality"
                  className="block text-[12px] font-medium mb-1"
                >
                  JPEG Quality ({Math.round(compressQuality * 100)}%)
                </label>
                <input
                  id="compress-quality"
                  type="range"
                  min="0.3"
                  max="0.9"
                  step="0.1"
                  value={compressQuality}
                  onChange={(e) => setCompressQuality(Number(e.target.value))}
                  className="w-full accent-[#3122DD]"
                />
              </div>

              <button
                type="button"
                disabled={busy || !compressInput}
                onClick={handleCompressImage}
                className="px-4 min-h-[40px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] disabled:opacity-50 text-white text-[13px] font-semibold"
              >
                {busy ? "Compressing…" : "Compress Image"}
              </button>

              {compressedFile && compressInput && (
                <div className="p-3.5 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#0A0A0A] flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[12px] font-mono tabular-nums">
                    <p className="font-semibold text-[13px]">
                      {compressedFile.name}
                    </p>
                    <p className="text-[#525252] dark:text-[#A3A3A3]">
                      {formatBytes(compressInput.size)} →{" "}
                      {formatBytes(compressedFile.size)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(compressedFile, compressedFile.name)
                      }
                      className="px-3 min-h-[34px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#171717] text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onSendFileToBoard(compressedFile);
                        onClose();
                      }}
                      className="px-3 min-h-[34px] rounded-xl bg-[#3122DD] text-white text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "mail" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="mail-to"
                    className="block text-[12px] font-medium mb-1"
                  >
                    To (Email)
                  </label>
                  <input
                    id="mail-to"
                    type="email"
                    value={mailTo}
                    onChange={(e) => setMailTo(e.target.value)}
                    placeholder="recipient@example.com"
                    className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-base sm:text-[14px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mail-subject"
                    className="block text-[12px] font-medium mb-1"
                  >
                    Subject
                  </label>
                  <input
                    id="mail-subject"
                    type="text"
                    value={mailSubject}
                    onChange={(e) => setMailSubject(e.target.value)}
                    placeholder="Subject line"
                    className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-base sm:text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="mail-body"
                  className="block text-[12px] font-medium mb-1"
                >
                  Message
                </label>
                <textarea
                  id="mail-body"
                  rows={5}
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  placeholder="Write your email or formatted message..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-base sm:text-[14px]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <a
                  href={`mailto:${encodeURIComponent(
                    mailTo.trim()
                  )}?subject=${encodeURIComponent(
                    mailSubject.trim()
                  )}&body=${encodeURIComponent(mailBody)}`}
                  className="px-4 min-h-[40px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-[13px] font-semibold inline-flex items-center gap-1.5 hover:border-[#3122DD]"
                >
                  <Mail className="w-4 h-4" />
                  Open in Mail App
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    if (!mailBody.trim() && !mailSubject.trim()) {
                      onNotify("Enter a subject or message.", "error");
                      return;
                    }
                    const formatted = [
                      mailTo.trim() ? `To: ${mailTo.trim()}` : "",
                      mailSubject.trim() ? `Subject: ${mailSubject.trim()}` : "",
                      "",
                      mailBody,
                    ]
                      .filter((l, i) => i >= 2 || l !== "")
                      .join("\n")
                      .trim();
                    await onSendTextToBoard(formatted);
                    onClose();
                  }}
                  className="px-4 min-h-[40px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Send to Clipboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
