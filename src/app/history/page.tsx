"use client";

import React, { useState } from "react";
import {
  Copy,
  History as HistoryIcon,
  RotateCw,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const {
    history,
    addHistoryRecord,
    deleteHistoryRecord,
    clearHistory,
    showToast,
  } = useQryBoard();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied to clipboard!", "success");
    } catch {
      showToast("Failed to copy text", "error");
    }
  };

  const handleResend = async (
    id: string,
    username: string,
    clipId: string,
    text: string
  ) => {
    setResendingId(id);
    try {
      const formData = new FormData();
      formData.append("text", text);
      const res = await fetch(
        `/post/${encodeURIComponent(username)}/${encodeURIComponent(clipId)}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!res.ok) {
        const errMsg = `Server error (HTTP ${res.status}). Please try again.`;
        addHistoryRecord({
          username,
          clipId,
          text,
          status: "failed",
          errorMessage: errMsg,
        });
        showToast(errMsg, "error");
        return;
      }

      addHistoryRecord({
        username,
        clipId,
        text,
        status: "sent",
      });
      showToast("✅ Sent!", "success");
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Network error while resending.";
      addHistoryRecord({
        username,
        clipId,
        text,
        status: "failed",
        errorMessage: errMsg,
      });
      showToast(errMsg, "error");
    } finally {
      setResendingId(null);
    }
  };

  return (
    <div className="space-y-5 animate-fade-slide">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center">
            <HistoryIcon className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-[#14122B] dark:text-white">
            History
          </h1>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="px-3.5 py-1.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center mx-auto mb-3">
            <HistoryIcon className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-[#14122B] dark:text-white">
            No sends yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1.5">
            Every text you send from Home will appear here so you can copy or
            resend it anytime.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl p-4 shadow-xs hover:border-[#3122DD]/40 transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  {item.status === "sent" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <CheckCircle2 className="w-3 h-3" />
                      Sent
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                      <AlertCircle className="w-3 h-3" />
                      Failed
                    </span>
                  )}
                  <span className="text-xs font-mono text-[#3122DD] dark:text-[#A5B4FC] font-medium">
                    → {item.username}/{item.clipId}
                  </span>
                </div>
                <span className="text-xs text-slate-400 dark:text-zinc-500">
                  {formatTimestamp(item.timestamp)}
                </span>
              </div>

              <p className="text-sm text-slate-800 dark:text-zinc-200 bg-[#F5F5FF] dark:bg-zinc-900/70 border border-[#DEDCFF]/70 dark:border-zinc-800 rounded-xl p-3 whitespace-pre-wrap break-words">
                {item.text}
              </p>

              {item.status === "failed" && item.errorMessage && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                  {item.errorMessage}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => handleCopy(item.text)}
                  title="Copy"
                  aria-label="Copy"
                  className="p-2 rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-[#EEEEFF] dark:hover:bg-zinc-800 hover:text-[#3122DD] dark:hover:text-[#A5B4FC] transition-colors inline-flex items-center gap-1.5 text-xs font-medium"
                >
                  <Copy className="w-4 h-4" />
                  Copy
                </button>
                <button
                  type="button"
                  disabled={resendingId === item.id}
                  onClick={() =>
                    handleResend(
                      item.id,
                      item.username,
                      item.clipId,
                      item.text
                    )
                  }
                  title="Resend"
                  aria-label="Resend"
                  className="p-2 rounded-xl text-[#3122DD] dark:text-[#A5B4FC] bg-[#EEEEFF] hover:bg-[#E0DEFF] dark:bg-[#25243B] dark:hover:bg-[#312F50] transition-colors inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  <RotateCw
                    className={`w-4 h-4 ${
                      resendingId === item.id ? "animate-spin" : ""
                    }`}
                  />
                  Resend
                </button>
                <button
                  type="button"
                  onClick={() => deleteHistoryRecord(item.id)}
                  title="Delete"
                  aria-label="Delete"
                  className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmClearOpen && (
        <div
          onClick={() => setConfirmClearOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-[#14122B] dark:text-white">
              Clear all history?
            </h3>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1.5">
              This will permanently remove all saved send records.
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearHistory();
                  setConfirmClearOpen(false);
                  showToast("History cleared", "info");
                }}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
