"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { marked } from "marked";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FileArchive,
  Paperclip,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  ClipboardPaste,
  Eraser,
  Maximize2,
  ArrowRight,
  Image as ImageIcon,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";
import type { FileClipData } from "@/lib/qry-types";

interface QrClipboardBoardProps {
  initialUsername?: string;
  initialClipId?: string;
  initialSharedText?: string;
}

function extractUrls(text: string): string[] {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text.match(urlRegex) || [];
}

function formatCountdown(msLeft: number): string {
  const secondsLeft = Math.max(0, Math.floor(msLeft / 1000));
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
}

function formatFileSize(bytes?: number): string {
  if (typeof bytes !== "number" || Number.isNaN(bytes) || bytes < 0) {
    return "Unknown size";
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseFileClip(rawValue: string): FileClipData | null {
  if (!rawValue.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(rawValue) as Partial<FileClipData>;
    if (parsed.type === "file" && parsed.filename && parsed.url) {
      return {
        type: "file",
        clipId: parsed.clipId,
        filename: parsed.filename,
        mimeType: parsed.mimeType || "application/octet-stream",
        size: parsed.size,
        text: parsed.text,
        url: parsed.url,
        downloadUrl: parsed.downloadUrl || `${parsed.url}?download=1`,
        createdAt: parsed.createdAt || parsed.uploadTime || Date.now(),
        uploadTime: parsed.uploadTime || parsed.createdAt || Date.now(),
        expiresIn: parsed.expiresIn,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function isImageMimeOrName(mimeType?: string, filename?: string): boolean {
  if (mimeType && mimeType.toLowerCase().startsWith("image/")) return true;
  if (filename && /\.(jpg|jpeg|png|gif|bmp|webp|svg|avif)$/i.test(filename)) {
    return true;
  }
  return false;
}

export function QrClipboardBoard({
  initialUsername,
  initialClipId,
  initialSharedText,
}: QrClipboardBoardProps) {
  const {
    hydrated,
    baseUrl,
    setBaseUrl,
    targetUsername,
    targetClipId,
    randomClipId,
    regenerateRandomClipId,
    setDirectTarget,
    clearDirectTarget,
    openUsernamePrompt,
    hasSeenHowToUse,
    markHowToUseSeen,
    addHistoryRecord,
    showToast,
  } = useQryBoard();

  const [routeUsernameOverride, setRouteUsernameOverride] = useState(
    initialUsername || ""
  );
  const [routeClipOverride, setRouteClipOverride] = useState(
    initialClipId || ""
  );

  useEffect(() => {
    if (initialUsername) {
      setRouteUsernameOverride(initialUsername);
    }
    if (initialClipId) {
      setRouteClipOverride(initialClipId);
    }
  }, [initialUsername, initialClipId]);

  const username = routeUsernameOverride || targetUsername || "";
  const activeClipId = routeClipOverride || targetClipId || randomClipId;
  const effectiveFixedClipId = routeClipOverride || targetClipId;

  // Clipboard server entries
  const [entriesData, setEntriesData] = useState<Record<string, string>>({});
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // QR code data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Form state
  const [textInput, setTextInput] = useState(initialSharedText || "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sendButtonLabel, setSendButtonLabel] = useState("Send");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Direct target inline editor
  const [editingTarget, setEditingTarget] = useState(false);
  const [draftUsername, setDraftUsername] = useState("");
  const [draftClipId, setDraftClipId] = useState("");

  // Copy feedback
  const [copiedUser, setCopiedUser] = useState(false);
  const [copiedIdMap, setCopiedIdMap] = useState<Record<string, string>>({});

  // Full content / Image preview modal
  const [fullModalText, setFullModalText] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    downloadUrl: string;
    filename: string;
  } | null>(null);

  // AI generation modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiOriginalText, setAiOriginalText] = useState("");
  const [aiPromptInput, setAiPromptInput] = useState("");
  const [aiGeneratedText, setAiGeneratedText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiCopied, setAiCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, [setBaseUrl]);

  useEffect(() => {
    if (initialSharedText) {
      setTextInput(initialSharedText);
    }
  }, [initialSharedText]);

  const qrTargetUrl = useMemo(() => {
    if (!username) return "";
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : baseUrl || "http://localhost:3000";
    return `${origin}/post/${encodeURIComponent(username)}/${encodeURIComponent(
      activeClipId
    )}`;
  }, [username, activeClipId, baseUrl]);

  useEffect(() => {
    if (!qrTargetUrl) {
      setQrDataUrl("");
      return;
    }
    let active = true;
    QRCode.toDataURL(qrTargetUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => console.error("QR generation error:", err));
    return () => {
      active = false;
    };
  }, [qrTargetUrl]);

  const fetchRecent = useCallback(async () => {
    if (!username) {
      setEntriesData({});
      setLoadingRecent(false);
      return;
    }
    try {
      const resp = await fetch(`/data/${encodeURIComponent(username)}`, {
        cache: "no-store",
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as Record<string, string>;
      setEntriesData(data);
    } catch (err) {
      console.error("Failed to fetch recent clips:", err);
    } finally {
      setLoadingRecent(false);
    }
  }, [username]);

  useEffect(() => {
    setLoadingRecent(true);
    fetchRecent();
    const poll = setInterval(fetchRecent, 5000);
    return () => clearInterval(poll);
  }, [fetchRecent]);

  useEffect(() => {
    const ticker = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFullModalText(null);
        setPreviewImage(null);
        setAiModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Latest temporary upload banner for the right panel
  const activeUploadBanner = useMemo(() => {
    const items = Object.entries(entriesData).reverse();
    for (const [, raw] of items) {
      const parsed = parseFileClip(raw);
      if (!parsed || typeof parsed.expiresIn !== "number") continue;
      const left = parsed.uploadTime + parsed.expiresIn - nowTick;
      if (left > 0) {
        return { ...parsed, timeLeft: left };
      }
    }
    return null;
  }, [entriesData, nowTick]);

  const orderedEntries = useMemo(
    () => Object.entries(entriesData).reverse(),
    [entriesData]
  );

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(username);
      setCopiedUser(true);
      setTimeout(() => setCopiedUser(false), 1500);
    } catch {
      showToast("Failed to copy username", "error");
    }
  };

  const handleOpenDirectTargetEditor = () => {
    setDraftUsername(username);
    setDraftClipId(effectiveFixedClipId);
    setEditingTarget(true);
  };

  const handleSaveDirectTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = draftUsername.trim();
    const cleanClip = draftClipId.trim();
    if (!cleanUser) {
      showToast("Please enter a username.", "error");
      return;
    }
    if (!cleanClip) {
      showToast(
        "Please set the fixed Clip ID for your Direct Target.",
        "error"
      );
      return;
    }
    setRouteUsernameOverride("");
    setRouteClipOverride("");
    setDirectTarget(cleanUser, cleanClip);
    setEditingTarget(false);
    showToast(`Direct Target set to ${cleanUser}/${cleanClip}`, "success");
  };

  const handleResetToRandomClip = () => {
    setRouteClipOverride("");
    clearDirectTarget();
    regenerateRandomClipId();
    setEditingTarget(false);
    showToast("Switched to dynamic QR Clip ID", "info");
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        showToast("Clipboard is empty", "info");
        return;
      }
      setTextInput((prev) => (prev ? `${prev}\n${clip}` : clip));
    } catch {
      showToast("Clipboard access unavailable in this browser context.", "error");
    }
  };

  const handleClearInput = () => {
    setTextInput("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async () => {
    if (!username) {
      openUsernamePrompt();
      showToast("Please select a username first.", "info");
      return;
    }
    if (selectedFile) {
      if (selectedFile.size > 4.5 * 1024 * 1024) {
        showToast("File exceeds 4.5 MB Vercel upload limit.", "error");
        return;
      }
      setSending(true);
      setSendButtonLabel("Uploading...");
      try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        if (textInput.trim()) {
          formData.append("text", textInput.trim());
        }

        // If Direct Target / fixed clip ID is active, post directly to /post/:username/:clipId; otherwise /upload/:username
        const endpoint = effectiveFixedClipId
          ? `/post/${encodeURIComponent(username)}/${encodeURIComponent(
              activeClipId
            )}`
          : `/upload/${encodeURIComponent(username)}`;

        const response = await fetch(endpoint, {
          method: "POST",
          body: formData,
        });

        if (response.status === 413) {
          showToast("File exceeds 4.5 MB limit (HTTP 413).", "error");
          return;
        }
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const result = (await response.json()) as { url?: string };
        if (result.url) {
          setSelectedFile(null);
          setTextInput("");
          if (fileInputRef.current) fileInputRef.current.value = "";
          showToast("✅ File Uploaded!", "success");
          fetchRecent();
        }
      } catch (err) {
        console.error("Upload error:", err);
        showToast("Upload failed. Please try again.", "error");
      } finally {
        setSending(false);
        setSendButtonLabel("Send");
      }
      return;
    }

    const trimmed = textInput.trim();
    if (!trimmed) {
      showToast("Please enter or paste text before sending.", "error");
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      showToast(
        "No internet connection. Check your network and try again.",
        "error"
      );
      addHistoryRecord({
        username,
        clipId: activeClipId,
        text: textInput,
        status: "failed",
        errorMessage: "No internet connection.",
      });
      return;
    }

    setSending(true);
    setSendButtonLabel("Sending...");

    try {
      const formData = new FormData();
      formData.append("text", textInput);

      const res = await fetch(
        `/post/${encodeURIComponent(username)}/${encodeURIComponent(
          activeClipId
        )}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!res.ok) {
        const errMsg = `Server error (HTTP ${res.status}). Please try again.`;
        addHistoryRecord({
          username,
          clipId: activeClipId,
          text: textInput,
          status: "failed",
          errorMessage: errMsg,
        });
        showToast(errMsg, "error");
        return;
      }

      addHistoryRecord({
        username,
        clipId: activeClipId,
        text: textInput,
        status: "sent",
      });
      setTextInput("");
      if (!effectiveFixedClipId) {
        regenerateRandomClipId();
      }
      showToast("✅ Sent!", "success");
      fetchRecent();
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Failed to send text.";
      addHistoryRecord({
        username,
        clipId: activeClipId,
        text: textInput,
        status: "failed",
        errorMessage: errMsg,
      });
      showToast("Failed to send text. Please try again.", "error");
    } finally {
      setSending(false);
      setSendButtonLabel("Send");
    }
  };

  const handleDeleteEntry = async (id: string, isFile: boolean) => {
    if (isFile && !window.confirm("Delete this file?")) return;
    await fetch(
      `/post/${encodeURIComponent(username)}/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    fetchRecent();
  };

  const handleClearAll = async () => {
    if (!window.confirm("Clear all entries?")) return;
    await fetch(`/clear/${encodeURIComponent(username)}`, {
      method: "DELETE",
    });
    fetchRecent();
  };

  const handleCopyTextEntry = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdMap((prev) => ({ ...prev, [id]: "Copied!" }));
      setTimeout(() => {
        setCopiedIdMap((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      }, 1500);
    } catch {
      showToast("Failed to copy text", "error");
    }
  };

  const handleCopyFileEntry = async (
    id: string,
    url: string,
    filename: string,
    mimeType?: string
  ) => {
    const isImage = isImageMimeOrName(mimeType, filename);
    setCopiedIdMap((prev) => ({ ...prev, [id]: "Copying..." }));
    try {
      if (isImage && typeof ClipboardItem !== "undefined") {
        const response = await fetch(url);
        const blob = await response.blob();
        const item = new ClipboardItem({ [blob.type]: blob });
        await navigator.clipboard.write([item]);
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Image Copied!" }));
      } else {
        const absoluteUrl = `${window.location.origin}${url}`;
        await navigator.clipboard.writeText(absoluteUrl);
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Link Copied!" }));
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${window.location.origin}${url}`);
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Link Copied!" }));
      } catch {
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Copy Failed" }));
      }
    } finally {
      setTimeout(() => {
        setCopiedIdMap((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      }, 1500);
    }
  };

  const openAiModal = (text: string) => {
    setAiOriginalText(text);
    setAiPromptInput("");
    setAiGeneratedText("");
    setAiCopied(false);
    setAiModalOpen(true);
  };

  const handleRunAiGenerate = async () => {
    const additional = aiPromptInput.trim();
    const combinedPrompt = additional
      ? `${additional}: ${aiOriginalText}`
      : aiOriginalText;

    setAiLoading(true);
    setAiGeneratedText("Loading...");
    try {
      let output = "";
      if (combinedPrompt.length < 1500) {
        const res = await fetch(
          `/generate/${encodeURIComponent(combinedPrompt)}`
        );
        if (!res.ok) throw new Error("Generate failed");
        output = await res.text();
      } else {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: combinedPrompt }),
        });
        if (!res.ok) throw new Error("Generate failed");
        const json = (await res.json()) as { text?: string };
        output = json.text || "";
      }
      setAiGeneratedText(output);
    } catch {
      setAiGeneratedText("Error generating text. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const renderedMarkdownHtml = useMemo(() => {
    if (
      !aiGeneratedText ||
      aiGeneratedText === "Loading..." ||
      aiGeneratedText === "Error generating text. Please try again."
    ) {
      return "";
    }
    try {
      return marked.parse(aiGeneratedText) as string;
    } catch {
      return "";
    }
  }, [aiGeneratedText]);

  const handleCopyGenerated = async () => {
    if (!aiGeneratedText) return;
    try {
      await navigator.clipboard.writeText(aiGeneratedText);
      setAiCopied(true);
      setTimeout(() => setAiCopied(false), 1500);
    } catch {
      showToast("Failed to copy generated text", "error");
    }
  };

  return (
    <div className="space-y-4 animate-fade-slide">
      {/* First-visit onboarding strip matching #3122DD + #A3E635 logo palette */}
      {hydrated && !hasSeenHowToUse && (
        <div className="bg-gradient-to-r from-[#3122DD] to-[#4F3DF8] text-white rounded-2xl p-4 shadow-md shadow-[#3122DD]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/qry-logo.png"
              alt="QRY"
              className="w-10 h-10 rounded-full shrink-0 border-2 border-[#A3E635]/80"
            />
            <div>
              <p className="font-semibold text-sm">
                Send text or files from your phone to any browser in seconds.
              </p>
              <p className="text-xs text-indigo-100 mt-0.5">
                Scan the QR code below with QryBoard or pick a Direct Target.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/how-to-use"
              className="px-3.5 py-1.5 rounded-xl bg-white text-[#3122DD] font-semibold text-xs hover:bg-indigo-50 transition-colors inline-flex items-center gap-1"
            >
              How to Use <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={markHowToUseSeen}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Panel QR Clipboard Card */}
      <div className="bg-white dark:bg-[#1E2026] shadow-xl shadow-[#3122DD]/8 dark:shadow-black/30 border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl flex flex-col md:flex-row overflow-hidden min-h-[560px]">
        {/* Left panel: Recent */}
        <section className="w-full md:w-1/2 p-4 sm:p-6 flex flex-col bg-white dark:bg-[#1E2026]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-[#14122B] dark:text-zinc-100">
                📥 Recent
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] border border-[#DEDCFF] dark:border-[#3A3768]">
                {orderedEntries.length}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={fetchRecent}
                title="Refresh"
                className="text-slate-400 hover:text-[#3122DD] dark:hover:text-[#A5B4FC] transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                id="clear-all"
                type="button"
                onClick={handleClearAll}
                className="text-red-500 hover:text-red-700 dark:hover:text-red-400 text-sm font-medium transition-colors"
              >
                Clear All
              </button>
            </div>
          </div>

          <div
            id="recent-list"
            className="flex-1 space-y-3 overflow-y-auto pr-1 max-h-[540px]"
          >
            {loadingRecent ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Loading…
              </div>
            ) : orderedEntries.length === 0 ? (
              <div className="py-14 text-center rounded-xl border border-dashed border-[#DEDCFF] dark:border-zinc-700 bg-[#F5F5FF] dark:bg-zinc-900/40 px-4">
                <p className="text-slate-600 dark:text-zinc-300 text-sm font-medium">
                  No data yet.
                </p>
                <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">
                  Send text or files from the form or scan the QR code with the
                  QryBoard app.
                </p>
              </div>
            ) : (
              orderedEntries.map(([id, rawValue]) => {
                const fileData = parseFileClip(rawValue);
                if (fileData) {
                  const hasExpiry = typeof fileData.expiresIn === "number";
                  const timeLeft = hasExpiry
                    ? fileData.uploadTime + (fileData.expiresIn || 0) - nowTick
                    : null;
                  if (timeLeft !== null && timeLeft <= 0) return null;

                  const isImage = isImageMimeOrName(
                    fileData.mimeType,
                    fileData.filename
                  );
                  const downloadHref =
                    fileData.downloadUrl || `${fileData.url}?download=1`;
                  const copyLabel =
                    copiedIdMap[id] || (isImage ? "Copy Image" : "Copy Link");

                  return (
                    <div
                      key={id}
                      className="bg-[#F5F5FF] dark:bg-[#222334] rounded-xl p-3.5 border border-[#DEDCFF] dark:border-[#363858] transition-all hover:border-[#3122DD]/40"
                    >
                      <div className="flex flex-wrap justify-between items-center gap-1.5 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#3122DD]/10 text-[#3122DD] dark:bg-[#3122DD]/30 dark:text-[#A5B4FC]">
                            {id}
                          </span>
                          <span className="font-mono text-xs text-slate-600 dark:text-zinc-300 truncate">
                            {fileData.filename}
                          </span>
                        </div>
                        {timeLeft !== null ? (
                          <span className="text-[11px] font-semibold text-[#3122DD] dark:text-[#A5B4FC]">
                            Expires in {formatCountdown(timeLeft)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                            {formatFileSize(fileData.size)}
                          </span>
                        )}
                      </div>

                      {/* Inline Image Preview OR File Card */}
                      {isImage ? (
                        <div className="bg-white dark:bg-[#181920] rounded-xl p-2 border border-[#DEDCFF] dark:border-zinc-800 space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                url: fileData.url,
                                downloadUrl: downloadHref,
                                filename: fileData.filename,
                              })
                            }
                            className="block w-full overflow-hidden rounded-lg bg-slate-50 dark:bg-zinc-900 group relative"
                            title="Click to enlarge image"
                          >
                            <img
                              src={fileData.url}
                              alt={fileData.filename}
                              className="w-full max-h-52 object-contain mx-auto transition-transform group-hover:scale-[1.01]"
                            />
                          </button>

                          <div className="flex items-center justify-between gap-2 px-1">
                            <div className="flex items-center gap-2 min-w-0 text-xs text-slate-600 dark:text-zinc-300">
                              <ImageIcon className="w-3.5 h-3.5 text-[#3122DD] dark:text-[#A5B4FC] shrink-0" />
                              <span className="truncate font-medium">
                                {fileData.filename}
                              </span>
                              <span className="text-[11px] text-slate-400 shrink-0">
                                {formatFileSize(fileData.size)}
                              </span>
                            </div>

                            <a
                              href={downloadHref}
                              download={fileData.filename}
                              className="shrink-0 bg-[#3122DD] hover:bg-[#2518BC] text-white px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2.5 bg-white dark:bg-[#181920] rounded-xl p-3 border border-[#DEDCFF] dark:border-zinc-800">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                              {fileData.mimeType?.includes("zip") ||
                              fileData.mimeType?.includes("archive") ? (
                                <FileArchive className="w-4 h-4" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-800 dark:text-zinc-200 truncate">
                                {fileData.filename}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                                <span>{formatFileSize(fileData.size)}</span>
                                <span>·</span>
                                <span className="font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-zinc-800 truncate max-w-[160px]">
                                  {fileData.mimeType || "application/octet-stream"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <a
                            href={downloadHref}
                            download={fileData.filename}
                            className="shrink-0 bg-[#3122DD] hover:bg-[#2518BC] text-white px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </a>
                        </div>
                      )}

                      {/* Optional text caption sent with file */}
                      {fileData.text && (
                        <p className="mt-2 text-xs text-slate-700 dark:text-zinc-200 bg-white dark:bg-[#181920] px-3 py-2 rounded-lg border border-[#DEDCFF]/70 dark:border-zinc-800 whitespace-pre-wrap break-words">
                          {fileData.text}
                        </p>
                      )}

                      <div className="flex items-center gap-4 mt-2.5 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyFileEntry(
                              id,
                              fileData.url,
                              fileData.filename,
                              fileData.mimeType
                            )
                          }
                          className="text-[#3122DD] hover:text-[#2518BC] dark:text-[#A5B4FC] dark:hover:text-white inline-flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {copyLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(id, true)}
                          className="text-red-500 hover:text-red-700 dark:hover:text-red-400 inline-flex items-center gap-1 ml-auto"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                }

                // Regular text clip
                const urls = extractUrls(rawValue);
                const hasUrls = urls.length > 0;
                const isLongText = rawValue.length > 80;
                const copyLabel = copiedIdMap[id] || "Copy";

                return (
                  <div
                    key={id}
                    className="bg-[#F5F5FF]/70 dark:bg-zinc-900/60 rounded-xl p-3.5 border border-[#DEDCFF] dark:border-zinc-800 hover:border-[#3122DD]/40 transition-all"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs text-[#3122DD] dark:text-[#A5B4FC] font-semibold">
                        {id}
                      </span>
                    </div>

                    <div className="preview-text text-sm text-slate-800 dark:text-zinc-200 bg-white dark:bg-[#181920] p-2.5 rounded-lg border border-[#DEDCFF]/60 dark:border-zinc-800 mb-2">
                      {rawValue}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => handleCopyTextEntry(id, rawValue)}
                        className="text-[#3122DD] hover:text-[#2518BC] dark:text-[#A5B4FC] dark:hover:text-white inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        {copyLabel}
                      </button>

                      {isLongText && (
                        <button
                          type="button"
                          onClick={() => setFullModalText(rawValue)}
                          className="text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200 inline-flex items-center gap-1"
                        >
                          <Maximize2 className="w-3 h-3" />
                          View Full
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openAiModal(rawValue)}
                        className="text-[#493AF5] hover:text-[#3122DD] dark:text-indigo-300 dark:hover:text-indigo-200 inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        AI
                      </button>

                      {hasUrls && (
                        <button
                          type="button"
                          onClick={() => window.open(urls[0], "_blank")}
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open Link
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(id, false)}
                        className="text-red-500 hover:text-red-700 dark:hover:text-red-400 inline-flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right panel: QR + Direct Target + Form */}
        <section className="w-full md:w-1/2 p-4 sm:p-6 flex flex-col items-center border-t md:border-t-0 md:border-l border-[#DEDCFF] dark:border-zinc-800 bg-gradient-to-b from-white to-[#F5F5FF]/70 dark:from-[#1E2026] dark:to-[#191B21]">
          <div className="flex items-center gap-2 mb-1.5">
            <img
              src="/qry-logo.png"
              alt="QRY"
              className="w-7 h-7 rounded-full"
            />
            <h1 className="text-2xl font-bold text-[#14122B] dark:text-white tracking-tight">
              QR Clipboard
            </h1>
          </div>

          {/* Username badge + Copy + Switch */}
          <div className="flex items-center gap-1.5 mb-4">
            <button
              type="button"
              onClick={openUsernamePrompt}
              title="Click to select or change username"
              className="text-xl font-bold text-[#3122DD] dark:text-[#A5B4FC] hover:underline"
            >
              {username || "Select username"}
            </button>
            {username && (
              <button
                type="button"
                onClick={handleCopyUsername}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#3122DD] hover:bg-[#EEEEFF] dark:text-zinc-400 dark:hover:text-[#A5B4FC] dark:hover:bg-zinc-800 transition-colors"
                title="Copy username"
              >
                {copiedUser ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Scannable QR Code (Pure Black) */}
          <div className="relative p-3 bg-white rounded-2xl border-2 border-[#3122DD]/15 shadow-sm shadow-[#3122DD]/10 mb-4">
            {!username ? (
              <button
                type="button"
                onClick={openUsernamePrompt}
                className="w-36 h-36 rounded-lg bg-[#EEEEFF] hover:bg-[#E0DEFF] flex flex-col items-center justify-center text-xs font-semibold text-[#3122DD] px-3 text-center transition-colors"
              >
                Select username to generate QR
              </button>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${username}/${activeClipId}`}
                className="w-36 h-36 rounded-lg"
              />
            ) : (
              <div className="w-36 h-36 rounded-lg bg-[#EEEEFF] animate-pulse flex items-center justify-center text-xs text-[#3122DD]">
                Generating QR…
              </div>
            )}
          </div>

          {/* Modern Direct Target Bar */}
          <div className="w-full mb-3">
            {!editingTarget ? (
              <div className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-800 shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      effectiveFixedClipId
                        ? "bg-[#3122DD] ring-4 ring-[#3122DD]/15"
                        : "bg-[#A3E635] ring-4 ring-[#A3E635]/25"
                    }`}
                  />
                  <span className="text-xs font-medium text-slate-700 dark:text-zinc-200 truncate">
                    {effectiveFixedClipId
                      ? `${username} / ${effectiveFixedClipId}`
                      : username
                      ? `${username} / set clip-id`
                      : "Set direct target"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenDirectTargetEditor}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EEEEFF] hover:bg-[#E0DEFF] dark:bg-[#25243B] dark:hover:bg-[#312F50] text-[#3122DD] dark:text-[#A5B4FC] transition-colors shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {effectiveFixedClipId ? "Change" : "Set"}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSaveDirectTarget}
                className="w-full p-3 rounded-xl bg-white dark:bg-zinc-900 border border-[#3122DD]/35 dark:border-[#6356F5] space-y-2.5 shadow-sm"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={draftUsername}
                    onChange={(e) => setDraftUsername(e.target.value)}
                    placeholder="username"
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F5F5FF] dark:bg-zinc-800 border border-[#DEDCFF] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3122DD] text-slate-900 dark:text-zinc-100"
                  />
                  <input
                    type="text"
                    value={draftClipId}
                    onChange={(e) => setDraftClipId(e.target.value)}
                    placeholder="fixed-clip-id"
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F5F5FF] dark:bg-zinc-800 border border-[#DEDCFF] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3122DD] text-slate-900 dark:text-zinc-100"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  {effectiveFixedClipId ? (
                    <button
                      type="button"
                      onClick={handleResetToRandomClip}
                      className="text-[11px] font-medium text-slate-500 hover:text-[#3122DD] dark:text-zinc-400"
                    >
                      Use random ID
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Lock QR to a fixed clip ID
                    </span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingTarget(false)}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Send Form */}
          <form
            id="send-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="w-full"
          >
            <div className="mb-2.5">
              <textarea
                id="text-input"
                name="text"
                rows={4}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Edit Text here now..."
                className="w-full bg-white dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#3122DD] focus:border-transparent transition-all resize-y min-h-[84px]"
              />
            </div>

            {/* Destination line above Send */}
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400 mb-3 px-0.5">
              <span className="truncate">
                Sending to:{" "}
                <strong className="text-[#3122DD] dark:text-[#A5B4FC] font-semibold">
                  {username}/{activeClipId}
                </strong>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEEEFF] hover:bg-[#E0DEFF] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[#3122DD] dark:text-[#A5B4FC] font-medium transition-colors"
                  title="Paste from clipboard"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  Paste
                </button>
                <button
                  type="button"
                  onClick={handleClearInput}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-2xl bg-slate-100 hover:bg-red-50 dark:bg-zinc-800 dark:hover:bg-red-950/40 text-slate-600 hover:text-red-600 dark:text-zinc-300 dark:hover:text-red-400 font-medium transition-colors"
                  title="Clear text"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center min-w-0">
                <button
                  id="file-upload-toggle"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-zinc-300 hover:text-[#3122DD] dark:hover:text-[#A5B4FC] text-sm font-medium px-2.5 py-1.5 rounded-xl hover:bg-[#EEEEFF] dark:hover:bg-zinc-800 transition-colors"
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Attach file</span>
                </button>

                {selectedFile && (
                  <div
                    id="file-indicator"
                    className="flex items-center gap-1 ml-2 px-2 py-1 rounded-lg bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] text-xs max-w-[150px]"
                  >
                    <span className="truncate italic">
                      {selectedFile.name || "File selected"}
                    </span>
                    <button
                      id="remove-file"
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                      className="text-red-500 hover:text-red-700 ml-0.5 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  name="file"
                  id="file-input"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setSelectedFile(file);
                  }}
                />
              </div>

              <button
                id="unified-send-button"
                type="submit"
                disabled={sending}
                className="bg-[#3122DD] hover:bg-[#2518BC] disabled:opacity-60 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm shadow-[#3122DD]/25 focus:outline-none focus:ring-2 focus:ring-[#3122DD]/50 inline-flex items-center gap-2 transition-all active:scale-[0.98]"
              >
                <Send className="w-4 h-4" />
                {sendButtonLabel}
              </button>
            </div>
          </form>

          {/* Active File Upload Result Card */}
          {activeUploadBanner && (
            <div id="upload-result" className="mt-4 w-full animate-fade-slide">
              <div className="bg-[#F5F5FF] dark:bg-[#222334] border border-[#DEDCFF] dark:border-[#363858] rounded-xl p-3.5 text-center">
                <p className="text-[#3122DD] dark:text-[#A5B4FC] font-semibold text-sm mb-2">
                  ✅ File Uploaded!
                </p>
                <a
                  id="download-link"
                  href={
                    activeUploadBanner.downloadUrl ||
                    `${activeUploadBanner.url}?download=1`
                  }
                  download={activeUploadBanner.filename}
                  className="inline-flex items-center justify-center bg-[#3122DD] hover:bg-[#2518BC] text-white px-3.5 py-1.5 rounded-lg text-xs font-medium gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download File
                </a>
                <p
                  id="expire-timer"
                  className="text-xs text-slate-500 dark:text-zinc-400 mt-2"
                >
                  Expires in {formatCountdown(activeUploadBanner.timeLeft)}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal for viewing full text */}
      {fullModalText !== null && (
        <div
          id="text-modal"
          onClick={() => setFullModalText(null)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl w-full max-w-xl p-5 shadow-2xl max-h-[82vh] flex flex-col"
          >
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold text-[#14122B] dark:text-white">
                Full Content
              </h3>
              <button
                id="close-modal"
                type="button"
                onClick={() => setFullModalText(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#EEEEFF] dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre
              id="modal-text"
              className="flex-1 overflow-y-auto whitespace-pre-line break-words text-sm text-slate-800 dark:text-zinc-200 p-3.5 bg-[#F5F5FF] dark:bg-zinc-900 rounded-xl border border-[#DEDCFF] dark:border-zinc-800 font-sans"
            >
              {fullModalText}
            </pre>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(fullModalText);
                  showToast("Copied full text!", "success");
                }}
                className="px-4 py-2 rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Content
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for enlarged Image Preview */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl max-w-3xl w-full p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#14122B] dark:text-white truncate">
                {previewImage.filename}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewImage.downloadUrl}
                  download={previewImage.filename}
                  className="bg-[#3122DD] hover:bg-[#2518BC] text-white px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.filename}
              className="max-h-[70vh] w-auto mx-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Modal for AI Text Generation */}
      {aiModalOpen && (
        <div
          id="generate-modal"
          onClick={() => setAiModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl w-full max-w-xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-[#14122B] dark:text-white inline-flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#3122DD] dark:text-[#A5B4FC]" />
                AI Text Generation
              </h3>
              <button
                id="close-generate-modal"
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-[#EEEEFF] dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                Enter additional prompt
              </label>
              <textarea
                id="prompt-input"
                rows={2}
                value={aiPromptInput}
                onChange={(e) => setAiPromptInput(e.target.value)}
                placeholder="Enter additional instructions for AI..."
                className="w-full bg-[#F5F5FF] dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#3122DD]"
              />
              <div className="flex justify-end mt-2">
                <button
                  id="generate-button"
                  type="button"
                  disabled={aiLoading}
                  onClick={handleRunAiGenerate}
                  className="bg-[#3122DD] hover:bg-[#2518BC] disabled:opacity-60 text-white px-4 py-1.5 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#3122DD]/50 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? "Processing..." : "AI"}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                Generated Text:
              </label>
              <div className="relative">
                <div
                  id="markdown-preview"
                  className="prose-qry text-sm text-slate-800 dark:text-zinc-200 p-3.5 bg-[#F5F5FF] dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-800 rounded-xl min-h-[120px] max-h-[300px] overflow-y-auto pr-16"
                >
                  {aiLoading ? (
                    <p className="text-slate-400">Loading...</p>
                  ) : aiGeneratedText ===
                    "Error generating text. Please try again." ? (
                    <p className="text-red-500">
                      Error generating text. Please try again.
                    </p>
                  ) : renderedMarkdownHtml ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: renderedMarkdownHtml }}
                    />
                  ) : (
                    <p className="text-slate-400">No content to preview</p>
                  )}
                </div>

                {aiGeneratedText &&
                  aiGeneratedText !== "Loading..." &&
                  aiGeneratedText !==
                    "Error generating text. Please try again." && (
                    <button
                      id="copy-generated"
                      type="button"
                      onClick={handleCopyGenerated}
                      className="absolute top-2.5 right-2.5 bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-[#E0DEFF] dark:hover:bg-[#312F50] transition-colors"
                    >
                      {aiCopied ? "Copied!" : "Copy"}
                    </button>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
