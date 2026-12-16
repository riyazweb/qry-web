"use client";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface ConversionOption {
  id: string;
  label: string;
  sublabel?: string;
}

export type FileCategory = "image" | "pdf" | "text" | "other";

export function detectFileCategory(file: {
  name: string;
  type: string;
}): FileCategory {
  const mime = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();

  if (
    mime.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|bmp|ico|svg|avif|tiff?)$/i.test(name)
  ) {
    return "image";
  }
  if (mime === "application/pdf" || name.endsWith(".pdf")) {
    return "pdf";
  }
  if (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime === "application/xml" ||
    /\.(txt|md|markdown|json|csv|xml|html|htm|log|js|ts|tsx|jsx|py|kt|java|css)$/i.test(
      name
    )
  ) {
    return "text";
  }
  return "other";
}

export function getShortTypeBadge(file: { name: string; type: string }): string {
  const ext = file.name.split(".").pop()?.trim().toUpperCase();
  if (ext && ext.length <= 5) return ext;
  const cat = detectFileCategory(file);
  return cat.toUpperCase();
}

export function getConversionOptionsForFile(file: {
  name: string;
  type: string;
}): ConversionOption[] {
  const category = detectFileCategory(file);

  if (category === "image") {
    return [
      { id: "png", label: "PNG", sublabel: "Lossless" },
      { id: "webp", label: "WEBP", sublabel: "Compact" },
      { id: "pdf", label: "PDF", sublabel: "Document" },
      { id: "jpg70", label: "JPG", sublabel: "70%" },
      { id: "ico", label: "ICO", sublabel: "Icon" },
      { id: "bmp", label: "BMP", sublabel: "Bitmap" },
      { id: "jpg95", label: "JPG HQ", sublabel: "95%" },
      { id: "original", label: "SEND", sublabel: "Original" },
    ];
  }

  if (category === "pdf") {
    return [
      { id: "png", label: "PNG", sublabel: "Pages" },
      { id: "jpg70", label: "JPG", sublabel: "70% Mail" },
      { id: "webp", label: "WEBP", sublabel: "Pages" },
      { id: "txt", label: "TXT", sublabel: "Extract" },
      { id: "pdf-resave", label: "PDF", sublabel: "Optimize" },
      { id: "original", label: "SEND", sublabel: "Original" },
    ];
  }

  if (category === "text") {
    return [
      { id: "pdf", label: "PDF", sublabel: "A4 Doc" },
      { id: "txt", label: "TXT", sublabel: "Plain" },
      { id: "html", label: "HTML", sublabel: "Page" },
      { id: "md", label: "MD", sublabel: "Markdown" },
      { id: "json", label: "JSON", sublabel: "Wrap" },
      { id: "original", label: "SEND", sublabel: "Original" },
    ];
  }

  return [
    { id: "original", label: "SEND", sublabel: "Original" },
    { id: "info-txt", label: "INFO", sublabel: "Summary" },
    { id: "base64-txt", label: "BASE64", sublabel: "Encode" },
  ];
}

function baseNameWithoutExt(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx > 0 ? filename.slice(0, idx) : filename;
}

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not decode image."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Browser could not export ${mimeType}.`));
      },
      mimeType,
      quality
    );
  });
}

function encodeBmpFromCanvas(canvas: HTMLCanvasElement): Blob {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");
  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height).data;

  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const pixelDataSize = rowStride * height;
  const fileSize = 54 + pixelDataSize;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // BITMAPFILEHEADER
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelDataSize, true);

  const bytes = new Uint8Array(buffer);
  for (let y = 0; y < height; y++) {
    const srcRow = height - 1 - y;
    const dstRowOffset = 54 + y * rowStride;
    for (let x = 0; x < width; x++) {
      const srcIdx = (srcRow * width + x) * 4;
      const dstIdx = dstRowOffset + x * 3;
      bytes[dstIdx] = imgData[srcIdx + 2]; // B
      bytes[dstIdx + 1] = imgData[srcIdx + 1]; // G
      bytes[dstIdx + 2] = imgData[srcIdx]; // R
    }
  }

  return new Blob([buffer], { type: "image/bmp" });
}

