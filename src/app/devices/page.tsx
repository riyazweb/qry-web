"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  Info,
  Laptop,
  Plus,
  Trash2,
} from "lucide-react";
import { useQryBoard } from "@/components/QryBoardProvider";
import type { SavedDevice } from "@/lib/qry-types";

export default function DevicesPage() {
  const router = useRouter();
  const {
    baseUrl,
    targetUsername,
    targetClipId,
    devices,
    saveDevice,
    deleteDevice,
    selectDevice,
    showToast,
  } = useQryBoard();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<SavedDevice | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [clipIdInput, setClipIdInput] = useState("");

  const openAddDialog = () => {
    setEditingDevice(null);
    setNameInput("");
    setUsernameInput("");
    setClipIdInput("");
    setDialogOpen(true);
  };

  const openEditDialog = (device: SavedDevice) => {
    setEditingDevice(device);
    setNameInput(device.name);
    setUsernameInput(device.username);
    setClipIdInput(device.clipId);
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !usernameInput.trim() || !clipIdInput.trim()) {
      showToast(
        "Please fill out Device Name, Username, and Fixed Clip ID.",
        "error"
      );
      return;
    }
    saveDevice({
      id: editingDevice?.id,
      name: nameInput,
      username: usernameInput,
      clipId: clipIdInput,
    });
    setDialogOpen(false);
    showToast(
      editingDevice ? "Device target updated" : "Device target saved",
      "success"
    );
  };

  const handleSelectDevice = (device: SavedDevice) => {
    selectDevice(device);
    showToast(`Active target: ${device.username}/${device.clipId}`, "success");
    router.push("/");
  };

  return (
    <div className="space-y-5 animate-fade-slide">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center">
            <Laptop className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-[#14122B] dark:text-white">
            Saved Devices
          </h1>
        </div>

        <button
          type="button"
          onClick={openAddDialog}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3122DD] hover:bg-[#2518BC] text-white text-sm font-semibold shadow-sm shadow-[#3122DD]/20 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      <div className="bg-[#EEEEFF]/80 dark:bg-[#222334] border border-[#DEDCFF] dark:border-[#363858] rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#3122DD] dark:text-[#A5B4FC] shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-[#14122B] dark:text-zinc-100">
            One QR scan is needed first to save the server address.
          </p>
          <p className="text-xs text-[#3122DD] dark:text-[#A5B4FC] mt-1 font-mono break-all">
            {baseUrl
              ? `Server: ${baseUrl}`
              : "Server not set yet — scan any QryBoard QR on Home."}
          </p>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#EEEEFF] dark:bg-[#25243B] text-[#3122DD] dark:text-[#A5B4FC] flex items-center justify-center mx-auto mb-3">
            <Laptop className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-[#14122B] dark:text-white">
            No saved devices
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1.5">
            Save your regular username &amp; clip ID targets for 1-tap switching.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {devices.map((device) => {
            const isActive =
              device.username === targetUsername &&
              device.clipId === targetClipId;

            return (
              <div
                key={device.id}
                onClick={() => handleSelectDevice(device)}
                className={`cursor-pointer rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 ${
                  isActive
                    ? "bg-[#F5F5FF] dark:bg-[#222334] border-[#3122DD] dark:border-[#6356F5] shadow-sm shadow-[#3122DD]/10"
                    : "bg-white dark:bg-[#1E2026] border-[#DEDCFF] dark:border-zinc-800 hover:border-[#3122DD]/45 dark:hover:border-zinc-700"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-[#14122B] dark:text-white truncate">
                      {device.name}
                    </h3>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#3122DD] text-white shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-[#3122DD] dark:text-[#A5B4FC] mt-1 truncate">
                    → {device.username}/{device.clipId}
                  </p>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openEditDialog(device)}
                    title="Edit"
                    aria-label="Edit"
                    className="p-2 rounded-xl text-slate-500 hover:text-[#3122DD] hover:bg-[#EEEEFF] dark:text-zinc-400 dark:hover:text-[#A5B4FC] dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteDevice(device.id);
                      showToast("Device removed", "info");
                    }}
                    title="Delete"
                    aria-label="Delete"
                    className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {dialogOpen && (
        <div
          onClick={() => setDialogOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#1E2026] border border-[#DEDCFF] dark:border-zinc-800 rounded-2xl w-full max-w-md p-5 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-[#14122B] dark:text-white mb-4">
              {editingDevice ? "Edit Device Target" : "Add Device Target"}
            </h3>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  Device Name
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Work Laptop"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[#F5F5FF] dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3122DD] text-slate-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="e.g. riyaz"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[#F5F5FF] dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3122DD] text-slate-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  Fixed Clip ID
                </label>
                <input
                  type="text"
                  value={clipIdInput}
                  onChange={(e) => setClipIdInput(e.target.value)}
                  placeholder="e.g. desk1"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[#F5F5FF] dark:bg-zinc-900 border border-[#DEDCFF] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-[#3122DD] text-slate-900 dark:text-zinc-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
