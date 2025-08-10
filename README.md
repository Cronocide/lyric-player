# Lyric Player

[![Build Status](https://jenkins.cronocide.net/buildStatus/icon?job=git.cronocide.net%2Flyric-player%2Fmaster&subject=Jenkins%20Build)](https://jenkins.cronocide.net/job/git.cronocide.net/job/lyric-player/job/master/)

<p align="center">
  <img src="/screenshot.png" />
</p>

A minimal React + Vite app that plays an M4A file with synchronized lyrics from a `.lrc` file.

## Build with Docker (recommended)

Production build served by Nginx (binds to `http://localhost:8080`):

```bash
ACTION=cicd_build ./build.sh
```

## Run locally (no Docker)

```bash
npm install
npm run dev
```

Open the URL shown in your terminal.

### Build locally

```bash
npm run build
npm run preview
```

## Notes

- Supports multiple time tags per line and `[offset:ms]`.
- Click a lyric line to seek to that timestamp.
- Uses native M4A browser playback.

## Justification

I had ChatGPT throw this together to test out the [vibe-transcriber](https://github.com/cronocide/vibe-transcriber) I also had it build.