async function encodeIcoFromImage(img: HTMLImageElement): Promise<Blob> {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  const scale = Math.min(size / img.width, size / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);

  const pngBlob = await canvasToBlob(canvas, "image/png");
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

  const headerSize = 6 + 16;
  const out = new ArrayBuffer(headerSize + pngBytes.byteLength);
  const view = new DataView(out);
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type 1 = ICO
  view.setUint16(4, 1, true); // 1 image

  // ICONDIRENTRY
  view.setUint8(6, size);
  view.setUint8(7, size);
  view.setUint8(8, 0);
  view.setUint8(9, 0);
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, pngBytes.byteLength, true);
  view.setUint32(18, headerSize, true);

  new Uint8Array(out, headerSize).set(pngBytes);
  return new Blob([out], { type: "image/x-icon" });
}

async function imageCanvasToPdfBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const pngBlob = await canvasToBlob(canvas, "image/png");
  const pngBytes = await pngBlob.arrayBuffer();
  const pdfDoc = await PDFDocument.create();
  const embedded = await pdfDoc.embedPng(pngBytes);

  const pageWidth = 595.28; // A4 pt
  const pageHeight = 841.89;
  const margin = 28;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;
  const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);

  const drawW = embedded.width * scale;
  const drawH = embedded.height * scale;
  const page = pdfDoc.addPage([pageWidth, pageHeight]);
  page.drawImage(embedded, {
    x: (pageWidth - drawW) / 2,
    y: (pageHeight - drawH) / 2,
    width: drawW,
    height: drawH,
  });

  const pdfBytes = await pdfDoc.save();
  return new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
}

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdfjs;
}

async function renderPdfToCanvas(file: File): Promise<HTMLCanvasElement> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const maxPages = Math.min(pdf.numPages, 8);
  const scale = 1.6;
  const gap = 16;

  const pageCanvases: HTMLCanvasElement[] = [];
  let totalHeight = 0;
  let maxWidth = 0;

  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const c = document.createElement("canvas");
    c.width = Math.ceil(viewport.width);
    c.height = Math.ceil(viewport.height);
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    await page.render({ canvas: c, viewport }).promise;
    pageCanvases.push(c);
    maxWidth = Math.max(maxWidth, c.width);
    totalHeight += c.height + (i < maxPages ? gap : 0);
  }

  if (pageCanvases.length === 1) {
    return pageCanvases[0];
  }

  const combined = document.createElement("canvas");
  combined.width = maxWidth;
  combined.height = totalHeight;
  const outCtx = combined.getContext("2d");
  if (!outCtx) return pageCanvases[0];
  outCtx.fillStyle = "#E5E5E5";
  outCtx.fillRect(0, 0, combined.width, combined.height);

  let y = 0;
  for (const c of pageCanvases) {
    outCtx.drawImage(c, Math.floor((maxWidth - c.width) / 2), y);
    y += c.height + gap;
  }
  return combined;
}

async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const chunks: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);
    chunks.push(`--- Page ${i} ---\n${strings.join(" ")}`);
  }

  return chunks.join("\n\n").trim() || "No selectable text found in PDF.";
}

async function textToPdfBlob(text: string): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 11;
  const lineHeight = 16;
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;

  const wrappedLines: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim()) {
      wrappedLines.push("");
      continue;
    }
    const words = rawLine.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      // Sanitize characters unsupported by WinAnsi encoding
      const safeCandidate = candidate.replace(/[^\x20-\x7E]/g, " ");
      if (font.widthOfTextAtSize(safeCandidate, fontSize) <= maxWidth) {
        current = safeCandidate;
      } else {
        if (current) wrappedLines.push(current);
        current = word.replace(/[^\x20-\x7E]/g, " ");
      }
    }
    if (current) wrappedLines.push(current);
  }

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  for (const line of wrappedLines) {
    if (y < margin + lineHeight) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    if (line) {
      page.drawText(line, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: rgb(0.04, 0.04, 0.04),
      });
    }
    y -= lineHeight;
  }

  const bytes = await pdfDoc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

