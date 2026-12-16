<div align="center">

<img src="public/qry-logo.png" alt="QryBoard Logo" width="96" height="96" />

# QryBoard

**Cross-device QR clipboard and file transfer across Android, Web, and Chrome.**

Move text, links, photos, PDFs, and files between your Android phone and any computer or tablet in seconds.

[![Live Website](https://img.shields.io/badge/Live-qryboard.vercel.app-3122DD?style=for-the-badge&logo=vercel&logoColor=white)](https://qryboard.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-15-0A0A0A?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Chrome Extension](https://img.shields.io/badge/Chrome-MV3%20Extension-3122DD?style=for-the-badge&logo=googlechrome&logoColor=white)](https://qryboard.vercel.app/extension)

[Open Live App](https://qryboard.vercel.app/) · [Chrome Extension](https://qryboard.vercel.app/extension) · [API Reference](#-api-reference) · [Local Setup](#-local-development)

</div>

---

## Overview

QryBoard is a three-part cross-device sharing system built for fast everyday handoffs between mobile and desktop:

1. **Android App** — Scan a QR code once, or share text and files straight from any app, notification shortcut, or selection menu.
 
<img width="786" height="1600" alt="WhatsApp Image 2026-12-16 at 6 40 48 PM" src="https://github.com/user-attachments/assets/b0d308f3-e940-4899-a71f-7557f831467b" />
  <img width="786" height="1600" alt="WhatsApp Image 2026-12-16 at 6 40 04 PM (1)" src="https://github.com/user-attachments/assets/518efd60-bfaa-4b28-925a-97f181f33296" />
<img width="786" height="1600" alt="WhatsApp Image 2026-12-16 at 6 40 04 PM (2)" src="https://github.com/user-attachments/assets/19ec6cbb-dd60-42c5-a858-4263e944dead" />

3. **Web App (`qry-web`)** — Live clipboard board with QR pairing, built-in PDF/media/code viewer, drag-and-drop radial file converter, AI text tools, and history.
<img width="1582" height="851" alt="image" src="https://github.com/user-attachments/assets/15c9afed-4b80-482f-b82e-5e9d4dedbf8e" />

<img width="1862" height="857" alt="image" src="https://github.com/user-attachments/assets/ac29fdd0-6bb3-4508-a28e-42f7a5f66553" />


4. **Chrome Extension** — Manifest V3 toolbar popup (`800×580` landscape) and Chrome Side Panel with one-click current tab URL sending.
<img width="1385" height="945" alt="image" src="https://github.com/user-attachments/assets/70b286b9-b878-4fb1-9368-12d9843aec1f" />
 
<img width="1618" height="841" alt="image" src="https://github.com/user-attachments/assets/2bc41272-4e8d-4caa-b9e5-543a02289e96" />

---

## How It Works

```text
┌──────────────────────┐      1. Scan QR / Direct Target       ┌──────────────────────────┐
│   Android App        │ ────────────────────────────────────▶ │   QryBoard Web / API     │
│  • Camera QR Scanner │      POST /post/:username/:clipId     │  • Displays QR & Recent  │
│  • Share / Select    │ ◀──────────────────────────────────── │  • Views & Converts      │
│  • Inbox & Downloads │      2. Live Sync (GET /data/:user)   │  • Serves File Downloads │
└──────────────────────┘                                       └──────────────────────────┘
                                                                             ▲
                                                                             │ 3. Toolbar / Side Panel
                                                               ┌─────────────┴────────────┐
                                                               │   Chrome Extension       │
                                                               │  • Landscape Popup       │
                                                               │  • Side Panel & Tab URL  │
                                                               └──────────────────────────┘
```

1. **Open the website** and choose a **username** — QryBoard displays your scannable QR code.
2. **Scan the code** with the QryBoard Android app to lock onto the board and save the server address.
3. **Type, paste, or attach** text, links, photos, or files, then tap **Send**.
4. **Access anywhere** — items appear on the board immediately, ready to copy, view, convert, or download.

> **Direct Target Mode:** For repeated use without scanning every time, set a **Fixed Clip ID** (e.g. `username/desk1`) and send directly with one tap.

---

## Screenshots

> Add your screenshots into `docs/screenshots/` using the filenames below and uncomment the image tags to display them in this gallery.

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Web Clipboard &amp; QR Board</strong><br />
      <!-- <img src="docs/screenshots/web-board.png" alt="QryBoard Web Board" width="100%" /> -->
      <sub><code>docs/screenshots/web-board.png</code></sub>
    </td>
    <td align="center" width="50%">
      <strong>Radial File Conversion Wheel</strong><br />
      <!-- <img src="docs/screenshots/conversion-wheel.png" alt="Radial File Conversion Wheel" width="100%" /> -->
      <sub><code>docs/screenshots/conversion-wheel.png</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>Android App (Scanner &amp; Inbox)</strong><br />
      <!-- <img src="docs/screenshots/android-app.png" alt="QryBoard Android App" width="100%" /> -->
      <sub><code>docs/screenshots/android-app.png</code></sub>
    </td>
    <td align="center" width="50%">
      <strong>Chrome Extension (Landscape &amp; Side Panel)</strong><br />
      <!-- <img src="docs/screenshots/chrome-extension.png" alt="QryBoard Chrome Extension" width="100%" /> -->
      <sub><code>docs/screenshots/chrome-extension.png</code></sub>
    </td>
  </tr>
</table>

---

## Features Across All 3 Platforms

### Android App

**Home & Sending**
- Built-in QR scanner that remembers scanned devices and automatically releases the camera when you leave Home
- Text compose box with **Paste**, **Clear**, and **Send**
- File attachments up to **4 MB**, with large photos compressed automatically before upload

**Received Items**
- Inbox with live sync, manual refresh, and **All**, **Saved**, and **Files** filters
- Unsaved items auto-delete after **5 minutes**, while saved items are kept
- Built-in file viewer supporting image zoom, text & code reading, **Open With**, **Share**, and **Save to Downloads**

**Sending From Other Apps**
- Android's **Share** menu (`ACTION_SEND`)
- System text-selection menu (`⋮`)
- Persistent notification shortcuts for sending copied text or uploading a file

**History, Devices & Settings**
- Send history with **Copy**, **Resend**, **Delete**, and **Clear All**
- Saved devices you can name, edit, and switch between in 1 tap
- Dark mode, notification shortcut toggle, **How to Use** guide, and **About** page

---

### Website (`qry-web`)

**Sharing & Pairing**
- Scannable QR code alongside the compose box and a **Recent** feed refreshing every **5 seconds**
- Username selection on startup and instant switching via header, `/u/[username]`, or `/[username]/[clipId]`
- Supports text, URLs, and multipart file uploads up to **4.5 MB**
- Temporary web uploads (`/upload/:username`) expire after **2 minutes** with a live countdown; items sent via `/post/:username/:clipId` remain until deleted (subject to server/Blob storage)

**Built-in Viewer & Radial File Converter**
- Universal in-browser viewer for **Images**, **PDFs** (canvas page navigation & zoom via `pdfjs-dist`), **Video**, **Audio**, **Text**, and **Code/JSON**
- **Drag and drop** any file anywhere on the page (or click **Convert** on an attachment or received file) to open the **Radial Conversion Wheel**
- **100% client-side conversions** tailored to the uploaded file type:
  - **Images:** `PNG` (Lossless), `WEBP`, `PDF` (A4 Doc), `JPG` (70% / 95%), `ICO`, `BMP`
  - **PDFs:** `PNG` (Rendered pages), `JPG` (70% Mail), `WEBP`, `TXT` (Text extraction), `PDF` (Optimized re-save)
  - **Text / Docs / Code:** `PDF` (A4 Doc), `TXT`, `HTML`, `MD`, `JSON`

**Extras**
- **AI Text Tools** to summarize, reformat, or extract links/JSON from any text clip
- **History**, **Saved Devices**, **Dark Mode**, and an interactive **Animated Guide** (`/how-to-use`)

---

### Chrome Extension (Manifest V3)

- Opens **https://qryboard.vercel.app/** inside an **`800×580` landscape popup** with **Zoom: Fit / 100%** toggle so both panels display side-by-side
- **Side Panel** mode keeps QryBoard docked cleanly while browsing, attaching files, or dragging and dropping
- One-click **Tab URL** button captures and pre-fills the active browser tab's link for sending
- Downloadable directly from [`/extension`](https://qryboard.vercel.app/extension) (`/api/extension-zip`) and loadable via `chrome://extensions` → **Developer mode** → **Load unpacked**

---

## Website Pages

| Route | Description |
| :--- | :--- |
| `/` | Main two-pane QR Clipboard (Recent feed + QR code + Direct Target + Compose/Upload) |
| `/u/[username]` | Direct board for a specific username |
| `/[username]/[clipId]` | Direct Target board locked to `username/clipId` |
| `/history` | Local send history (`Sent` / `Failed`, Copy, Resend, Delete, Clear All) |
| `/devices` | Saved device targets for 1-tap switching |
| `/extension` | Download `qryboard-chrome-extension.zip` + step-by-step Chrome install guide |
| `/how-to-use` | Interactive animated 3-step setup guide |
| `/settings` | Dark Mode toggle, Clear History, Extension, Guide, and About |
| `/about` | Version info, developer credit, and repository link |

---

## API Reference

All endpoints support CORS (`Access-Control-Allow-Origin: *`).

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/data/:username` | `GET` | Returns JSON map `{ [clipId]: textOrFileMetadataJson }` |
| `/post/:username/:clipId` | `POST` | Accepts text (`JSON`, `form-urlencoded`, `text/plain`) or `multipart/form-data` (`file` ≤ 4.5 MB + optional `text`); returns `413` if oversized |
| `/post/:username/:clipId` | `DELETE` | Deletes a single clip or file |
| `/upload/:username` | `POST` | Temporary web file upload (`multipart/form-data`, 2-minute TTL) |
| `/files/:filename` | `GET` | Serves file binary (`?download=1` triggers `Content-Disposition: attachment`) |
| `/clear/:username` | `DELETE` | Clears all clips and files for a user board |
| `/generate/:prompt` & `/api/generate` | `GET` / `POST` | Built-in Markdown text formatter and analyzer |
| `/api/extension-zip` | `GET` | Downloads `qryboard-chrome-extension.zip` |

---

## Technology

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Media & Conversion:** `pdfjs-dist`, `pdf-lib`, `qrcode`, `marked`, HTML5 Canvas (BMP/ICO/WebP/JPEG/PNG)
- **Backend & Hosting:** Node.js Next.js Route Handlers on **Vercel** (with optional **Vercel Blob** persistence via `BLOB_READ_WRITE_TOKEN`)
- **Extension:** Chrome Manifest V3 (`popup`, `sidePanel`, `activeTab`, clipboard permissions)

---

## Local Development

```bash
git clone https://github.com/riyazweb/qry-web.git
cd qry-web
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional Environment Variables

| Variable | Purpose |
| :--- | :--- |
| `BLOB_READ_WRITE_TOKEN` | Persists uploaded file binaries in **Vercel Blob** across serverless instances |
| `NEXT_PUBLIC_CHROME_WEB_STORE_URL` | Displays a direct **Add to Chrome** store button on `/extension` |

---

## Links

- **Website:** https://qryboard.vercel.app/
- **GitHub (web):** https://github.com/riyazweb/qry-web
- **Developer:** Riyaz (`mdriyaz`)
