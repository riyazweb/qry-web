import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export const MAX_VERCEL_BODY_BYTES = Math.floor(4.5 * 1024 * 1024); // 4.5 MB

export interface FileClipPayload {
  type: "file";
  clipId: string;
  filename: string;
  mimeType: string;
  size: number;
  text?: string;
  url: string;
  downloadUrl: string;
  createdAt: number;
  uploadTime: number;
  expiresIn?: number;
}

interface StoredFileMeta {
  filename: string;
  mimeType: string;
  size: number;
  createdAt: number;
  uploadTime: number;
  expiresIn?: number;
  storageKey: string;
  blobUrl?: string;
}

interface ClipboardState {
  boards: Record<string, Record<string, string>>;
  files: Record<string, StoredFileMeta>;
}

const UPLOAD_TTL_MS = 120_000; // 2 minutes for legacy /upload endpoint

const globalForStore = globalThis as unknown as {
  __qryBoardState?: ClipboardState;
  __qryBoardMemoryFiles?: Map<string, Buffer>;
};

function resolveDataDir(): string {
  const localDir = path.join(process.cwd(), ".qryboard-data");
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), "qryboard-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return tmpDir;
  }
}

const DATA_DIR = resolveDataDir();
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "clipboard.json");

try {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
} catch {
  // Memory fallback handles file bytes if filesystem is read-only
}

function getMemoryFiles(): Map<string, Buffer> {
  if (!globalForStore.__qryBoardMemoryFiles) {
    globalForStore.__qryBoardMemoryFiles = new Map();
  }
  return globalForStore.__qryBoardMemoryFiles;
}

function loadState(): ClipboardState {
  if (globalForStore.__qryBoardState) {
    return globalForStore.__qryBoardState;
  }
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(raw) as ClipboardState;
      globalForStore.__qryBoardState = {
        boards: parsed.boards ?? {},
        files: parsed.files ?? {},
      };
      return globalForStore.__qryBoardState;
    }
  } catch {
    // Fall back to fresh state
  }
  globalForStore.__qryBoardState = { boards: {}, files: {} };
  return globalForStore.__qryBoardState;
}

function persistState(state: ClipboardState): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch {
    // Ignore write failure on read-only filesystems; global state remains active
  }
}

function normalizeUsername(username: string): string {
  const cleaned = decodeURIComponent(username).trim();
  return cleaned || "default";
}

function sanitizeClipId(clipId: string): string {
  const cleaned = decodeURIComponent(clipId).trim();
  return cleaned || Math.random().toString(16).slice(2, 10);
}

