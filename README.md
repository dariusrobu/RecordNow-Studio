<p align="center">
  <img src="public/recordnow-studio.png" width="100" alt="RecordNow Studio icon">
</p>

<h1 align="center">RecordNow Studio</h1>
<p align="center">A focused desktop screen recorder and editor for product demos, tutorials, and short-form videos.</p>

<p align="center">
  <img alt="macOS Apple silicon" src="https://img.shields.io/badge/macOS-Apple%20silicon-black">
  <img alt="Windows x64" src="https://img.shields.io/badge/Windows-x64-black">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-black">
</p>

## Download — public beta

<p align="center">
  <a href="https://github.com/dariusrobu/RecordNow-Studio/releases/download/v2.5.0-beta.1/RecordNow-Studio-arm64.dmg"><img alt="Download for macOS" src="https://img.shields.io/badge/Download-macOS%20Apple%20Silicon-black?style=for-the-badge"></a>
  <a href="https://github.com/dariusrobu/RecordNow-Studio/releases/download/v2.5.0-beta.1/RecordNow-Studio-Setup-x64.exe"><img alt="Download for Windows" src="https://img.shields.io/badge/Download-Windows%20x64-black?style=for-the-badge"></a>
</p>

- **macOS 13 or later (Apple silicon):** open the DMG and drag RecordNow Studio to Applications.
- **Windows x64 (Intel/AMD):** open the EXE and follow the installer. Windows ARM64 and Intel Macs are not included in this beta.
- **Important:** these are test builds, not a production release. The macOS app is ad-hoc signed but not notarized; the Windows installer is unsigned. Your OS may warn or block installation. Verify the SHA-256 checksum and the official repository before proceeding; do not disable system security. [macOS guidance](https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unidentified-developer-mh40616/mac) · [Windows SmartScreen guidance](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation).

[Release notes, checksums and dependency source bundle](https://github.com/dariusrobu/RecordNow-Studio/releases/tag/v2.5.0-beta.1) · [Report a bug](https://github.com/dariusrobu/RecordNow-Studio/issues/new)

The installers use [FFmpeg](https://ffmpeg.org/) under the LGPL (macOS: 2.1 or later; Windows: 3 or later). Corresponding FFmpeg source archives, build configuration, and WebAssembly demuxer source are available in the release's `RecordNow-Studio-third-party-sources.tar.gz` asset.

## Features

- Screen recording and media import into a timeline-based editor.
- Manual zoom, dynamic camera movement, and cursor-aware zoom for recordings with cursor data.
- Image and video overlays with position, size, timing, and trimming controls.
- A media library, backgrounds, frame styles, and flexible aspect ratios, including vertical 9:16.
- Music tracks, voice-over controls, editable captions, and SRT export.
- MP4 export for sharing your finished video.

## Project status

RecordNow Studio is an independent open-source development preview. The Apple silicon and Windows x64 beta packages were built and checked on GitHub Actions. The macOS disk image mounted and its packaged command-line entry point launched; the Windows installer installed and its packaged command-line entry point launched on a Windows runner. Full screen recording, editing, export, and permissions workflows still need manual testing on both systems. The public preview uses built-in macOS narration voices; custom reference-voice assets are not included. See [the beta test checklist](BETA-TESTING.md).

## Build from source (macOS)

Development prerequisites: Node 22.22.1, npm 10.9.4, full Xcode, and Rust installed through rustup. From a checkout:

```bash
npm ci
npm run build:native:mac
npm run fetch:ffmpeg:mac
npm run build:native:compositor:mac
npm run fetch:onnxruntime
npm run dev
```

Local transcription additionally needs the Whisper native helper; see the native-build scripts and [engineering notes](technical-documentation/engineering/build-and-packaging.md). Native dependencies are acquired or built locally; they are not included as cached binaries. The manual beta workflow builds the macOS and Windows packages on GitHub runners; see [GitHub Actions](https://github.com/dariusrobu/RecordNow-Studio/actions).

## Compatibility

Save or export new projects with the `.recordnow` extension. Existing project imports remain supported; some internal identifiers and file formats are retained for compatibility. Usage analytics and automatic update checks are disabled in this independent preview.

## About this fork

RecordNow Studio is based on [OpenScreen](https://github.com/getopenscreen/openscreen), version 2.5.0 (upstream commit `3da34992a33dfa6392370dc31619cc252c1e3386`).

The original project was created by Siddharth Vaddem and continued by the OpenScreen contributors. RecordNow Studio builds on that codebase with a revised editing interface and its own workflow for media overlays, narration, captions, and short-form video creation. It is an independent fork, not an official OpenScreen release.

## License

The source is distributed under the MIT license. Original copyright and license notices are retained in [LICENSE](LICENSE). See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for dependencies and third-party components, which may have their own licensing terms.
