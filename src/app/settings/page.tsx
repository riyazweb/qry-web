"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  HelpCircle,
  Info,
  Moon,
  Settings as SettingsIcon,
  Trash2,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";

export default function SettingsPage() {
  const { darkMode, setDarkMode, clearHistory, showToast } = useQryBoard();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-slide">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center">
          <SettingsIcon className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-bold text-[#14122B] dark:text-white">
          Settings
        </h1>
      </div>

      <div className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl divide-y divide-[#DEDCFF] dark:divide-zinc-800 overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#14122B] dark:text-white text-sm">
                Dark Mode
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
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
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#3122DD] ${
              darkMode ? "bg-[#3122DD]" : "bg-slate-200 dark:bg-zinc-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                darkMode ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F5F5FF] dark:hover:bg-zinc-900/50 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#14122B] dark:text-white text-sm">
                Clear History
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Remove all saved send records
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        <Link
          href="/how-to-use?from=settings"
          className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-[#F5F5FF] dark:hover:bg-zinc-900/50 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#14122B] dark:text-white text-sm">
                How to Use
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                View the quick setup guide
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/about"
          className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-[#F5F5FF] dark:hover:bg-zinc-900/50 transition-colors"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[#14122B] dark:text-white text-sm">
                About
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                App info, developer, and GitHub
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>
      </div>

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
