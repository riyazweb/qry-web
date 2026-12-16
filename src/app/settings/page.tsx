"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, HelpCircle, Info, Moon, Puzzle, Trash2 } from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";

export default function SettingsPage() {
  const { darkMode, setDarkMode, clearHistory, showToast } = useQryBoard();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-[20px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
        Settings
      </h1>

      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
        <div className="px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Moon className="w-4 h-4 text-[#525252] dark:text-[#A3A3A3] shrink-0" />
            <div>
              <h2 className="font-medium text-[#0A0A0A] dark:text-[#EDEDED] text-[14px]">
                Dark Mode
              </h2>
              <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3]">
                Switch between light and dark theme
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            aria-label="Dark Mode"
            onClick={() => setDarkMode(!darkMode)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              darkMode ? "bg-[#3122DD]" : "bg-[#D4D4D4] dark:bg-[#404040]"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                darkMode ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="w-full px-4 py-3.5 min-h-[52px] flex items-center justify-between gap-4 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
            <div>
              <h2 className="font-medium text-[#0A0A0A] dark:text-[#EDEDED] text-[14px]">
                Clear History
              </h2>
              <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3]">
                Remove all saved send records
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#737373]" />
        </button>

        <Link
          href="/extension"
          className="px-4 py-3.5 min-h-[52px] flex items-center justify-between gap-4 hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Puzzle className="w-4 h-4 text-[#525252] dark:text-[#A3A3A3] shrink-0" />
            <div>
              <h2 className="font-medium text-[#0A0A0A] dark:text-[#EDEDED] text-[14px]">
                Chrome Extension
              </h2>
              <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3]">
                Download the unpacked extension ZIP and install guide
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#737373]" />
        </Link>

        <Link
          href="/how-to-use?from=settings"
          className="px-4 py-3.5 min-h-[52px] flex items-center justify-between gap-4 hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors"
        >
          <div className="flex items-center gap-3">
            <HelpCircle className="w-4 h-4 text-[#525252] dark:text-[#A3A3A3] shrink-0" />
            <div>
              <h2 className="font-medium text-[#0A0A0A] dark:text-[#EDEDED] text-[14px]">
                How to Use
              </h2>
              <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3]">
                View the quick setup guide
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#737373]" />
        </Link>

        <Link
          href="/about"
          className="px-4 py-3.5 min-h-[52px] flex items-center justify-between gap-4 hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Info className="w-4 h-4 text-[#525252] dark:text-[#A3A3A3] shrink-0" />
            <div>
              <h2 className="font-medium text-[#0A0A0A] dark:text-[#EDEDED] text-[14px]">
                About
              </h2>
              <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3]">
                App info, developer, and GitHub
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#737373]" />
        </Link>
      </div>

      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-clear-title"
          onClick={() => setConfirmClearOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] rounded-lg w-full max-w-sm p-5 shadow-xl"
          >
            <h3
              id="settings-clear-title"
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
