# PushPull

> Instant link, text, and file transfer between devices on the same local network — no accounts, no installs, just scan a QR code.

[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/Tests-Vitest-6E9F18.svg)](https://vitest.dev/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)

---

## Preview

<!-- Replace these placeholders with actual screenshots or an animated GIF in docs/assets/ -->
| Desktop (Dark Mode) | Mobile Pairing & Feed |
| :---: | :---: |
| ![Desktop Screenshot Placeholder](docs/assets/desktop-preview.png) | ![Mobile Screenshot Placeholder](docs/assets/mobile-preview.png) |

> *Tip: Record a short GIF showing QR pairing + drag-and-drop / `Ctrl+V` transfer and save it as `docs/assets/demo.gif`.*

---

## Features

- **QR Code Room Pairing** — Generate a cryptographically random 8-character room code and scan the QR code from your phone to join instantly.
- **Automatic LAN IP Detection** — Even when opened on `localhost`, the server detects your local IPv4 address so scanned QR codes connect seamlessly over Wi-Fi.
- **Instant Text & Link Sharing** — Real-time sync via Socket.IO with one-click **Copy** and safe **Open** buttons for detected `http://` / `https://` links.
- **Relayed File Transfers (up to 100 MB)** — Drag-and-drop or file picker with live upload progress bars, disk streaming, and automatic cleanup when a room closes or the TTL expires.
- **Global `Ctrl+V` Paste** — Press `Ctrl+V` anywhere in a room to immediately push clipboard text or screenshots to connected devices.
- **Live Device Roster** — See all connected phones, tablets, and desktops in real time with editable nicknames.
- **Installable PWA + Web Share Target** — Install on mobile home screens and share links directly from Android apps via *Share → PushPull*.
- **Dark / Light Theme & i18n Ready** — Mobile-first Tailwind CSS interface with `react-i18next` (English default, structured for adding Turkish and other locales).

---

## Architecture

```mermaid
flowchart LR
  subgraph LAN["Local Network (Same Wi-Fi)"]
    Phone["📱 Phone Browser / PWA"]
    Desktop["💻 Desktop Browser"]
  end

  subgraph Server["PushPull Server (Node.js + Express + Socket.IO)"]
    WS["Socket.IO Hub\nRooms · Devices · Text"]
    API["REST API\n/api/rooms/:code/files\n/api/network-info"]
    Store["Temp FileStore\nDisk Streaming · TTL Cleanup"]
  end

  Phone <-->|"WebSocket (Real-time events)"| WS
  Desktop <-->|"WebSocket (Real-time events)"| WS
  Phone <-->|"HTTP Multipart Upload / Stream Download\n(x-session-token)"| API
  Desktop <-->|"HTTP Multipart Upload / Stream Download\n(x-session-token)"| API
  API <--> Store
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, `lucide-react`, `qrcode.react`, `react-i18next`, `vite-plugin-pwa` |
| **Backend** | Node.js, Express, Socket.IO, TypeScript, Multer v2, Zod, Helmet, `express-rate-limit` |
| **Shared** | TypeScript monorepo workspace (`@pushpull/shared`) for end-to-end typed events & limits |
| **Testing** | Vitest, Supertest, Testing Library (`jsdom`) |
| **DevOps** | Multi-stage Docker, Docker Compose, GitHub Actions CI |

---

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm 10+** (or **Docker** for one-command startup)

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/pushpull.git
cd pushpull

# 2. Install workspace dependencies
npm install

# 3. Start both server (port 3001) and client (port 5173)
npm run dev
```

Open `http://localhost:5173` on your computer, click **Create a room**, and scan the QR code with your phone on the same Wi-Fi network.

### One-Command Docker Run

```bash
# Optional: pass your machine's LAN IP so QR codes point to your host
PUBLIC_URL=http://192.168.1.105:3000 docker compose up --build
```

PushPull will be available at `http://localhost:3000` (and `http://<your-lan-ip>:3000`) from a single port.

---

## Configuration

Copy `.env.example` to `.env` to customize settings:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3001` (`3000` in Docker) | HTTP & WebSocket server port |
| `NODE_ENV` | `development` | Runtime mode (`development` \| `production`) |
| `PUBLIC_URL` | *(auto-detected LAN IP)* | Base URL encoded into pairing QR codes |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins in production |
| `UPLOAD_DIR` | `<os.tmpdir>/pushpull-uploads` | Temporary directory for relayed file uploads |
| `FILE_TTL_MS` | `900000` (15 min) | Auto-expiration lifetime for uploaded files |

---

## Security Highlights

- **High-Entropy Room Codes**: 8-character unambiguous alphabet generated with `crypto.randomInt` (40 bits of entropy).
- **Room-Scoped Session Tokens**: File upload and download endpoints require a `timingSafeEqual`-verified session token issued upon joining the room.
- **Safe File Handling**: Strict 100 MB size cap, blocked executable extensions (`.exe`, `.ps1`, `.bat`, etc.), randomized UUID filenames on disk, `Content-Disposition: attachment`, and `X-Content-Type-Options: nosniff`.
- **XSS & Link Hardening**: Text messages render strictly as plain text; the **Open** button validates an explicit `http:` / `https:` allowlist and opens with `rel="noopener noreferrer"`.
- **Rate Limiting**: HTTP rate limiting (`express-rate-limit`), per-socket event throttling, and `helmet` security headers.

---

## Testing & Verification

```bash
# Typecheck all workspaces
npm run typecheck

# Run all backend and frontend unit/integration tests
npm run test

# Production build (shared + server + client PWA)
npm run build
```

---

## Roadmap

- [x] **MVP**: QR room pairing, LAN IP detection, text/link sync, 100 MB relayed file transfer, live device list, dark/light theme, i18n, PWA, Docker
- [ ] **WebRTC P2P File Transfer**: Direct device-to-device DataChannel transfers (server used only for signaling)
- [ ] **End-to-End Encryption**: Client-side Web Crypto API encryption with keys exchanged via URL hash (`#key=...`)
- [ ] **Auto-Expiring Messages & Transfer History**: Configurable per-item TTLs and local history
- [ ] **Chrome Extension**: Right-click any link, text, or image → *"Send to my phone"*
- [ ] **Turkish (`tr`) Localization**: Add `client/src/i18n/locales/tr.json` and a language switcher

---

## License

This project is licensed under the [MIT License](./LICENSE).
