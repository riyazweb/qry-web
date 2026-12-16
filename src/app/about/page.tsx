import React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Github, User } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-slide">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/settings"
          className="p-2 rounded-xl bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:text-[#3122DD] dark:hover:text-[#A5B4FC] transition-colors"
          aria-label="Back to Settings"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-2xl font-bold text-[#14122B] dark:text-white">
          About
        </h1>
      </div>

      {/* Main Card */}
      <div className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl p-6 shadow-sm text-center space-y-4">
        <img
          src="/qry-logo.png"
          alt="QryBoard Logo"
          className="w-20 h-20 rounded-full mx-auto shadow-lg shadow-[#3122DD]/25"
        />

        <div>
          <h2 className="text-xl font-bold text-[#14122B] dark:text-white">
            QryBoard
          </h2>
          <p className="text-xs font-semibold text-[#3122DD] dark:text-[#A5B4FC] mt-0.5">
            Version 1.0
          </p>
        </div>

        <p className="text-sm text-slate-600 dark:text-zinc-300 max-w-md mx-auto leading-relaxed">
          QryBoard lets you scan a QR code or pick a Direct Target to send
          typed, pasted, or shared text straight to your web clipboard.
        </p>

        <div className="pt-2 divide-y divide-[#DEDCFF] dark:divide-zinc-800 border-t border-[#DEDCFF] dark:border-zinc-800 text-left">
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-zinc-300">
              <User className="w-4 h-4 text-[#3122DD] dark:text-[#A5B4FC]" />
              Developer
            </div>
            <span className="text-sm font-semibold text-[#14122B] dark:text-white">
              Riyaz (riyazweb)
            </span>
          </div>

          <div className="py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-zinc-300">
              <Github className="w-4 h-4 text-[#3122DD] dark:text-[#A5B4FC]" />
              GitHub Repository
            </div>
            <a
              href="https://github.com/riyazweb/qry-board"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-[#3122DD] hover:text-[#2518BC] dark:text-[#A5B4FC] dark:hover:text-white inline-flex items-center gap-1 underline underline-offset-2 break-all"
            >
              https://github.com/riyazweb/qry-board
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
