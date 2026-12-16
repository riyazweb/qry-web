"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  History as HistoryIcon,
  RotateCw,
  Trash2,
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
      showToast("Copied to clipboard.", "success");
    } catch {
      showToast("Failed to copy text.", "error");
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
        const errMsg = `Server error (HTTP ${res.status}). Retry sending.`;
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
      showToast("Sent to clipboard.", "success");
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-[20px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
            History
          </h1>
          <span className="text-[12px] font-mono tabular-nums px-1.5 py-0.5 rounded border border-[#E5E5E5] dark:border-[#262626] text-[#525252] dark:text-[#A3A3A3]">
            {history.length}
          </span>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="px-3 min-h-[36px] rounded-md text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            Clear All
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg p-10 text-center bg-white dark:bg-[#0A0A0A]">
          <HistoryIcon className="w-6 h-6 text-[#737373] dark:text-[#8F8F8F] mx-auto mb-2.5" />
          <h2 className="text-[15px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
            No sends yet
          </h2>
          <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] max-w-md mx-auto mt-1">
            Every text you send from Home will appear here so you can copy or
            resend it anytime.
          </p>
        </div>
      ) : (
        <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
          {history.map((item) => (
            <div key={item.id} className="p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.status === "sent" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[12px] font-medium border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      Sent
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[12px] font-medium border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">
                      <AlertCircle className="w-3 h-3" />
                      Failed
                    </span>
                  )}
                  <span className="text-[12px] font-mono text-[#3122DD] dark:text-[#A5B4FC] font-medium">
                    → {item.username}/{item.clipId}
                  </span>
                </div>
                <span className="text-[12px] tabular-nums text-[#737373] dark:text-[#8F8F8F]">
                  {formatTimestamp(item.timestamp)}
                </span>
              </div>

              <p className="text-[14px] text-[#0A0A0A] dark:text-[#EDEDED] whitespace-pre-wrap break-words">
                {item.text}
              </p>

              {item.status === "failed" && item.errorMessage && (
                <p className="text-[12px] text-red-600 dark:text-red-400">
                  {item.errorMessage}
                </p>
              )}

              <div className="flex items-center justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(item.text)}
                  className="px-2.5 min-h-[34px] rounded-md text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors inline-flex items-center gap-1.5 text-[12px] font-medium"
                >
                  <Copy className="w-3.5 h-3.5" />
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
                  className="px-2.5 min-h-[34px] rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] hover:border-[#3122DD] text-[#3122DD] dark:text-[#A5B4FC] transition-colors inline-flex items-center gap-1.5 text-[12px] font-medium disabled:opacity-60"
                >
                  <RotateCw
                    className={`w-3.5 h-3.5 ${
                      resendingId === item.id ? "animate-spin" : ""
                    }`}
                  />
                  Resend
                </button>
                <button
                  type="button"
                  onClick={() => deleteHistoryRecord(item.id)}
                  aria-label="Delete history record"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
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
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          onClick={() => setConfirmClearOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] rounded-lg w-full max-w-sm p-5 shadow-xl"
          >
            <h3
              id="clear-history-title"
              className="text-[16px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]"
            >
              Clear all history?
            </h3>
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-1.5">
              This will permanently remove all saved send records.
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3.5 min-h-[38px] rounded-md text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#262626]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearHistory();
                  setConfirmClearOpen(false);
                  showToast("History cleared.", "info");
                }}
                className="px-4 min-h-[38px] rounded-md text-[13px] font-semibold bg-red-600 hover:bg-red-700 text-white"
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
