"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  FileText,
  Monitor,
  Pause,
  Play,
  QrCode,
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
      "Type directly, tap Paste, or share text from another app — then tap Send to deliver it instantly.",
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
    if (!playing) return;
    const timer = setInterval(() => {
      setActiveStep((s) => (s + 1) % 3);
    }, 2800);
    return () => clearInterval(timer);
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
      {/* Header */}
      <div className="flex items-center gap-3 pb-2 border-b border-[#DEDCFF] dark:border-[#262626]">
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
            Send text, images, and PDFs from your phone to any browser in
            seconds.
          </p>
        </div>
      </div>

      {/* Animated Visual Walkthrough Stage */}
      <div className="rounded-2xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#111115] overflow-hidden shadow-xs">
        <div className="px-4 py-2.5 border-b border-[#DEDCFF] dark:border-[#262626] bg-[#F8F8FF] dark:bg-[#17171D] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setActiveStep(idx);
                  setPlaying(false);
                }}
                className={`px-2.5 min-h-[30px] rounded-xl text-[12px] font-semibold transition-colors ${
                  activeStep === idx
                    ? "bg-[#3122DD] text-white"
                    : "bg-white dark:bg-[#0A0A0A] border border-[#DEDCFF] dark:border-[#262626] text-[#525252] dark:text-[#A3A3A3]"
                }`}
              >
                Step {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#0A0A0A] text-[12px] font-medium"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Play
              </>
            )}
          </button>
        </div>

        {/* Visual Stage */}
        <div className="p-5 sm:p-6 min-h-[210px] flex flex-col sm:flex-row items-center justify-center gap-6 bg-[#FAFAFF] dark:bg-[#0A0A0A]">
          {/* Phone Device Visual */}
          <div className="w-36 h-44 rounded-2xl border-2 border-[#3122DD] bg-white dark:bg-[#17171D] p-3 flex flex-col justify-between relative overflow-hidden shrink-0">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#525252] dark:text-[#A3A3A3]">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="w-3 h-3 text-[#3122DD]" />
                Phone
              </span>
              <span>{activeStep === 1 ? "Scanning" : "Ready"}</span>
            </div>

            {activeStep === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5">
                <QrCode className="w-8 h-8 text-[#3122DD]" />
                <span className="text-[11px] font-medium text-[#525252] dark:text-[#A3A3A3]">
                  Open QryBoard app
                </span>
              </div>
            )}

            {activeStep === 1 && (
              <div className="flex-1 relative flex items-center justify-center border border-dashed border-[#3122DD]/50 rounded-xl bg-[#F5F5FF] dark:bg-[#111115]">
                <QrCode className="w-12 h-12 text-[#0A0A0A] dark:text-white" />
                <div className="absolute inset-x-2 top-0 h-0.5 bg-[#3122DD] animate-scan-sweep" />
              </div>
            )}

            {activeStep === 2 && (
              <div className="flex-1 flex flex-col justify-center gap-1.5">
                <div className="p-1.5 rounded-lg bg-[#F5F5FF] dark:bg-[#111115] border border-[#DEDCFF] dark:border-[#262626] text-[10px] font-mono truncate">
                  resume.pdf
                </div>
                <div className="py-1 rounded-lg bg-[#3122DD] text-white text-[10px] font-semibold text-center">
                  Send →
                </div>
              </div>
            )}

            <div className="text-[10px] font-mono text-center text-[#3122DD] dark:text-[#A5B4FC] truncate">
              {activeStep === 0
                ? "waiting..."
                : activeStep === 1
                ? "locked: user/desk1"
                : "sent to board"}
            </div>
          </div>

          {/* Animated Connection Bridge */}
          <div className="flex flex-col items-center gap-1.5">
            {activeStep === 2 ? (
              <div className="animate-packet-fly px-2.5 py-1 rounded-xl bg-[#3122DD] text-white text-[11px] font-mono inline-flex items-center gap-1">
                <FileText className="w-3 h-3" />
                Clip
              </div>
            ) : (
              <div className="px-2.5 py-1 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#17171D] text-[11px] font-mono text-[#525252] dark:text-[#A3A3A3]">
                {activeStep === 0 ? "Display QR" : "QR Scan"}
              </div>
            )}
          </div>

          {/* Desktop Browser Visual */}
          <div className="w-52 h-44 rounded-2xl border border-[#DEDCFF] dark:border-[#262626] bg-white dark:bg-[#17171D] p-3 flex flex-col justify-between shrink-0">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#525252] dark:text-[#A3A3A3] border-b border-[#E5E5E5] dark:border-[#262626] pb-1.5">
              <span className="inline-flex items-center gap-1">
                <Monitor className="w-3 h-3 text-[#3122DD]" />
                Browser
              </span>
              <span className="text-[#3122DD] dark:text-[#A5B4FC]">
                user/desk1
              </span>
            </div>

            {activeStep < 2 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
                <div
                  className={`p-2 rounded-xl border ${
                    activeStep === 1
                      ? "border-[#3122DD] bg-[#F5F5FF]"
                      : "border-[#E5E5E5] bg-white"
                  }`}
                >
                  <QrCode className="w-12 h-12 text-[#0A0A0A]" />
                </div>
                <span className="text-[11px] text-[#525252] dark:text-[#A3A3A3]">
                  {activeStep === 0
                    ? "QR ready to scan"
                    : "Target locked"}
                </span>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center gap-2">
                <div className="p-2 rounded-xl border border-[#DEDCFF] dark:border-[#262626] bg-[#F5F5FF] dark:bg-[#111115] space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-[#3122DD] font-semibold">desk1</span>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  </div>
                  <p className="text-[11px] font-medium truncate">
                    resume.pdf received
                  </p>
                </div>
                <span className="text-[10px] text-center text-emerald-600 font-medium">
                  View PDF or Download
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step Cards */}
      <div className="border border-[#DEDCFF] dark:border-[#262626] rounded-2xl bg-white dark:bg-[#111115] divide-y divide-[#DEDCFF] dark:divide-[#262626]">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const highlighted = activeStep === idx;
          return (
            <div
              key={step.title}
              className={`p-4 sm:p-5 flex items-start gap-3.5 transition-colors ${
                highlighted ? "bg-[#F8F8FF] dark:bg-[#17171D]" : ""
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
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2">
        {isOnboarding ? (
          <>
            <button
              type="button"
              onClick={handleFinish}
              className="px-4 min-h-[40px] rounded-xl text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:bg-white dark:hover:bg-[#171717] transition-colors"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="px-5 min-h-[40px] rounded-xl text-[13px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white transition-colors"
            >
              Get Started
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="px-5 min-h-[40px] rounded-xl text-[13px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white transition-colors"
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
