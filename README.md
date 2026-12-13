---
title: Netflix IPTV Player
emoji: 📺
colorFrom: red
colorTo: gray
sdk: docker
app_port: 3000
pinned: false
---

# IPTV Web Player

A lightweight, zero-dependency Node.js IPTV web player with a Netflix-style modern UI, an enhanced classic sidebar UI, live EPG schedules, Android TV & mobile support, and a hardened built-in CORS/HLS streaming proxy.

## Features

- **Modern Theater UI (`/`):** Auto-rotating hero billboard, horizontal category carousels with channel logos, live search, Favorites (`My List`), Recently Watched history, All Countries/Playlists browser, and a fullscreen theater player with a transparent Quick Channel Switcher drawer, source/audio/quality switching, and Picture-in-Picture.
- **Live EPG & TV Guide:** Fetches Indian XMLTV schedules (`epgshare01` + `epg.pw`) to show **On Now** program titles, elapsed/total duration, progress bars, a 3.5s TV-style Channel Zap OSD, and a 6-hour **📺 TV Guide** modal.
- **Classic Sidebar UI (`/legacy`):** Fast, lightweight sidebar player with channel logos, EPG schedules, Favorites & Movies tabs, Audio/Quality selectors, Prev/Next/Fullscreen controls, and responsive mobile layout.
- **Android TV & Mobile Ready:** D-Pad remote navigation (`Arrow` keys + `Enter` + `Back`/`Escape`), **TV Lite Mode** (auto-enabled on JioPages/Android TV or via `/?tv=1`), iOS/Android fullscreen support, mobile bottom navigation bar, and PWA installability (`manifest.json`).
- **Hardened HLS/CORS Proxy (`/proxy?url=...`):** Rewrites `.m3u8` manifests and proxies media segments with persistent `keepAlive` connections, per-IP rate limiting, and private-IP SSRF protection.
- **Live Playlist Sync & Persistent Import:** Syncs live channels from `iptv-org` (`tel.m3u`), checks stream health on demand, and persists custom `.m3u` / `.m3u8` streams in `localStorage`.

## Tech Stack

- **Frontend:** HTML5, Vanilla JavaScript, Tailwind CSS (CDN), self-hosted [hls.js](file:///c:/Users/lenovo/OneDrive/Documents/My%20Projects/iptv/assets/hls.min.js) (`/assets/hls.min.js`), PWA (`manifest.json`)
- **Backend:** Node.js (`>=18.0.0`) using built-in modules (`http`, `https`, `fs`, `path`, `dns`, `net`, `zlib`) — no `npm install` required
- **Container:** Docker (`node:20-alpine`)

## Project Structure

```text
.
├── assets/
│   ├── hls.min.js        # Self-hosted hls.js library
│   └── icon.svg          # PWA app icon
├── manifest.json         # PWA web app manifest
├── player.html           # Modern IPTV player UI (served at /)
├── player-backup.html    # Enhanced Classic sidebar UI (served at /legacy)
├── scripts/
│   └── serve.js          # HTTP server, CORS/HLS proxy, EPG cache, and JSON APIs
├── streams/              # Local .m3u channel playlists
├── temp/data/            # Optional channel, feed, language, and category metadata
├── package.json
├── Dockerfile
└── .dockerignore
```

## Getting Started

### Run with Node.js

```bash
npm start
# or
node scripts/serve.js
```

Environment variables (optional):
- `PORT` — port to listen on (default: `3000`)
- `HOST` — host interface to bind (default: `0.0.0.0`)
- `ALLOW_PRIVATE_PROXY` — set to `true` to allow proxying private/local IP streams (default: blocked)

### Run with Docker

```bash
docker build -t iptv-player .
docker run -d -p 3000:3000 --name iptv-player iptv-player
```

### Access

- **Modern Player:** `http://localhost:3000`
- **Android TV (TV Lite Mode):** `http://localhost:3000/?tv=1`
- **Classic UI:** `http://localhost:3000/legacy`

## Server Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /` | Modern IPTV player |
| `GET /legacy` | Enhanced Classic sidebar player |
| `GET /proxy?url=...` | Rate-limited, SSRF-protected CORS & HLS proxy |
| `GET /api/curated?type=telugu\|wildlife\|kids\|movies` | Curated channel lists with logos |
| `GET /api/epg/now` | Currently airing EPG program & progress per channel |
| `GET /api/epg/guide` | Upcoming 6-hour TV Guide schedules |
| `GET /api/playlists` | List `.m3u` files in `streams/` |
| `GET /api/channels?playlist=in.m3u` | Enriched channels for a playlist |
| `GET /api/languages` | Available languages |
| `GET /api/categories` | Available categories |
