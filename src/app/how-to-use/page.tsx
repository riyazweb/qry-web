"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Monitor,
  Pause,
  Play,
  QrCode,
  Repeat,
  Send,
  Smartphone,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";

const STEPS = [
  {
    title: "Step 1 · Open the web page",
    description:
      "Open QryBoard in your computer or tablet browser to display its QR code.",
    icon: Monitor,
  },
  {
    title: "Step 2 · Scan its QR code",
    description:
      "Point the Home camera scanner at the QR code. QryBoard automatically locks onto your destination and saves the server address.",
    icon: QrCode,
  },
  {
    title: "Step 3 · Type, paste & press Send",
    description:
      "Type directly, tap Paste, drop a file to convert formats, or share text from another app — then tap Send to deliver it instantly.",
    icon: Send,
  },
];

function HowToUseContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasSeenHowToUse, markHowToUseSeen } = useQryBoard();

  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 3400);
    return () => clearInterval(interval);
  }, [playing]);

  const fromSettings = searchParams.get("from") === "settings";
  const isOnboarding = !fromSettings && !hasSeenHowToUse;

  const handleFinish = () => {
    markHowToUseSeen();
    if (fromSettings) {
      router.push("/settings");
    } else {
      router.push("/");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3 pb-2 border-b border-[#E5E5E5] dark:border-[#262626]">
        <img
          src="/qry-logo.png"
          alt="QryBoard logo"
          className="w-10 h-10 rounded-full shrink-0"
        />
        <div>
          <h1 className="text-[20px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
            How to Use QryBoard
          </h1>
          <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3]">
            Send text and converted files from your phone to any browser in
            seconds.
          </p>
        </div>
      </div>

      {/* Interactive Animated Walkthrough Stage */}
      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-[#FAFAFA] dark:bg-[#171717] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {STEPS.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => {
                  setActiveStep(idx);
                  setPlaying(false);
                }}
                className={`px-2.5 min-h-[32px] rounded-md text-[12px] font-medium tabular-nums transition-colors ${
                  activeStep === idx
                    ? "bg-[#3122DD] text-white"
                    : "text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#171717]"
                }`}
              >
                Step {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            className="inline-flex items-center gap-1 px-2.5 min-h-[32px] rounded-md border border-[#E5E5E5] dark:border-[#262626] text-[12px] font-medium text-[#0A0A0A] dark:text-[#EDEDED]"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Play
              </>
            )}
          </button>
        </div>

        {/* Visual Stage */}
        <div className="p-5 sm:p-6 min-h-[220px] flex flex-col items-center justify-center">
          {activeStep === 0 && (
            <div className="animate-fade-slide w-full max-w-md border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] p-4 grid grid-cols-2 gap-4 items-center">
              <div className="space-y-2">
                <div className="h-2.5 w-16 rounded bg-[#E5E5E5] dark:bg-[#262626]" />
                <div className="h-8 rounded border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#171717]" />
                <div className="h-8 rounded border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#171717]" />
                <p className="font-mono text-[11px] text-[#525252] dark:text-[#A3A3A3]">
                  Recent clips
                </p>
              </div>
              <div className="flex flex-col items-center gap-2 border-l border-[#E5E5E5] dark:border-[#262626] pl-4">
                <div className="p-2 bg-white border border-[#E5E5E5] rounded-md">
                  <QrCode className="w-16 h-16 text-[#0A0A0A]" />
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#3122DD] dark:text-[#A5B4FC]">
                  user / d0c5cee7
                </span>
              </div>
            </div>
          )}

          {activeStep === 1 && (
            <div className="animate-fade-slide flex items-center justify-center gap-5 sm:gap-8">
              <div className="w-28 h-40 rounded-xl border-2 border-[#0A0A0A] dark:border-[#EDEDED] bg-white dark:bg-[#0A0A0A] p-2.5 flex flex-col justify-between items-center relative">
                <div className="w-8 h-1 rounded-full bg-[#E5E5E5] dark:bg-[#262626]" />
                <div className="relative p-2 border-2 border-[#A3E635] rounded-md">
                  <QrCode className="w-11 h-11 text-[#0A0A0A] dark:text-[#EDEDED]" />
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#3122DD] dark:text-[#A5B4FC] font-semibold">
                  <Smartphone className="w-3 h-3" /> Locked
                </span>
              </div>

              <div className="flex flex-col gap-1.5 text-left">
                <span className="text-[12px] font-mono font-semibold text-[#3122DD] dark:text-[#A5B4FC]">
                  POST /post/user/d0c5cee7
                </span>
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#0A0A0A] dark:text-[#EDEDED]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Server &amp; target saved automatically
                </span>
              </div>
            </div>
          )}

          {activeStep === 2 && (
            <div className="animate-fade-slide w-full max-w-md flex flex-col sm:flex-row items-center justify-center gap-5">
              <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-[#3122DD] bg-white dark:bg-[#0A0A0A]">
                <Repeat className="w-5 h-5 text-[#3122DD]" />
                <div className="text-left">
                  <p className="font-mono text-[12px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
                    Drop file → Wheel
                  </p>
                  <p className="text-[11px] text-[#525252] dark:text-[#A3A3A3]">
                    PDF ↔ PNG / JPG / WEBP
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 rounded-lg border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="text-left">
                  <p className="text-[12px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
                    Delivered to Recent
                  </p>
                  <p className="text-[11px] text-[#525252] dark:text-[#A3A3A3]">
                    View PDF/Image, Copy, or Download
                  </p>
                </div>
              </div>
            </div>
          )}

          <p className="mt-4 text-[12px] text-[#525252] dark:text-[#A3A3A3] text-center">
            {STEPS[activeStep].description}
          </p>
        </div>
      </div>

      {/* Step Cards List */}
      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCurrent = activeStep === idx;
          return (
            <button
              key={step.title}
              type="button"
              onClick={() => {
                setActiveStep(idx);
                setPlaying(false);
              }}
              className={`w-full text-left p-4 sm:p-5 flex items-start gap-3.5 transition-colors ${
                isCurrent ? "bg-[#FAFAFA] dark:bg-[#171717]" : ""
              }`}
            >
              <Icon className="w-5 h-5 text-[#3122DD] dark:text-[#A5B4FC] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-[14px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
                  {step.title}
                </h2>
                <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] mt-1 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2">
        {isOnboarding ? (
          <>
            <button
              type="button"
              onClick={handleFinish}
              className="px-4 min-h-[40px] rounded-md text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="px-5 min-h-[40px] rounded-md text-[13px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white transition-colors"
            >
              Get Started
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="px-5 min-h-[40px] rounded-md text-[13px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white transition-colors"
          >
            Got It
          </button>
        )}
      </div>
    </div>
  );
}

export default function HowToUsePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto py-12 text-center text-[13px] text-[#737373]">
          Loading…
        </div>
      }
    >
      <HowToUseContent />
    </Suspense>
  );
}
