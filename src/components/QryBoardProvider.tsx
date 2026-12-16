"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { HistoryItem, SavedDevice, ToastMessage } from "@/lib/qry-types";

interface QryBoardContextValue {
  hydrated: boolean;
  baseUrl: string;
  setBaseUrl: (url: string) => void;
  targetUsername: string;
  usernameConfirmed: boolean;
  usernamePromptOpen: boolean;
  openUsernamePrompt: () => void;
  closeUsernamePrompt: () => void;
  confirmUsername: (username: string) => void;
  targetClipId: string;
  randomClipId: string;
  regenerateRandomClipId: () => string;
  setDirectTarget: (username: string, clipId: string) => void;
  clearDirectTarget: () => void;
  darkMode: boolean;
  setDarkMode: (enabled: boolean) => void;
  hasSeenHowToUse: boolean;
  markHowToUseSeen: () => void;
  history: HistoryItem[];
  addHistoryRecord: (record: Omit<HistoryItem, "id" | "timestamp">) => void;
  deleteHistoryRecord: (id: string) => void;
  clearHistory: () => void;
  devices: SavedDevice[];
  saveDevice: (device: {
    id?: string;
    name: string;
    username: string;
    clipId: string;
  }) => void;
  deleteDevice: (id: string) => void;
  selectDevice: (device: SavedDevice) => void;
  toasts: ToastMessage[];
  showToast: (message: string, tone?: "success" | "error" | "info") => void;
}

const STORAGE_KEYS = {
  baseUrl: "qryboard_base_url",
  targetUsername: "qryboard_target_username",
  usernameConfirmed: "qryboard_username_confirmed",
  targetClipId: "qryboard_target_clipid",
  hasSeenHowToUse: "qryboard_has_seen_how_to_use",
  darkMode: "qryboard_dark_mode",
  history: "qryboard_history",
  devices: "qryboard_devices",
};

const DEFAULT_RANDOM_CLIP_ID = "d0c5cee7";

const QryBoardContext = createContext<QryBoardContextValue | null>(null);

