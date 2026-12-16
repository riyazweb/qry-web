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
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Mail,
  Maximize2,
  Paperclip,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Terminal,
  Trash2,
  Wrench,
  WifiOff,
  X,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";
import {
  canPreviewInApp,
  FileViewerModal,
  type ViewableFile,
} from "@/components/FileViewerModal";
import { FileConverterModal } from "@/components/FileConverterModal";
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

function isPdfMimeOrName(mimeType?: string, filename?: string): boolean {
  return (
    mimeType?.toLowerCase() === "application/pdf" ||
    Boolean(filename && /\.pdf$/i.test(filename))
  );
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
    if (initialUsername) setRouteUsernameOverride(initialUsername);
    if (initialClipId) setRouteClipOverride(initialClipId);
  }, [initialUsername, initialClipId]);

  const username = routeUsernameOverride || targetUsername || "";
  const activeClipId = routeClipOverride || targetClipId || randomClipId;
  const effectiveFixedClipId = routeClipOverride || targetClipId;

  const [entriesData, setEntriesData] = useState<Record<string, string>>({});
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const [textInput, setTextInput] = useState(initialSharedText || "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sendButtonLabel, setSendButtonLabel] = useState("Send");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingTarget, setEditingTarget] = useState(false);
  const [draftUsername, setDraftUsername] = useState("");
  const [draftClipId, setDraftClipId] = useState("");

  const [copiedUser, setCopiedUser] = useState(false);
  const [copiedIdMap, setCopiedIdMap] = useState<Record<string, string>>({});

  // Full text / File Viewer / Converter modals
  const [fullModalText, setFullModalText] = useState<string | null>(null);
  const [viewingFile, setViewingFile] = useState<ViewableFile | null>(null);
  const [converterOpen, setConverterOpen] = useState(false);
  const [converterTab, setConverterTab] = useState<
    "img-to-pdf" | "pdf-to-img" | "text-to-pdf" | "compress" | "mail"
  >("img-to-pdf");
  const [converterPdfSource, setConverterPdfSource] = useState<{
    url: string;
    filename: string;
  } | null>(null);
  const [converterMailBody, setConverterMailBody] = useState("");

  // AI generation modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiOriginalText, setAiOriginalText] = useState("");
  const [aiPromptInput, setAiPromptInput] = useState("");
  const [aiGeneratedText, setAiGeneratedText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiCopied, setAiCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
      setIsOffline(!navigator.onLine);
      const onOnline = () => setIsOffline(false);
      const onOffline = () => setIsOffline(true);
      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);
      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
      };
    }
  }, [setBaseUrl]);

  useEffect(() => {
    if (initialSharedText) setTextInput(initialSharedText);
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
      setFetchError(null);
      setLoadingRecent(false);
      return;
    }
    try {
      const resp = await fetch(`/data/${encodeURIComponent(username)}`, {
        cache: "no-store",
      });
      if (!resp.ok) {
        setFetchError(`Failed to load clips (HTTP ${resp.status}).`);
        return;
      }
      const data = (await resp.json()) as Record<string, string>;
      setEntriesData(data);
      setFetchError(null);
    } catch {
      setFetchError("Could not reach the QryBoard server.");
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
        setAiModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
    if (!username) return;
    try {
      await navigator.clipboard.writeText(username);
      setCopiedUser(true);
      setTimeout(() => setCopiedUser(false), 1500);
    } catch {
      showToast("Failed to copy username.", "error");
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
      showToast("Enter a username for the Direct Target.", "error");
      return;
    }
    if (!cleanClip) {
      showToast("Enter a fixed Clip ID for the Direct Target.", "error");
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
        showToast("Clipboard is empty.", "info");
        return;
      }
      setTextInput((prev) => (prev ? `${prev}\n${clip}` : clip));
    } catch {
      showToast("Clipboard read blocked by browser permissions.", "error");
    }
  };

  const handleClearInput = () => {
    setTextInput("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadFileToBoard = useCallback(
    async (file: File, caption?: string) => {
      if (!username) {
        openUsernamePrompt();
        showToast("Select a username first.", "info");
        return;
      }
      if (file.size > 4.5 * 1024 * 1024) {
        showToast("File exceeds 4.5 MB limit.", "error");
        return;
      }
      setSending(true);
      setSendButtonLabel("Uploading...");
      try {
        const formData = new FormData();
        formData.append("file", file);
        if (caption?.trim()) {
          formData.append("text", caption.trim());
        }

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
          showToast("File uploaded.", "success");
          fetchRecent();
        }
      } catch {
        showToast("Upload failed. Check connection and retry.", "error");
      } finally {
        setSending(false);
        setSendButtonLabel("Send");
      }
    },
    [
      username,
      effectiveFixedClipId,
      activeClipId,
      openUsernamePrompt,
      showToast,
      fetchRecent,
    ]
  );

  const sendTextToBoard = useCallback(
    async (textToSend: string) => {
      if (!username) {
        openUsernamePrompt();
        showToast("Select a username first.", "info");
        return;
      }
      if (!textToSend.trim()) {
        showToast("Enter or paste text before sending.", "error");
        return;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        showToast("Offline. Reconnect to send.", "error");
        addHistoryRecord({
          username,
          clipId: activeClipId,
          text: textToSend,
          status: "failed",
          errorMessage: "No internet connection.",
        });
        return;
      }

      setSending(true);
      setSendButtonLabel("Sending...");

      try {
        const formData = new FormData();
        formData.append("text", textToSend);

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
          const errMsg = `Server error (HTTP ${res.status}). Retry sending.`;
          addHistoryRecord({
            username,
            clipId: activeClipId,
            text: textToSend,
            status: "failed",
            errorMessage: errMsg,
          });
          showToast(errMsg, "error");
          return;
        }

        addHistoryRecord({
          username,
          clipId: activeClipId,
          text: textToSend,
          status: "sent",
        });
        setTextInput("");
        if (!effectiveFixedClipId) {
          regenerateRandomClipId();
        }
        showToast("Sent to clipboard.", "success");
        fetchRecent();
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : "Network error while sending.";
        addHistoryRecord({
          username,
          clipId: activeClipId,
          text: textToSend,
          status: "failed",
          errorMessage: errMsg,
        });
        showToast("Send failed. Check connection and retry.", "error");
      } finally {
        setSending(false);
        setSendButtonLabel("Send");
      }
    },
    [
      username,
      activeClipId,
      effectiveFixedClipId,
      openUsernamePrompt,
      showToast,
      addHistoryRecord,
      regenerateRandomClipId,
      fetchRecent,
    ]
  );

  const handleSend = async () => {
    if (selectedFile) {
      await uploadFileToBoard(selectedFile, textInput);
      return;
    }
    await sendTextToBoard(textInput);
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
    if (!window.confirm("Clear all entries on this board?")) return;
    await fetch(`/clear/${encodeURIComponent(username)}`, {
      method: "DELETE",
    });
    fetchRecent();
  };

  const handleCopyTextEntry = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdMap((prev) => ({ ...prev, [id]: "Copied" }));
      setTimeout(() => {
        setCopiedIdMap((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
      }, 1500);
    } catch {
      showToast("Failed to copy text.", "error");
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
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Image Copied" }));
      } else {
        const absoluteUrl = `${window.location.origin}${url}`;
        await navigator.clipboard.writeText(absoluteUrl);
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Link Copied" }));
      }
    } catch {
      try {
        await navigator.clipboard.writeText(`${window.location.origin}${url}`);
        setCopiedIdMap((prev) => ({ ...prev, [id]: "Link Copied" }));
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
    setAiError(null);
    setAiCopied(false);
    setAiModalOpen(true);
  };

  const handleRunAiGenerate = async () => {
    const additional = aiPromptInput.trim();
    const combinedPrompt = additional
      ? `${additional}: ${aiOriginalText}`
      : aiOriginalText;

    setAiLoading(true);
    setAiError(null);
    setAiGeneratedText("");
    try {
      let output = "";
      if (combinedPrompt.length < 1500) {
        const res = await fetch(
          `/generate/${encodeURIComponent(combinedPrompt)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        output = await res.text();
      } else {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: combinedPrompt }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { text?: string };
        output = json.text || "";
      }
      setAiGeneratedText(output);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate text.";
      setAiError(`Generation failed (${msg}). Check connection and retry.`);
    } finally {
      setAiLoading(false);
    }
  };

  const renderedMarkdownHtml = useMemo(() => {
    if (!aiGeneratedText) return "";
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
      showToast("Failed to copy generated text.", "error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Offline Banner */}
      {isOffline && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-[13px]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <WifiOff className="w-4 h-4 shrink-0" />
            Offline — new clips cannot be sent or refreshed until reconnected.
          </span>
        </div>
      )}

      {/* First-visit rounded guide strip */}
      {hydrated && !hasSeenHowToUse && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#171717] shadow-xs">
          <p className="text-[13px] text-[#0A0A0A] dark:text-[#EDEDED]">
            Scan the QR code from QryBoard mobile or lock a{" "}
            <span className="font-medium">Direct Target</span> to send text,
            images, and PDFs.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/how-to-use"
              className="px-3.5 min-h-[36px] inline-flex items-center rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-medium transition-colors"
            >
              Animated Guide
            </Link>
            <button
              type="button"
              onClick={markHowToUseSeen}
              className="px-3 min-h-[36px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#0A0A0A] text-[#525252] dark:text-[#A3A3A3] text-[13px] font-medium transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Rounded Two-Pane Board (matching screenshot rounded-2xl style) */}
      <div className="bg-white dark:bg-[#111115] border border-[#DEDCFF] dark:border-[#262626] rounded-2xl shadow-sm grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#DEDCFF] dark:divide-[#262626] overflow-hidden min-h-[560px]">
        {/* Left Pane: Recent */}
        <section className="p-4 sm:p-6 flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-[17px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
                Recent
              </h2>
              <span className="text-[12px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] border border-[#DEDCFF] dark:border-[#363858]">
                {orderedEntries.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={fetchRecent}
                aria-label="Refresh clips"
                title="Refresh clips"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#525252] dark:text-[#A3A3A3] hover:text-[#3122DD] hover:bg-[#F5F5FF] dark:hover:bg-[#1C1C24] transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                id="clear-all"
                type="button"
                onClick={handleClearAll}
                className="px-2.5 min-h-[36px] rounded-xl text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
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
              <div className="space-y-3">
                {[1, 2].map((row) => (
                  <div
                    key={row}
                    className="p-4 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] space-y-2.5"
                  >
                    <div className="h-3 w-20 rounded bg-[#E8E7FF] dark:bg-[#262626]" />
                    <div className="h-12 w-full rounded-lg bg-white dark:bg-[#0A0A0A]" />
                    <div className="h-3 w-32 rounded bg-[#E8E7FF] dark:bg-[#262626]" />
                  </div>
                ))}
              </div>
            ) : fetchError ? (
              <div className="p-6 text-center rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] space-y-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mx-auto" />
                <p className="text-[13px] font-medium">{fetchError}</p>
                <button
                  type="button"
                  onClick={fetchRecent}
                  className="px-3.5 min-h-[36px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-medium transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : orderedEntries.length === 0 ? (
              <div className="py-14 px-4 text-center rounded-xl border border-dashed border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D]">
                <p className="text-[14px] font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
                  No data yet.
                </p>
                <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-1">
                  {username
                    ? "Send text, images, or PDFs on the right, or scan the QR code."
                    : "Select a username to load its clipboard."}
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
                  const isPdf = isPdfMimeOrName(
                    fileData.mimeType,
                    fileData.filename
                  );
                  const previewable = canPreviewInApp(
                    fileData.mimeType,
                    fileData.filename
                  );
                  const downloadHref =
                    fileData.downloadUrl || `${fileData.url}?download=1`;
                  const copyLabel =
                    copiedIdMap[id] || (isImage ? "Copy Image" : "Copy Link");

                  const viewable: ViewableFile = {
                    url: fileData.url,
                    downloadUrl: downloadHref,
                    filename: fileData.filename,
                    mimeType: fileData.mimeType || "application/octet-stream",
                    size: fileData.size,
                  };

                  return (
                    <div
                      key={id}
                      className="rounded-xl p-3.5 border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-[#3122DD]/10 text-[#3122DD] dark:bg-[#3122DD]/30 dark:text-[#A5B4FC]">
                            {id}
                          </span>
                          <span className="font-mono text-[12px] text-[#525252] dark:text-[#A3A3A3] truncate">
                            {fileData.filename}
                          </span>
                        </div>
                        {timeLeft !== null ? (
                          <span className="font-mono tabular-nums text-[12px] text-amber-700 dark:text-amber-300">
                            Expires in {formatCountdown(timeLeft)}
                          </span>
                        ) : (
                          <span className="font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#8F8F8F]">
                            {formatFileSize(fileData.size)}
                          </span>
                        )}
                      </div>

                      {isImage ? (
                        <div className="rounded-xl p-2 border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] space-y-2">
                          <button
                            type="button"
                            onClick={() => setViewingFile(viewable)}
                            aria-label={`View ${fileData.filename}`}
                            className="block w-full overflow-hidden rounded-lg bg-[#FAFAFA] dark:bg-[#141418]"
                          >
                            <img
                              src={fileData.url}
                              alt={fileData.filename}
                              className="w-full max-h-52 object-contain mx-auto"
                            />
                          </button>
                          <div className="flex items-center justify-between gap-2 px-1">
                            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#525252] dark:text-[#A3A3A3] min-w-0">
                              <ImageIcon className="w-3.5 h-3.5 text-[#3122DD] dark:text-[#A5B4FC] shrink-0" />
                              <span className="truncate font-mono">
                                {fileData.filename}
                              </span>
                            </span>
                            <a
                              href={downloadHref}
                              download={fileData.filename}
                              className="shrink-0 inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[12px] font-semibold transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl p-3 border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A]">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {fileData.mimeType?.includes("zip") ||
                            fileData.mimeType?.includes("archive") ? (
                              <FileArchive className="w-5 h-5 text-[#3122DD] dark:text-[#A5B4FC] shrink-0" />
                            ) : (
                              <FileText className="w-5 h-5 text-[#3122DD] dark:text-[#A5B4FC] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED] truncate">
                                {fileData.filename}
                              </p>
                              <p className="text-[11px] font-mono tabular-nums text-[#737373] dark:text-[#8F8F8F] truncate">
                                {formatFileSize(fileData.size)} ·{" "}
                                {fileData.mimeType || "application/octet-stream"}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {previewable && (
                              <button
                                type="button"
                                onClick={() => setViewingFile(viewable)}
                                className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] text-[#3122DD] dark:text-[#A5B4FC] text-[12px] font-semibold hover:border-[#3122DD] transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                {isPdf ? "View PDF" : "View"}
                              </button>
                            )}
                            <a
                              href={downloadHref}
                              download={fileData.filename}
                              className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[12px] font-semibold transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </a>
                          </div>
                        </div>
                      )}

                      {fileData.text && (
                        <p className="text-[13px] text-[#0A0A0A] dark:text-[#EDEDED] bg-white dark:bg-[#0A0A0A] rounded-xl px-3 py-2 border border-[#DEDCFF]/80 dark:border-[#262626] whitespace-pre-wrap break-words">
                          {fileData.text}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
                          className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#3122DD] dark:text-[#A5B4FC] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copyLabel}
                        </button>

                        {isPdf && (
                          <button
                            type="button"
                            onClick={() => {
                              setConverterPdfSource({
                                url: fileData.url,
                                filename: fileData.filename,
                              });
                              setConverterTab("pdf-to-img");
                              setConverterOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:text-[#3122DD] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            PDF → Images
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(id, true)}
                          className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 ml-auto transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                }

                const urls = extractUrls(rawValue);
                const hasUrls = urls.length > 0;
                const isLongText = rawValue.length > 80;
                const copyLabel = copiedIdMap[id] || "Copy";

                return (
                  <div
                    key={id}
                    className="rounded-xl p-3.5 border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[12px] font-semibold text-[#3122DD] dark:text-[#A5B4FC]">
                        {id}
                      </span>
                    </div>

                    <div className="preview-text text-[14px] text-[#0A0A0A] dark:text-[#EDEDED] bg-white dark:bg-[#111115] p-2.5 rounded-xl border border-[#DEDCFF]/70 dark:border-[#262626]">
                      {rawValue}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleCopyTextEntry(id, rawValue)}
                        className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#3122DD] dark:text-[#A5B4FC] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copyLabel}
                      </button>

                      {isLongText && (
                        <button
                          type="button"
                          onClick={() => setFullModalText(rawValue)}
                          className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          View Full
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openAiModal(rawValue)}
                        className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        AI
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConverterMailBody(rawValue);
                          setConverterTab("mail");
                          setConverterOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:text-[#3122DD] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Mail
                      </button>

                      {hasUrls && (
                        <button
                          type="button"
                          onClick={() => window.open(urls[0], "_blank")}
                          className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-[#3122DD] dark:text-[#A5B4FC] hover:bg-white dark:hover:bg-[#111115] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Link
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(id, false)}
                        className="inline-flex items-center gap-1 px-2 min-h-[32px] rounded-lg text-[12px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 ml-auto transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Pane: QR + Direct Target + Compose Form */}
        <section className="p-4 sm:p-6 flex flex-col items-center bg-white dark:bg-[#111115]">
          <div className="flex items-center gap-2 mb-1">
            <img
              src="/qry-logo.png"
              alt="QryBoard logo"
              className="w-7 h-7 rounded-full"
            />
            <h1 className="text-[20px] font-bold text-[#0A0A0A] dark:text-[#EDEDED] tracking-tight">
              QR Clipboard
            </h1>
          </div>

          <div className="flex items-center gap-1.5 mb-4">
            <button
              type="button"
              onClick={openUsernamePrompt}
              className="px-2 min-h-[32px] rounded-xl font-mono text-[16px] font-bold text-[#3122DD] dark:text-[#A5B4FC] hover:bg-[#F5F5FF] dark:hover:bg-[#17171D] transition-colors"
            >
              {username || "Select username"}
            </button>
            {username && (
              <button
                type="button"
                onClick={handleCopyUsername}
                aria-label="Copy username"
                title="Copy username"
                className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-[#525252] dark:text-[#A3A3A3] hover:text-[#3122DD] hover:bg-[#F5F5FF] dark:hover:bg-[#17171D] transition-colors"
              >
                {copiedUser ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Pure-Black Scannable QR Code in Rounded Frame */}
          <div className="p-3 bg-white rounded-2xl border border-[#DEDCFF] shadow-xs mb-4">
            {!username ? (
              <button
                type="button"
                onClick={openUsernamePrompt}
                className="w-36 h-36 rounded-xl bg-[#F5F5FF] hover:bg-[#EEEEFF] flex items-center justify-center text-[13px] font-medium text-[#3122DD] px-3 text-center transition-colors"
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
              <div
                aria-label="Generating QR code"
                className="w-36 h-36 rounded-xl bg-[#F5F5FF] flex items-center justify-center text-[12px] text-[#525252]"
              >
                Generating QR…
              </div>
            )}
          </div>

          {/* Direct Target Bar */}
          <div className="w-full mb-3">
            {!editingTarget ? (
              <div className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold shrink-0 ${
                      effectiveFixedClipId
                        ? "bg-[#3122DD] text-white"
                        : "border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-[#525252] dark:text-[#A3A3A3]"
                    }`}
                  >
                    {effectiveFixedClipId ? "Fixed" : "Auto ID"}
                  </span>
                  <span className="font-mono text-[12px] text-[#0A0A0A] dark:text-[#EDEDED] truncate">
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
                  className="inline-flex items-center gap-1.5 px-2.5 min-h-[32px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] hover:border-[#3122DD] text-[12px] font-semibold text-[#3122DD] dark:text-[#A5B4FC] transition-colors shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {effectiveFixedClipId ? "Change" : "Set"}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSaveDirectTarget}
                className="w-full p-3 rounded-xl border border-[#3122DD] bg-[#F8F8FF] dark:bg-[#17171D] space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="direct-target-username"
                      className="block text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1"
                    >
                      Username
                    </label>
                    <input
                      id="direct-target-username"
                      type="text"
                      value={draftUsername}
                      onChange={(e) => setDraftUsername(e.target.value)}
                      placeholder="username"
                      className="w-full px-2.5 py-1.5 min-h-[36px] text-base sm:text-[13px] font-mono rounded-xl bg-white dark:bg-[#0A0A0A] border border-[#DEDCFF] dark:border-[#262626]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="direct-target-clipid"
                      className="block text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1"
                    >
                      Fixed Clip ID
                    </label>
                    <input
                      id="direct-target-clipid"
                      type="text"
                      value={draftClipId}
                      onChange={(e) => setDraftClipId(e.target.value)}
                      placeholder="fixed-clip-id"
                      className="w-full px-2.5 py-1.5 min-h-[36px] text-base sm:text-[13px] font-mono rounded-xl bg-white dark:bg-[#0A0A0A] border border-[#DEDCFF] dark:border-[#262626]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  {effectiveFixedClipId ? (
                    <button
                      type="button"
                      onClick={handleResetToRandomClip}
                      className="text-[12px] font-medium text-[#525252] hover:text-[#3122DD] dark:text-[#A3A3A3] min-h-[32px]"
                    >
                      Use random ID
                    </button>
                  ) : (
                    <span className="text-[12px] text-[#737373]">
                      Lock QR to a fixed clip ID
                    </span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingTarget(false)}
                      className="px-2.5 min-h-[32px] rounded-xl text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 min-h-[32px] rounded-xl text-[12px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Compose Form */}
          <form
            id="send-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="w-full space-y-2.5"
          >
            <div>
              <label
                htmlFor="text-input"
                className="block text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1"
              >
                Text or file caption
              </label>
              <textarea
                id="text-input"
                name="text"
                rows={4}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Edit Text here now..."
                className="w-full bg-white dark:bg-[#0A0A0A] border border-[#DEDCFF] dark:border-[#262626] rounded-xl px-3.5 py-2.5 text-base sm:text-[14px] text-[#0A0A0A] dark:text-[#EDEDED] placeholder:text-[#737373] dark:placeholder:text-[#8F8F8F] resize-y min-h-[92px]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[12px] text-[#525252] dark:text-[#A3A3A3]">
              <span className="truncate font-mono">
                Sending to:{" "}
                <strong className="text-[#3122DD] dark:text-[#A5B4FC]">
                  {username ? `${username}/${activeClipId}` : "no user selected"}
                </strong>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] text-[#3122DD] dark:text-[#A5B4FC] text-[12px] font-medium transition-colors"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  Paste
                </button>
                <button
                  type="button"
                  onClick={handleClearInput}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-xl border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#17171D] text-[#525252] dark:text-[#A3A3A3] text-[12px] font-medium transition-colors"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <button
                  id="file-upload-toggle"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#17171D] hover:bg-[#F5F5FF] dark:hover:bg-[#262626] text-[13px] font-medium text-[#0A0A0A] dark:text-[#EDEDED] transition-colors"
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Attach file</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConverterPdfSource(null);
                    setConverterMailBody(textInput);
                    setConverterTab("img-to-pdf");
                    setConverterOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] hover:border-[#3122DD] text-[13px] font-medium text-[#3122DD] dark:text-[#A5B4FC] transition-colors"
                >
                  <Wrench className="w-4 h-4" />
                  <span>Convert / Mail</span>
                </button>

                {selectedFile && (
                  <div
                    id="file-indicator"
                    className="flex items-center gap-1.5 px-2.5 min-h-[32px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] text-[12px] font-mono max-w-[160px]"
                  >
                    <span className="truncate">{selectedFile.name}</span>
                    <button
                      id="remove-file"
                      type="button"
                      aria-label="Remove selected file"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      }}
                      className="text-red-600 dark:text-red-400 shrink-0"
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
                  aria-label="Attach file"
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
                className="bg-[#3122DD] hover:bg-[#2518BC] dark:bg-[#4F46E5] dark:hover:bg-[#4338CA] disabled:opacity-60 text-white px-5 min-h-[44px] rounded-xl font-semibold text-[14px] inline-flex items-center gap-2 transition-colors ml-auto"
              >
                <Send className="w-4 h-4" />
                {sendButtonLabel}
              </button>
            </div>
          </form>

          {/* Active Temporary File Upload Banner */}
          {activeUploadBanner && (
            <div
              id="upload-result"
              className="mt-4 w-full p-3.5 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  File Uploaded
                </p>
                <p
                  id="expire-timer"
                  className="text-[12px] font-mono tabular-nums text-[#525252] dark:text-[#A3A3A3] mt-0.5"
                >
                  Expires in {formatCountdown(activeUploadBanner.timeLeft)}
                </p>
              </div>
              <a
                id="download-link"
                href={
                  activeUploadBanner.downloadUrl ||
                  `${activeUploadBanner.url}?download=1`
                }
                download={activeUploadBanner.filename}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[12px] font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download File
              </a>
            </div>
          )}
        </section>
      </div>

      {/* Modal for Full Text */}
      {fullModalText !== null && (
        <div
          id="text-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="full-content-title"
          onClick={() => setFullModalText(null)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#DEDCFF] dark:border-[#262626] rounded-2xl w-full max-w-xl p-5 shadow-xl max-h-[82vh] flex flex-col"
          >
            <div className="flex justify-between items-center mb-3">
              <h3
                id="full-content-title"
                className="text-[16px] font-semibold"
              >
                Full Content
              </h3>
              <button
                id="close-modal"
                type="button"
                aria-label="Close full content"
                onClick={() => setFullModalText(null)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#525252] dark:text-[#A3A3A3] hover:bg-[#F5F5FF] dark:hover:bg-[#262626]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre
              id="modal-text"
              className="flex-1 overflow-y-auto whitespace-pre-line break-words text-[14px] p-3.5 bg-[#F8F8FF] dark:bg-[#0A0A0A] rounded-xl border border-[#DEDCFF] dark:border-[#262626] font-sans"
            >
              {fullModalText}
            </pre>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(fullModalText);
                  showToast("Copied full text.", "success");
                }}
                className="px-4 min-h-[38px] rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Content
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App File & PDF Viewer Modal */}
      <FileViewerModal
        file={viewingFile}
        onClose={() => setViewingFile(null)}
        onConvertPdfToImages={(f) => {
          setViewingFile(null);
          setConverterPdfSource({ url: f.url, filename: f.filename });
          setConverterTab("pdf-to-img");
          setConverterOpen(true);
        }}
        onCopySuccess={(msg) => showToast(msg, "success")}
      />

      {/* Inbuilt File Converters & Mail Modal */}
      <FileConverterModal
        open={converterOpen}
        initialTab={converterTab}
        initialPdfSource={converterPdfSource}
        initialMailBody={converterMailBody}
        username={username}
        onClose={() => setConverterOpen(false)}
        onSendFileToBoard={uploadFileToBoard}
        onSendTextToBoard={sendTextToBoard}
        onNotify={showToast}
      />

      {/* Modal for AI Text Generation */}
      {aiModalOpen && (
        <div
          id="generate-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-modal-title"
          onClick={() => setAiModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#DEDCFF] dark:border-[#262626] rounded-2xl w-full max-w-xl p-5 shadow-xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-4">
              <h3
                id="ai-modal-title"
                className="text-[16px] font-semibold inline-flex items-center gap-2"
              >
                <Terminal className="w-4 h-4 text-[#3122DD] dark:text-[#A5B4FC]" />
                AI Text Generation
              </h3>
              <button
                id="close-generate-modal"
                type="button"
                aria-label="Close AI text generation"
                onClick={() => setAiModalOpen(false)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#525252] dark:text-[#A3A3A3] hover:bg-[#F5F5FF] dark:hover:bg-[#262626]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-4">
              <label
                htmlFor="prompt-input"
                className="block text-[13px] font-medium mb-1.5"
              >
                Additional instruction
              </label>
              <textarea
                id="prompt-input"
                rows={2}
                value={aiPromptInput}
                onChange={(e) => setAiPromptInput(e.target.value)}
                placeholder="e.g. Summarize in bullet points, extract links, format as JSON"
                className="w-full bg-[#F8F8FF] dark:bg-[#0A0A0A] border border-[#DEDCFF] dark:border-[#262626] rounded-xl px-3 py-2 text-base sm:text-[14px]"
              />
              <div className="flex justify-end mt-2">
                <button
                  id="generate-button"
                  type="button"
                  disabled={aiLoading}
                  onClick={handleRunAiGenerate}
                  className="bg-[#3122DD] hover:bg-[#2518BC] disabled:opacity-60 text-white px-4 min-h-[38px] rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  {aiLoading ? "Generating..." : "Generate Text"}
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[13px] font-medium">
                  Generated output
                </span>
                {aiGeneratedText && !aiLoading && !aiError && (
                  <button
                    id="copy-generated"
                    type="button"
                    onClick={handleCopyGenerated}
                    className="px-2.5 min-h-[30px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#0A0A0A] text-[12px] font-medium text-[#3122DD] dark:text-[#A5B4FC]"
                  >
                    {aiCopied ? "Copied" : "Copy"}
                  </button>
                )}
              </div>

              <div
                id="markdown-preview"
                className="prose-qry text-[14px] p-3.5 bg-[#F8F8FF] dark:bg-[#0A0A0A] border border-[#DEDCFF] dark:border-[#262626] rounded-xl min-h-[120px] max-h-[300px] overflow-y-auto"
              >
                {aiLoading ? (
                  <div className="space-y-2">
                    <div className="h-3.5 w-2/3 rounded bg-[#E5E5E5] dark:bg-[#262626]" />
                    <div className="h-3.5 w-full rounded bg-[#E5E5E5] dark:bg-[#262626]" />
                    <div className="h-3.5 w-4/5 rounded bg-[#E5E5E5] dark:bg-[#262626]" />
                  </div>
                ) : aiError ? (
                  <div className="space-y-2">
                    <p className="text-[13px] text-red-600 dark:text-red-400">
                      {aiError}
                    </p>
                    <button
                      type="button"
                      onClick={handleRunAiGenerate}
                      className="px-3 min-h-[32px] rounded-xl bg-[#3122DD] text-white text-[12px] font-semibold"
                    >
                      Retry
                    </button>
                  </div>
                ) : renderedMarkdownHtml ? (
                  <div
                    dangerouslySetInnerHTML={{ __html: renderedMarkdownHtml }}
                  />
                ) : (
                  <p className="text-[#737373] text-[13px]">
                    Enter an optional instruction and click Generate Text.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
