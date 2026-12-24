<p align="center">
  <img src="Resources/AppIcon.png" width="128" alt="Music Bridge App Icon" />
</p>

<h1 align="center">Music Bridge</h1>

<p align="center">
  A native macOS local lossless music player inspired by classic iPod hardware and frosted-glass macOS design.
</p>

## Screenshots

### Main Library & iPod classic (2008)
![Main Screen](docs/screenshots/mainscreen.png)

| Album Tracklist | All Songs & Live FFT Spectrum |
| :---: | :---: |
| ![Album Tracklist](docs/screenshots/albums%20songs.png) | ![All Songs](docs/screenshots/songs.png) |

| Immersive Centered Lyrics | Settings |
| :---: | :---: |
| ![Centered Lyrics](docs/screenshots/lyrics.png) | ![Settings](docs/screenshots/settings.png) |

## Features
- **Native macOS App**: Built with Swift (`AppKit`, `WKWebView`, `AVFoundation`, `Accelerate`) and zero external runtime dependencies.
- **Lossless Audio & Metadata**: Supports `FLAC`, `ALAC`, `M4A`, `MP3`, `WAV`, `AIFF`, `AAC` with native FLAC `STREAMINFO` / `VORBIS_COMMENT` / `PICTURE` parsing for embedded cover art, album info, sample rate/bit depth, and lyrics.
- **Library & Songs Views**: Browse by Artist → Album grid with smooth inline tracklist drawer, or switch to the top-level `Songs` view with `Artist` and `Artist / Album` sorting.
- **iPod classic (2008) & Real-Time FFT Spectrum**: Realistic brushed aluminum iPod panel with interactive Click Wheel, plus a full-width frosted Now Playing dock featuring a 22-band real-time `AVAudioEngine` + `vDSP` FFT audio spectrum visualizer.
- **Apple Music-Style Centered Lyrics**: Smooth damped-spring scrolling, single active line highlight, blurred album art backdrop, and click-to-seek.

## Build & Run
```bash
chmod +x build.sh
./build.sh
open MusicBridge.app
```