function makeHexId(): string {
  return Array.from({ length: 8 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");
}

export function QryBoardProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [baseUrl, setBaseUrlState] = useState("");
  const [targetUsername, setTargetUsername] = useState("");
  const [usernameConfirmed, setUsernameConfirmed] = useState(false);
  const [usernamePromptOpen, setUsernamePromptOpen] = useState(false);
  const [targetClipId, setTargetClipId] = useState("");
  const [randomClipId, setRandomClipId] = useState(DEFAULT_RANDOM_CLIP_ID);
  const [darkMode, setDarkModeState] = useState(false);
  const [hasSeenHowToUse, setHasSeenHowToUse] = useState(true);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [devices, setDevices] = useState<SavedDevice[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const origin = window.location.origin;
    const savedBase = localStorage.getItem(STORAGE_KEYS.baseUrl) || origin;
    const savedUsername =
      localStorage.getItem(STORAGE_KEYS.targetUsername) || "";
    const confirmed =
      Boolean(savedUsername) &&
      localStorage.getItem(STORAGE_KEYS.usernameConfirmed) === "true";
    const savedClipId = localStorage.getItem(STORAGE_KEYS.targetClipId) || "";
    const seenGuide = localStorage.getItem(STORAGE_KEYS.hasSeenHowToUse);
    const savedDark = localStorage.getItem(STORAGE_KEYS.darkMode) === "true";

    let parsedHistory: HistoryItem[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      if (raw) parsedHistory = JSON.parse(raw) as HistoryItem[];
    } catch {
      parsedHistory = [];
    }

    let parsedDevices: SavedDevice[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.devices);
      if (raw) parsedDevices = JSON.parse(raw) as SavedDevice[];
    } catch {
      parsedDevices = [];
    }

    setBaseUrlState(savedBase);
    setTargetUsername(savedUsername);
    setUsernameConfirmed(confirmed);
    setTargetClipId(savedClipId);
    setDarkModeState(savedDark);
    setHasSeenHowToUse(seenGuide === "true");
    setHistory(parsedHistory);
    setDevices(parsedDevices);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode, hydrated]);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" | "info" = "info") => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const setBaseUrl = useCallback((url: string) => {
    setBaseUrlState(url);
    localStorage.setItem(STORAGE_KEYS.baseUrl, url);
  }, []);

  const confirmUsername = useCallback((username: string) => {
    const clean = username.trim();
    if (!clean) return;
    setTargetUsername(clean);
    setUsernameConfirmed(true);
    setUsernamePromptOpen(false);
    localStorage.setItem(STORAGE_KEYS.targetUsername, clean);
    localStorage.setItem(STORAGE_KEYS.usernameConfirmed, "true");
  }, []);

  const openUsernamePrompt = useCallback(() => {
    setUsernamePromptOpen(true);
  }, []);

  const closeUsernamePrompt = useCallback(() => {
    setUsernameConfirmed(true);
    setUsernamePromptOpen(false);
    localStorage.setItem(STORAGE_KEYS.usernameConfirmed, "true");
  }, []);

  const regenerateRandomClipId = useCallback(() => {
    const next = makeHexId();
    setRandomClipId(next);
    return next;
  }, []);

  const setDirectTarget = useCallback((username: string, clipId: string) => {
    const cleanUser = username.trim();
    const cleanClip = clipId.trim();
    if (!cleanUser) return;
    setTargetUsername(cleanUser);
    setTargetClipId(cleanClip);
    setUsernameConfirmed(true);
    localStorage.setItem(STORAGE_KEYS.targetUsername, cleanUser);
    localStorage.setItem(STORAGE_KEYS.usernameConfirmed, "true");
    localStorage.setItem(STORAGE_KEYS.targetClipId, cleanClip);
  }, []);

  const clearDirectTarget = useCallback(() => {
    setTargetClipId("");
    localStorage.setItem(STORAGE_KEYS.targetClipId, "");
  }, []);

  const setDarkMode = useCallback((enabled: boolean) => {
    setDarkModeState(enabled);
    localStorage.setItem(STORAGE_KEYS.darkMode, String(enabled));
  }, []);

  const markHowToUseSeen = useCallback(() => {
    setHasSeenHowToUse(true);
    localStorage.setItem(STORAGE_KEYS.hasSeenHowToUse, "true");
  }, []);

  const addHistoryRecord = useCallback(
    (record: Omit<HistoryItem, "id" | "timestamp">) => {
      const item: HistoryItem = {
        ...record,
        id: `${Date.now()}_${Math.random().toString(16).slice(2, 7)}`,
        timestamp: Date.now(),
      };
      setHistory((prev) => {
        const next = [item, ...prev].slice(0, 200);
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const deleteHistoryRecord = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.setItem(STORAGE_KEYS.history, "[]");
  }, []);

  const saveDevice = useCallback(
    (device: { id?: string; name: string; username: string; clipId: string }) => {
      setDevices((prev) => {
        let next: SavedDevice[];
        if (device.id) {
          next = prev.map((d) =>
            d.id === device.id
              ? {
                  ...d,
                  name: device.name.trim(),
                  username: device.username.trim(),
                  clipId: device.clipId.trim(),
                }
              : d
          );
        } else {
          const created: SavedDevice = {
            id: `dev_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
            name: device.name.trim(),
            username: device.username.trim(),
            clipId: device.clipId.trim(),
            createdAt: Date.now(),
          };
          next = [created, ...prev];
        }
        localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const deleteDevice = useCallback((id: string) => {
    setDevices((prev) => {
      const next = prev.filter((d) => d.id !== id);
      localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(next));
      return next;
    });
  }, []);

  const selectDevice = useCallback(
    (device: SavedDevice) => {
      setDirectTarget(device.username, device.clipId);
    },
    [setDirectTarget]
  );

  const value = useMemo(
    () => ({
      hydrated,
      baseUrl,
      setBaseUrl,
      targetUsername,
      usernameConfirmed,
      usernamePromptOpen,
      openUsernamePrompt,
      closeUsernamePrompt,
      confirmUsername,
      targetClipId,
      randomClipId,
      regenerateRandomClipId,
      setDirectTarget,
      clearDirectTarget,
      darkMode,
      setDarkMode,
      hasSeenHowToUse,
      markHowToUseSeen,
      history,
      addHistoryRecord,
      deleteHistoryRecord,
      clearHistory,
      devices,
      saveDevice,
      deleteDevice,
      selectDevice,
      toasts,
      showToast,
    }),
    [
      hydrated,
      baseUrl,
      setBaseUrl,
      targetUsername,
      usernameConfirmed,
      usernamePromptOpen,
      openUsernamePrompt,
      closeUsernamePrompt,
      confirmUsername,
      targetClipId,
      randomClipId,
      regenerateRandomClipId,
      setDirectTarget,
      clearDirectTarget,
      darkMode,
      setDarkMode,
      hasSeenHowToUse,
      markHowToUseSeen,
      history,
      addHistoryRecord,
      deleteHistoryRecord,
      clearHistory,
      devices,
      saveDevice,
      deleteDevice,
      selectDevice,
      toasts,
      showToast,
    ]
  );

  return (
    <QryBoardContext.Provider value={value}>
      {children}
      {/* Floating Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 z-[200] flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-fade-slide pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg border text-sm font-medium backdrop-blur-md transition-all ${
              toast.tone === "error"
                ? "bg-red-50/95 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-700 dark:text-red-200"
                : toast.tone === "success"
                ? "bg-white/95 dark:bg-[#1E2026]/95 border-[#3122DD]/30 dark:border-[#6356F5] text-[#3122DD] dark:text-[#A5B4FC]"
                : "bg-white/95 dark:bg-[#1E2026]/95 border-[#DEDCFF] dark:border-zinc-700 text-slate-800 dark:text-zinc-100"
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </QryBoardContext.Provider>
  );
}

export function useQryBoard() {
  const ctx = useContext(QryBoardContext);
  if (!ctx) {
    throw new Error("useQryBoard must be used inside QryBoardProvider");
  }
  return ctx;
}
