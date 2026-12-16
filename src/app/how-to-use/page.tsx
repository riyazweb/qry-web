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
            Send text from your phone to any browser in seconds.
          </p>
        </div>
      </div>

      <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="p-4 sm:p-5 flex items-start gap-3.5">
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
