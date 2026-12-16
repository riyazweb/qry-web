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

  useEffect(() => {
    setDraftUser(targetUsername || "");
  }, [targetUsername]);

  const isBoardRoute =
    pathname === "/" ||
    pathname.startsWith("/u/") ||
    !KNOWN_TOP_ROUTES.has(pathname);

  // Ask for username at starting on "/" if not yet confirmed (or when explicitly opened)
  const showStartupUsernameModal =
    hydrated && ((pathname === "/" && !usernameConfirmed) || usernamePromptOpen);

  const handleConfirmUser = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftUser.trim();
    if (!cleaned) {
      showToast("Please enter a username.", "error");
      return;
    }
    confirmUsername(cleaned);
    showToast(`Clipboard opened for ${cleaned}`, "success");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5FF] dark:bg-[#121316] text-[#14122B] dark:text-zinc-100 transition-colors duration-200">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#1E2026]/90 backdrop-blur-lg border-b border-[#DEDCFF] dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none min-w-0"
          >
            <img
              src="/qry-logo.png"
              alt="QryBoard Logo"
              className="w-10 h-10 rounded-full object-cover shadow-sm shadow-[#3122DD]/25 group-hover:scale-105 transition-transform shrink-0"
            />
            <div className="leading-tight truncate">
              <span className="font-bold text-lg tracking-tight text-[#14122B] dark:text-white">
                Qry<span className="text-[#3122DD] dark:text-[#818CF8]">Board</span>
              </span>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 hidden sm:block">
                QR Clipboard &amp; Instant Sync
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#EEEEFF] dark:bg-zinc-900/80 p-1 rounded-xl border border-[#DEDCFF] dark:border-zinc-800">
            {MAIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === "/" ? isBoardRoute : pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? "bg-[#3122DD] text-white shadow-sm shadow-[#3122DD]/25"
                      : "text-slate-600 dark:text-zinc-400 hover:text-[#3122DD] dark:hover:text-[#A5B4FC]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openUsernamePrompt}
              title="Switch username"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#EEEEFF] hover:bg-[#E2E0FF] dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-[#DEDCFF] dark:border-zinc-700 text-xs font-semibold text-[#3122DD] dark:text-[#A5B4FC] transition-colors max-w-[125px]"
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{targetUsername || "Select username"}</span>
            </button>

            <Link
              href="/how-to-use"
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                pathname === "/how-to-use"
                  ? "bg-[#3122DD] text-white"
                  : "text-slate-600 dark:text-zinc-400 hover:bg-[#EEEEFF] dark:hover:bg-zinc-800 hover:text-[#3122DD] dark:hover:text-[#A5B4FC]"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              How to Use
            </Link>

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className={`p-2 rounded-xl border transition-all ${
                pathname === "/settings" || pathname === "/about"
                  ? "bg-[#3122DD] text-white border-[#3122DD] shadow-sm shadow-[#3122DD]/25"
                  : "bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-[#DEDCFF] dark:border-zinc-800 hover:border-[#3122DD]/50 hover:text-[#3122DD] dark:hover:text-[#A5B4FC]"
              }`}
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-6 pb-24 md:pb-6">
        {children}
      </main>

      {/* Subtle Developer Footer */}
      <footer className="hidden md:block py-3 text-center text-xs text-slate-500 dark:text-zinc-400">
        Developed by{" "}
        <Link
          href="/about"
          className="font-semibold text-[#3122DD] dark:text-[#A5B4FC] hover:underline"
        >
          mdriyaz
        </Link>
      </footer>

      {/* Mobile & Extension Bottom Navigation Tabs (Home, History, Devices) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#1E2026]/95 backdrop-blur-lg border-t border-[#DEDCFF] dark:border-zinc-800"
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
                className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  active
                    ? "text-[#3122DD] dark:text-[#A5B4FC]"
                    : "text-slate-500 dark:text-zinc-400"
                }`}
              >
                <div
                  className={`px-4 py-1 rounded-full transition-colors ${
                    active ? "bg-[#3122DD] text-white" : ""
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Startup / Switch Username Modal */}
      {showStartupUsernameModal && (
        <div
          onClick={() => {
            if (usernameConfirmed) closeUsernamePrompt();
          }}
          className="fixed inset-0 z-[120] bg-[#14122B]/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl text-center"
          >
            <img
              src="/qry-logo.png"
              alt="QryBoard Logo"
              className="w-20 h-20 rounded-full mx-auto mb-3 shadow-lg shadow-[#3122DD]/25"
            />
            <h2 className="text-xl font-bold text-[#14122B] dark:text-white">
              Select Your Username
            </h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
              Enter or select a username to open your QR Clipboard board.
            </p>

            <form onSubmit={handleConfirmUser} className="mt-5 space-y-3 text-left">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  autoFocus
                  value={draftUser}
                  onChange={(e) => setDraftUser(e.target.value)}
                  placeholder="Enter username (e.g. alex, work-pc)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#F5F5FF] dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3122DD] text-[#14122B] dark:text-white"
                />
              </div>

              {devices.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 mb-1.5">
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
                            showToast(`Clipboard opened for ${savedUser}`, "success");
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EEEEFF] hover:bg-[#E0DEFF] dark:bg-[#25243B] dark:hover:bg-[#312F50] text-[#3122DD] dark:text-[#A5B4FC] transition-colors"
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
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white shadow-sm shadow-[#3122DD]/25 transition-colors"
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
