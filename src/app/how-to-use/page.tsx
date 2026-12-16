"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Monitor, QrCode, Send } from "lucide-react";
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
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-slide">
      <div className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl p-6 text-center shadow-sm">
        <img
          src="/qry-logo.png"
          alt="QryBoard Logo"
          className="w-16 h-16 rounded-full mx-auto mb-3 shadow-md shadow-[#3122DD]/25"
        />
        <h1 className="text-2xl font-bold text-[#14122B] dark:text-white">
          How to Use QryBoard
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1.5">
          Send text from your phone to any browser in seconds.
        </p>
      </div>

      <div className="space-y-3.5">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl p-5 flex items-start gap-4 shadow-xs"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-semibold text-[#14122B] dark:text-white">
                  {step.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-3 pt-1">
        {isOnboarding ? (
          <>
            <button
              type="button"
              onClick={handleFinish}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-300 hover:bg-[#EEEEFF] dark:hover:bg-zinc-800 transition-colors"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white shadow-sm shadow-[#3122DD]/25 transition-colors"
            >
              Get Started
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white shadow-sm shadow-[#3122DD]/25 transition-colors"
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
        <div className="max-w-2xl mx-auto py-12 text-center text-sm text-slate-400">
          Loading…
        </div>
      }
    >
      <HowToUseContent />
    </Suspense>
  );
}
