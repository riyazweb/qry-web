"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Info, Laptop, Plus, Trash2 } from "lucide-react";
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
      showToast("Fill out Device Name, Username, and Fixed Clip ID.", "error");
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
      editingDevice ? "Device target updated." : "Device target saved.",
      "success"
    );
  };

  const handleSelectDevice = (device: SavedDevice) => {
    selectDevice(device);
    showToast(`Active target: ${device.username}/${device.clipId}`, "success");
    router.push("/");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-[20px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
            Saved Devices
          </h1>
          <span className="text-[12px] font-mono tabular-nums px-1.5 py-0.5 rounded border border-[#E5E5E5] dark:border-[#262626] text-[#525252] dark:text-[#A3A3A3]">
            {devices.length}
          </span>
        </div>

        <button
          type="button"
          onClick={openAddDialog}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-md bg-[#3122DD] hover:bg-[#2518BC] text-white text-[13px] font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {/* Server Address Hairline Banner */}
      <div className="border border-[#E5E5E5] dark:border-[#262626] bg-[#FAFAFA] dark:bg-[#171717] rounded-lg px-4 py-3 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#525252] dark:text-[#A3A3A3] shrink-0 mt-0.5" />
        <div className="text-[13px]">
          <p className="font-medium text-[#0A0A0A] dark:text-[#EDEDED]">
            One QR scan is needed first to save the server address.
          </p>
          <p className="text-[12px] font-mono text-[#525252] dark:text-[#A3A3A3] mt-0.5 break-all">
            {baseUrl
              ? `Server: ${baseUrl}`
              : "Server not set yet — scan any QryBoard QR on Home."}
          </p>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg p-10 text-center bg-white dark:bg-[#0A0A0A]">
          <Laptop className="w-6 h-6 text-[#737373] dark:text-[#8F8F8F] mx-auto mb-2.5" />
          <h2 className="text-[15px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED]">
            No saved devices
          </h2>
          <p className="text-[13px] text-[#525252] dark:text-[#A3A3A3] max-w-md mx-auto mt-1">
            Save your regular username &amp; clip ID targets for 1-tap switching.
          </p>
        </div>
      ) : (
        <div className="border border-[#E5E5E5] dark:border-[#262626] rounded-lg bg-white dark:bg-[#0A0A0A] divide-y divide-[#E5E5E5] dark:divide-[#262626]">
          {devices.map((device) => {
            const isActive =
              device.username === targetUsername &&
              device.clipId === targetClipId;

            return (
              <div
                key={device.id}
                className="p-3 sm:p-4 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => handleSelectDevice(device)}
                  className="flex-1 min-w-0 text-left py-1 rounded-md hover:bg-[#FAFAFA] dark:hover:bg-[#171717] px-2 -ml-2 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED] truncate">
                      {device.name}
                    </span>
                    {isActive && (
                      <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-[#3122DD] text-white shrink-0">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] font-mono text-[#525252] dark:text-[#A3A3A3] mt-0.5 truncate">
                    → {device.username}/{device.clipId}
                  </p>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditDialog(device)}
                    aria-label={`Edit ${device.name}`}
                    title="Edit"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[#525252] dark:text-[#A3A3A3] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED] hover:bg-[#FAFAFA] dark:hover:bg-[#171717] transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteDevice(device.id);
                      showToast("Device removed.", "info");
                    }}
                    aria-label={`Delete ${device.name}`}
                    title="Delete"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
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
          role="dialog"
          aria-modal="true"
          aria-labelledby="device-dialog-title"
          onClick={() => setDialogOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-slide bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] rounded-lg w-full max-w-md p-5 shadow-xl"
          >
            <h3
              id="device-dialog-title"
              className="text-[16px] font-semibold text-[#0A0A0A] dark:text-[#EDEDED] mb-4"
            >
              {editingDevice ? "Edit Device Target" : "Add Device Target"}
            </h3>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label
                  htmlFor="device-name"
                  className="block text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1"
                >
                  Device Name
                </label>
                <input
                  id="device-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Work Laptop"
                  className="w-full px-3 py-2 min-h-[40px] rounded-md text-base sm:text-[14px] bg-white dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-[#EDEDED]"
                />
              </div>

              <div>
                <label
                  htmlFor="device-username"
                  className="block text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1"
                >
                  Username
                </label>
                <input
                  id="device-username"
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="e.g. riyaz"
                  className="w-full px-3 py-2 min-h-[40px] rounded-md text-base sm:text-[14px] font-mono bg-white dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-[#EDEDED]"
                />
              </div>

              <div>
                <label
                  htmlFor="device-clipid"
                  className="block text-[12px] font-medium text-[#525252] dark:text-[#A3A3A3] mb-1"
                >
                  Fixed Clip ID
                </label>
                <input
                  id="device-clipid"
                  type="text"
                  value={clipIdInput}
                  onChange={(e) => setClipIdInput(e.target.value)}
                  placeholder="e.g. desk1"
                  className="w-full px-3 py-2 min-h-[40px] rounded-md text-base sm:text-[14px] font-mono bg-white dark:bg-[#0A0A0A] border border-[#E5E5E5] dark:border-[#262626] text-[#0A0A0A] dark:text-[#EDEDED]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="px-3.5 min-h-[38px] rounded-md text-[13px] font-medium text-[#525252] dark:text-[#A3A3A3] hover:bg-[#FAFAFA] dark:hover:bg-[#262626]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 min-h-[38px] rounded-md text-[13px] font-semibold bg-[#3122DD] hover:bg-[#2518BC] text-white"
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
