import React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Github, User } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2.5">
        <Link
          href="/settings"
          className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] transition-colors"
          aria-label="Back to Settings"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-[20px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
          About
        </h1>
      </div>

      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
        <div className="p-5 flex items-start gap-4">
          <img
            src="/qry-logo.png"
            alt="QryBoard logo"
            className="w-14 h-14 rounded-full shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
                QryBoard
              </h2>
              <span className="text-[12px] font-mono tabular-nums px-1.5 py-0.5 rounded border border-[#E5E5E5] dark:border-[#262626] text-[#525252] dark:text-[#A3A3A3]">
                Version 1.0
              </span>
            </div>
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-1.5 leading-relaxed">
              QryBoard lets you scan a QR code or pick a Direct Target to send
              typed, pasted, or shared text straight to your web clipboard.
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3]">
            <User className="w-4 h-4 shrink-0" />
            Developer
          </div>
          <span className="text-[13px] font-mono font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
            mdriyaz
          </span>
        </div>

        <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3]">
            <Github className="w-4 h-4 shrink-0" />
            GitHub Repository
          </div>
          <a
            href="https://github.com/riyazweb/qry-web"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-mono text-[#3122DD] dark:text-[#A5B4FC] hover:underline inline-flex items-center gap-1 break-all"
          >
            https://github.com/riyazweb/qry-web
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