function pruneExpiredFiles(state: ClipboardState): boolean {
  const now = Date.now();
  let changed = false;

  for (const [storageKey, meta] of Object.entries(state.files)) {
    if (typeof meta.expiresIn === "number" && meta.uploadTime + meta.expiresIn <= now) {
      delete state.files[storageKey];
      getMemoryFiles().delete(storageKey);
      try {
        const filePath = path.join(UPLOAD_DIR, storageKey);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch {
        // Ignore cleanup failure
      }
      changed = true;
    }
  }

  for (const [user, entries] of Object.entries(state.boards)) {
    for (const [id, value] of Object.entries(entries)) {
      if (!value.startsWith("{")) continue;
      try {
        const parsed = JSON.parse(value) as Partial<FileClipPayload>;
        if (
          parsed.type === "file" &&
          typeof parsed.uploadTime === "number" &&
          typeof parsed.expiresIn === "number" &&
          parsed.uploadTime + parsed.expiresIn <= now
        ) {
          delete entries[id];
          changed = true;
        }
      } catch {
        // Ignore non-JSON entries
      }
    }
    if (Object.keys(entries).length === 0) {
      delete state.boards[user];
      changed = true;
    }
  }

  return changed;
}

async function tryUploadToVercelBlob(
  storageKey: string,
  mimeType: string,
  buffer: Buffer
): Promise<string | undefined> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return undefined;

  try {
    const res = await fetch(
      `https://blob.vercel-storage.com/${encodeURIComponent(storageKey)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": mimeType || "application/octet-stream",
          "x-api-version": "7",
        },
        body: new Uint8Array(buffer),
      }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as { url?: string };
    return data.url;
  } catch {
    return undefined;
  }
}

export function getBoardData(username: string): Record<string, string> {
  const state = loadState();
  if (pruneExpiredFiles(state)) {
    persistState(state);
  }
  const user = normalizeUsername(username);
  return { ...(state.boards[user] ?? {}) };
}

export function saveTextClip(
  username: string,
  clipId: string,
  text: string
): { username: string; clipId: string; text: string } {
  const state = loadState();
  pruneExpiredFiles(state);
  const user = normalizeUsername(username);
  const id = sanitizeClipId(clipId);

  if (!state.boards[user]) {
    state.boards[user] = {};
  }
  // Delete and re-insert so updated fixed clip IDs move to most-recent position
  delete state.boards[user][id];
  state.boards[user][id] = text;

  persistState(state);
  return { username: user, clipId: id, text };
}

export async function saveFileClipForBoard(options: {
  username: string;
  clipId?: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
  text?: string;
  temporary?: boolean;
}): Promise<FileClipPayload & { id: string; username: string }> {
  const state = loadState();
  pruneExpiredFiles(state);

  const user = normalizeUsername(options.username);
  const now = Date.now();
  const safeName = path
    .basename(options.filename || "file")
    .replace(/[^a-zA-Z0-9._-]/g, "_");
  const entryId = options.clipId
    ? sanitizeClipId(options.clipId)
    : `file_${now}`;
  const storageKey = `${now}_${safeName}`;
  const mimeType = options.mimeType || "application/octet-stream";
  const url = `/files/${encodeURIComponent(storageKey)}`;
  const downloadUrl = `/files/${encodeURIComponent(storageKey)}?download=1`;

  const blobUrl = await tryUploadToVercelBlob(storageKey, mimeType, options.buffer);

  const payload: FileClipPayload = {
    type: "file",
    clipId: entryId,
    filename: safeName,
    mimeType,
    size: options.buffer.byteLength,
    ...(options.text?.trim() ? { text: options.text.trim() } : {}),
    url,
    downloadUrl,
    createdAt: now,
    uploadTime: now,
    ...(options.temporary ? { expiresIn: UPLOAD_TTL_MS } : {}),
  };

  getMemoryFiles().set(storageKey, options.buffer);
  try {
    fs.writeFileSync(path.join(UPLOAD_DIR, storageKey), options.buffer);
  } catch {
    // Memory cache and/or Vercel Blob already hold the bytes
  }

  state.files[storageKey] = {
    filename: safeName,
    mimeType,
    size: options.buffer.byteLength,
    createdAt: now,
    uploadTime: now,
    ...(options.temporary ? { expiresIn: UPLOAD_TTL_MS } : {}),
    storageKey,
    ...(blobUrl ? { blobUrl } : {}),
  };

  if (!state.boards[user]) {
    state.boards[user] = {};
  }
  // Delete and re-insert so updated fixed clip IDs move to most-recent position
  delete state.boards[user][entryId];
  state.boards[user][entryId] = JSON.stringify(payload);
  persistState(state);

  return { id: entryId, username: user, ...payload };
}

export async function getUploadedFile(storageKey: string): Promise<{
  buffer: Buffer;
  filename: string;
  mimeType: string;
} | null> {
  const state = loadState();
  if (pruneExpiredFiles(state)) {
    persistState(state);
  }

  const key = decodeURIComponent(storageKey);
  const meta = state.files[key];

  const mem = getMemoryFiles().get(key);
  if (mem) {
    return {
      buffer: mem,
      filename: meta?.filename || key.replace(/^\d+_/, ""),
      mimeType: meta?.mimeType || "application/octet-stream",
    };
  }

  try {
    const filePath = path.join(UPLOAD_DIR, key);
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      getMemoryFiles().set(key, buffer);
      return {
        buffer,
        filename: meta?.filename || key.replace(/^\d+_/, ""),
        mimeType: meta?.mimeType || "application/octet-stream",
      };
    }
  } catch {
    // Not readable on disk
  }

  if (meta?.blobUrl) {
    try {
      const res = await fetch(meta.blobUrl);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        getMemoryFiles().set(key, buf);
        return {
          buffer: buf,
          filename: meta.filename,
          mimeType: meta.mimeType,
        };
      }
    } catch {
      // Blob fetch failed
    }
  }

  return null;
}

export function deleteClip(username: string, clipId: string): boolean {
  const state = loadState();
  const user = normalizeUsername(username);
  const id = decodeURIComponent(clipId);
  const board = state.boards[user];
  if (!board || !(id in board)) return false;

  const rawVal = board[id];
  if (rawVal.startsWith("{")) {
    try {
      const parsed = JSON.parse(rawVal) as Partial<FileClipPayload>;
      if (parsed.type === "file" && parsed.url) {
        const key = decodeURIComponent(parsed.url.split("/").pop() || "");
        delete state.files[key];
        getMemoryFiles().delete(key);
        const filePath = path.join(UPLOAD_DIR, key);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  delete board[id];
  if (Object.keys(board).length === 0) {
    delete state.boards[user];
  }
  persistState(state);
  return true;
}

export function clearBoard(username: string): void {
  const state = loadState();
  const user = normalizeUsername(username);
  const board = state.boards[user];
  if (!board) return;

  for (const rawVal of Object.values(board)) {
    if (rawVal.startsWith("{")) {
      try {
        const parsed = JSON.parse(rawVal) as Partial<FileClipPayload>;
        if (parsed.type === "file" && parsed.url) {
          const key = decodeURIComponent(parsed.url.split("/").pop() || "");
          delete state.files[key];
          getMemoryFiles().delete(key);
          const filePath = path.join(UPLOAD_DIR, key);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  delete state.boards[user];
  persistState(state);
}
