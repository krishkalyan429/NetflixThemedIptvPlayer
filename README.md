# IPTV Web Player

A lightweight, zero-dependency Node.js IPTV web player with a Netflix-style modern UI, a classic sidebar UI, and a built-in CORS/HLS streaming proxy.

## Features

- **Modern Theater UI (`/`):** Auto-rotating hero billboard, horizontal category carousels, live search, Favorites (`My List`), Recently Watched history (`localStorage`), and a fullscreen theater player with source/audio/quality switching and Picture-in-Picture.
- **Classic Sidebar UI (`/legacy`):** Browse all `.m3u` playlists in `streams/` with language and category filters.
- **Built-in HLS/CORS Proxy (`/proxy?url=...`):** Rewrites `.m3u8` manifests and proxies media segments so streams play in the browser without CORS errors.
- **Live Playlist Sync & Custom Import:** Syncs live channels from `iptv-org` (`tel.m3u`), checks stream health on demand, and supports pasting or uploading custom `.m3u` / `.m3u8` streams.
- **Mobile-Ready:** Responsive mobile layout with a bottom navigation bar plus a desktop **Mobile View** preview toggle.

## Tech Stack

- **Frontend:** HTML5, Vanilla JavaScript, Tailwind CSS (CDN), [hls.js](https://github.com/video-dev/hls.js/) (CDN)
- **Backend:** Node.js (`>=18.0.0`) using built-in modules (`http`, `https`, `fs`, `path`) — no `npm install` required
- **Container:** Docker (`node:20-alpine`)

## Project Structure

```text
.
├── player.html           # Modern IPTV player UI (served at /)
├── player-backup.html    # Classic sidebar UI (served at /legacy)
├── scripts/
│   └── serve.js          # HTTP server, CORS/HLS proxy, and JSON APIs
├── streams/              # Local .m3u channel playlists
├── temp/data/            # Channel, feed, language, and category metadata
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

### Run with Docker

```bash
docker build -t iptv-player .
docker run -d -p 3000:3000 --name iptv-player iptv-player
```

### Access

- **Modern Player:** `http://localhost:3000`
- **Classic UI:** `http://localhost:3000/legacy`

## Server Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /` | Modern IPTV player |
| `GET /legacy` | Classic sidebar player |
| `GET /proxy?url=...` | CORS & HLS `.m3u8` / segment proxy |
| `GET /api/curated?type=telugu\|wildlife\|kids\|movies` | Curated channel lists |
| `GET /api/playlists` | List `.m3u` files in `streams/` |
| `GET /api/channels?playlist=in.m3u` | Enriched channels for a playlist |
| `GET /api/languages` | Available languages |
| `GET /api/categories` | Available categories |
