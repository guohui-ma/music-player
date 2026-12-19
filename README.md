<p align="center">
  <img src="Resources/AppIcon.png" width="128" alt="Music Bridge App Icon" />
</p>

<h1 align="center">Music Bridge</h1>

<p align="center">
  A native macOS local lossless music player inspired by classic iPod hardware and frosted-glass macOS design.
</p>

## Screenshots

### Library & iPod classic (2008)
![Music Bridge Library](docs/screenshots/library.png)

### Apple Music-Style Word-by-Word Lyrics
![Apple Music Lyrics](docs/screenshots/lyrics.png)

## Features
- **Native macOS App**: Built with Swift (`AppKit`, `WKWebView`, `AVFoundation`) and zero external runtime dependencies.
- **Lossless Audio & Metadata**: Supports `FLAC`, `ALAC`, `M4A`, `MP3`, `WAV`, `AIFF`, `AAC` with native FLAC `STREAMINFO` / `VORBIS_COMMENT` / `PICTURE` parsing for embedded cover art, album info, sample rate/bit depth, and lyrics.
- **iPod classic (2008) Interactive Panel**: Realistic brushed aluminum body with recessed display, `Now Playing` / `Summary` toggle (`MENU`), playback controls (`⏮` / `▶⏸` / `⏭`), and scroll-wheel volume control.
- **Apple Music-Style Word-by-Word Lyrics**: Smooth 60fps character-by-character lyric illumination with blurred album art backdrop and click-to-seek.

## Build & Run
```bash
chmod +x build.sh
./build.sh
open MusicBridge.app
```
