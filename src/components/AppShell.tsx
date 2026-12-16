"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  History,
  Laptop,
  Settings,
  HelpCircle,
  QrCode,
  Puzzle,
  User,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";

const MAIN_TABS = [
  { href: "/", label: "Home", icon: QrCode },
  { href: "/history", label: "History", icon: History },
  { href: "/devices", label: "Devices", icon: Laptop },
];

const KNOWN_TOP_ROUTES = new Set([
  "/",
  "/history",
  "/devices",
  "/how-to-use",
  "/extension",
  "/settings",
  "/about",
]);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    hydrated,
    targetUsername,
    usernameConfirmed,
    usernamePromptOpen,
    openUsernamePrompt,
    closeUsernamePrompt,
    confirmUsername,
    devices,
    showToast,
  } = useQryBoard();

  const [draftUser, setDraftUser] = useState("");
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setDraftUser(targetUsername || "");
  }, [targetUsername]);

  const isBoardRoute =
    pathname === "/" ||
    pathname.startsWith("/u/") ||
    !KNOWN_TOP_ROUTES.has(pathname);

  const showStartupUsernameModal =
    hydrated &&
    !showSplash &&
    ((pathname === "/" && !usernameConfirmed) || usernamePromptOpen);

  const handleConfirmUser = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftUser.trim();
    if (!cleaned) {
      showToast("Enter a username to open its clipboard.", "error");
      return;
    }
    confirmUsername(cleaned);
    showToast(`Clipboard opened for ${cleaned}`, "success");
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0A0A0A] text-[#0A0A0A] dark:text-[#EDEDED]">
      {/* 1-Second Splash Screen (#3122DD with centered large logo) */}
      {showSplash && (
        <div
          aria-label="QryBoard splash screen"
          className="fixed inset-0 z-[300] bg-[#3122DD] flex flex-col items-center justify-center p-6"
        >
          <img
            src="/qry-logo.png"
            alt="QryBoard"
            className="w-44 h-44 sm:w-56 sm:h-56 rounded-full object-cover shadow-2xl"
          />
          <p className="mt-5 text-[22px] font-semibold tracking-tight text-white">
            QryBoard
          </p>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#E5E5E5] dark:border-[#262626]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 rounded-md py-1"
          >
            <img
              src="/qry-logo.png"
              alt="QryBoard logo"
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
            <span className="font-semibold text-[16px] tracking-tight text-[#0A0A0A] dark:text-[#EDEDED] truncate">
              QryBoard
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {MAIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === "/" ? isBoardRoute : pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex items-center gap-1.5 px-3 min-h-[36px] rounded-md text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-[#3122DD] dark:bg-[#4F46E5] text-white"
                      : "text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-[#FAFAFA] dark:hover:bg-[#171717]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openUsernamePrompt}
              aria-label={
                targetUsername
                  ? `Switch username (${targetUsername})`
                  : "Select username"
              }
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-md border border-[#E5E5E5] dark:border-[#262626] bg-white dark:bg-[#171717] hover:bg-[#FAFAFA] dark:hover:bg-[#1F1F1F] text-[13px] font-medium text-[#0A0A0A] dark:text-[#EDEDED] transition-colors max-w-[150px]"
            >
              <User className="w-3.5 h-3.5 text-[#525252] dark:text-[#A3A3A3] shrink-0" />
              <span className="font-mono truncate">
                {targetUsername || "Select user"}
              </span>
            </button>

            <Link
              href="/extension"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-md text-[13px] font-medium transition-colors ${
                pathname === "/extension"
                  ? "bg-[#3122DD] dark:bg-[#4F46E5] text-white"
                  : "text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-[#FAFAFA] dark:hover:bg-[#171717]"
              }`}
            >
              <Puzzle className="w-4 h-4" />
              <span>Extension</span>
            </Link>

            <Link
              href="/how-to-use"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-md text-[13px] font-medium transition-colors ${
                pathname === "/how-to-use"
                  ? "bg-[#3122DD] dark:bg-[#4F46E5] text-white"
                  : "text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-[#FAFAFA] dark:hover:bg-[#171717]"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Guide</span>
            </Link>

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className={`inline-flex items-center justify-center w-9 h-9 rounded-md border transition-colors ${
                pathname === "/settings" || pathname === "/about"
                  ? "bg-[#3122DD] dark:bg-[#4F46E5] text-white border-[#3122DD] dark:border-[#4F46E5]"
                  : "bg-white dark:bg-[#171717] text-[#525252] dark:text-[#A3A3A3] border-[#E5E5E5] dark:border-[#262626] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-[#FAFAFA] dark:hover:bg-[#1F1F1F]"
              }`}
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-20 md:pb-6">
        {children}
      </main>

      {/* Developer Footer */}
      <footer className="hidden md:block py-3 border-t border-[#E5E5E5] dark:border-[#262626] text-center text-[12px] text-[#737373] dark:text-[#8F8F8F]">
        Developed by{" "}
        <Link
          href="/about"
          className="font-medium text-[#3122DD] dark:text-[#A5B4FC] hover:underline"
        >
          mdriyaz
        </Link>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-t border-[#E5E5E5] dark:border-[#262626]"
      >
        <div className="grid grid-cols-3 h-16 max-w-md mx-auto">
          {MAIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.href === "/" ? isBoardRoute : pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[12px] font-medium transition-colors ${
                  active
                    ? "text-[#3122DD] dark:text-[#A5B4FC]"
                    : "text-[#525252] dark:text-[#A3A3A3]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Startup / Switch Username Dialog */}
      {showStartupUsernameModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="username-dialog-title"
          onClick={() => {
            if (usernameConfirmed && targetUsername) closeUsernamePrompt();
          }}
          className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] rounded-lg w-full max-w-sm p-6 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/qry-logo.png"
                alt="QryBoard logo"
                className="w-10 h-10 rounded-full shrink-0"
              />
              <div>
                <h2
                  id="username-dialog-title"
                  className="text-[18px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]"
                >
                  Select your username
                </h2>
                <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3]">
                  Clips and QR codes are scoped to this name.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmUser} className="space-y-4">
              <div>
                <label
                  htmlFor="startup-username"
                  className="block text-[13px] font-medium text-[#0A0A0A] dark:text-[#EDEDED] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="startup-username"
                  type="text"
                  autoFocus
                  value={draftUser}
                  onChange={(e) => setDraftUser(e.target.value)}
                  placeholder="Enter username (e.g. alex, desk-pc)"
                  className="w-full px-3 py-2 min-h-[44px] rounded-md text-base sm:text-[14px] font-mono bg-white dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-[#EDEDED] placeholder:text-[#737373] dark:placeholder:text-[#8F8F8F]"
                />
              </div>

              {devices.length > 0 && (
                <div>
                  <p className="text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1.5">
                    Saved usernames
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(new Set(devices.map((d) => d.username))).map(
                      (savedUser) => (
                        <button
                          key={savedUser}
                          type="button"
                          onClick={() => {
                            confirmUsername(savedUser);
                            showToast(
                              `Clipboard opened for ${savedUser}`,
                              "success"
                            );
                          }}
                          className="px-2.5 min-h-[32px] rounded-md text-[12px] font-mono font-medium border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#0A0A0A] hover:border-[#3122DD] text-[#0A0A0A] dark:text-[#EDEDED] transition-colors"
                        >
                          {savedUser}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                {usernameConfirmed && targetUsername && (
                  <button
                    type="button"
                    onClick={closeUsernamePrompt}
                    className="px-3.5 min-h-[40px] rounded-md text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#262626] transition-colors"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 min-h-[40px] rounded-md text-[13px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] dark:bg-[#4F46E5] dark:hover:bg-[#4338CA] text-white transition-colors"
                >
                  Open Clipboard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
