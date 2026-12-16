"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Info,
  Puzzle,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";

const WEB_STORE_URL = process.env.NEXT_PUBLIC_CHROME_WEB_STORE_URL || "";

export default function ExtensionPage() {
  const { showToast } = useQryBoard();
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyChromeUrl = async () => {
    try {
      await navigator.clipboard.writeText("chrome://extensions");
      setCopiedUrl(true);
      showToast("Copied chrome://extensions — paste it in a new tab.", "success");
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      showToast("Copy failed — type chrome://extensions in Chrome.", "error");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E5E5E5] dark:border-[#262626]">
        <div className="flex items-center gap-3">
          <img
            src="/qry-logo.png"
            alt="QryBoard logo"
            className="w-11 h-11 rounded-full shrink-0"
          />
          <div>
            <h1 className="text-[20px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
              QryBoard Chrome Extension
            </h1>
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3]">
              Open QryBoard in an 800×580 landscape popup or Chrome Side Panel from
              any tab.
            </p>
          </div>
        </div>
      </div>

      {/* Primary Download / Add to Chrome Panel */}
      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
              Install Extension
            </h2>
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-0.5">
              Manifest V3 · Connects directly to{" "}
              <span className="font-mono">https://qryboard.vercel.app</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {WEB_STORE_URL && (
              <a
                href={WEB_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-md bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-semibold transition-colors"
              >
                <Puzzle className="w-4 h-4" />
                Add to Chrome
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <a
              href="/api/extension-zip"
              download="qryboard-chrome-extension.zip"
              className={`inline-flex items-center gap-2 px-4 min-h-[42px] rounded-md text-[13px] font-semibold transition-colors ${
                WEB_STORE_URL
                  ? "border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] text-[#0A0A0A] dark:text-[#EDEDED] hover:border-[#3122DD]"
                  : "bg-[#3122DD] hover:bg-[#2518BC] text-white"
              }`}
            >
              <Download className="w-4 h-4" />
              Download Extension (.zip)
            </a>
          </div>
        </div>

        <div className="border-t border-[#E5E5E5] dark:border-[#262626] pt-3 flex items-start gap-2.5 text-[12px] text-[#525252] dark:text-[#A3A3A3]">
          <Info className="w-4 h-4 text-[#3122DD] dark:text-[#A5B4FC] shrink-0 mt-0.5" />
          <p>
            Chrome blocks websites from silently auto-installing extensions outside
            the Chrome Web Store. Follow the 3 steps below after downloading the
            ZIP to add it to Chrome in under 30 seconds.
          </p>
        </div>
      </div>

      {/* 3-Step Installation Guide */}
      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
        <div className="p-4 flex items-start gap-3">
          <span className="font-mono text-[12px] font-semibold text-[#3122DD] dark:text-[#A5B4FC] pt-0.5">
            01
          </span>
          <div>
            <h3 className="text-[14px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
              Download and extract the ZIP
            </h3>
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-0.5">
              Click <strong>Download Extension (.zip)</strong> above, then right-click{" "}
              <span className="font-mono">qryboard-chrome-extension.zip</span> and
              extract it so you have the{" "}
              <span className="font-mono">qryboard-extension</span> folder.
            </p>
          </div>
        </div>

        <div className="p-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="font-mono text-[12px] font-semibold text-[#3122DD] dark:text-[#A5B4FC] pt-0.5">
              02
            </span>
            <div>
              <h3 className="text-[14px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
                Open Chrome Extensions page
              </h3>
              <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-0.5">
                Open a new tab and go to{" "}
                <span className="font-mono text-[#0A0A0A] dark:text-[#EDEDED]">
                  chrome://extensions
                </span>{" "}
                (Chrome blocks direct links to internal{" "}
                <span className="font-mono">chrome://</span> URLs).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyChromeUrl}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#171717] hover:border-[#3122DD] text-[12px] font-medium text-[#0A0A0A] dark:text-[#EDEDED] transition-colors"
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy URL
              </>
            )}
          </button>
        </div>

        <div className="p-4 flex items-start gap-3">
          <span className="font-mono text-[12px] font-semibold text-[#3122DD] dark:text-[#A5B4FC] pt-0.5">
            03
          </span>
          <div>
            <h3 className="text-[14px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
              Enable Developer mode &amp; Load unpacked
            </h3>
            <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-0.5">
              Toggle <strong>Developer mode</strong> on (top-right), click{" "}
              <strong>Load unpacked</strong>, and select the extracted{" "}
              <span className="font-mono">qryboard-extension</span> folder. Pin{" "}
              <strong>QryBoard</strong> to your toolbar.
            </p>
          </div>
        </div>
      </div>

      {/* Included Capabilities */}
      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-[#FAFAFA] dark:bg-[#171717] p-4 flex items-start gap-3">
        <FolderOpen className="w-4 h-4 text-[#525252] dark:text-[#A3A3A3] shrink-0 mt-0.5" />
        <p className="text-[12px] text-[#525252] dark:text-[#A3A3A3] leading-relaxed">
          Includes an <strong>800×580 landscape popup</strong> with zoomed-out{" "}
          <strong>Fit / 100%</strong> view, <strong>Side Panel</strong> docking for
          drag-and-drop &amp; file uploads, and one-click{" "}
          <strong>Tab URL</strong> capture.
        </p>
      </div>
    </div>
  );
}
