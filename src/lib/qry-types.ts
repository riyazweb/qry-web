export interface HistoryItem {
  id: string;
  username: string;
  clipId: string;
  text: string;
  status: "sent" | "failed";
  errorMessage?: string;
  timestamp: number;
}

export interface SavedDevice {
  id: string;
  name: string;
  username: string;
  clipId: string;
  createdAt: number;
}

export interface FileClipData {
  type: "file";
  clipId?: string;
  filename: string;
  mimeType?: string;
  size?: number;
  text?: string;
  url: string;
  downloadUrl?: string;
  createdAt?: number;
  uploadTime: number;
  expiresIn?: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: "success" | "error" | "info";
}