export async function convertFileToTarget(
  file: File,
  targetId: string
): Promise<File> {
  if (targetId === "original") {
    return file;
  }

  const category = detectFileCategory(file);
  const base = baseNameWithoutExt(file.name || "converted");

  if (category === "image") {
    const img = await loadImageElement(file);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width || 800;
    canvas.height = img.naturalHeight || img.height || 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    if (targetId === "jpg70" || targetId === "jpg95" || targetId === "bmp") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    if (targetId === "png") {
      const blob = await canvasToBlob(canvas, "image/png");
      return new File([blob], `${base}.png`, { type: "image/png" });
    }
    if (targetId === "webp") {
      const blob = await canvasToBlob(canvas, "image/webp", 0.9);
      return new File([blob], `${base}.webp`, { type: "image/webp" });
    }
    if (targetId === "jpg70") {
      const blob = await canvasToBlob(canvas, "image/jpeg", 0.7);
      return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
    }
    if (targetId === "jpg95") {
      const blob = await canvasToBlob(canvas, "image/jpeg", 0.95);
      return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
    }
    if (targetId === "bmp") {
      const blob = encodeBmpFromCanvas(canvas);
      return new File([blob], `${base}.bmp`, { type: "image/bmp" });
    }
    if (targetId === "ico") {
      const blob = await encodeIcoFromImage(img);
      return new File([blob], `${base}.ico`, { type: "image/x-icon" });
    }
    if (targetId === "pdf") {
      const blob = await imageCanvasToPdfBlob(canvas);
      return new File([blob], `${base}.pdf`, { type: "application/pdf" });
    }
  }

  if (category === "pdf") {
    if (targetId === "txt") {
      const text = await extractTextFromPdf(file);
      return new File([text], `${base}.txt`, { type: "text/plain" });
    }
    if (targetId === "pdf-resave") {
      const pdfDoc = await PDFDocument.load(await file.arrayBuffer());
      const saved = await pdfDoc.save({ useObjectStreams: true });
      return new File([new Uint8Array(saved)], `${base}_optimized.pdf`, {
        type: "application/pdf",
      });
    }
    const canvas = await renderPdfToCanvas(file);
    if (targetId === "png") {
      const blob = await canvasToBlob(canvas, "image/png");
      return new File([blob], `${base}.png`, { type: "image/png" });
    }
    if (targetId === "jpg70") {
      const blob = await canvasToBlob(canvas, "image/jpeg", 0.7);
      return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
    }
    if (targetId === "webp") {
      const blob = await canvasToBlob(canvas, "image/webp", 0.88);
      return new File([blob], `${base}.webp`, { type: "image/webp" });
    }
  }

  if (category === "text") {
    const rawText = await file.text();
    if (targetId === "pdf") {
      const blob = await textToPdfBlob(rawText);
      return new File([blob], `${base}.pdf`, { type: "application/pdf" });
    }
    if (targetId === "txt") {
      return new File([rawText], `${base}.txt`, { type: "text/plain" });
    }
    if (targetId === "md") {
      return new File([rawText], `${base}.md`, { type: "text/markdown" });
    }
    if (targetId === "html") {
      const escaped = rawText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${base}</title></head><body><pre>${escaped}</pre></body></html>`;
      return new File([html], `${base}.html`, { type: "text/html" });
    }
    if (targetId === "json") {
      const json = JSON.stringify(
        { filename: file.name, lines: rawText.split(/\r?\n/) },
        null,
        2
      );
      return new File([json], `${base}.json`, { type: "application/json" });
    }
  }

  if (targetId === "info-txt") {
    const summary = [
      `Filename: ${file.name}`,
      `MIME Type: ${file.type || "application/octet-stream"}`,
      `Size: ${file.size} bytes`,
      `Last Modified: ${new Date(file.lastModified).toISOString()}`,
    ].join("\n");
    return new File([summary], `${base}_info.txt`, { type: "text/plain" });
  }

  if (targetId === "base64-txt") {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const b64 = btoa(binary);
    return new File([b64], `${base}_base64.txt`, { type: "text/plain" });
  }

  return file;
}
