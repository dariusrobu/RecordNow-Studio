<p align="center">
  <img src="public/recordnow-studio.png" width="100" alt="RecordNow Studio icon">
</p>

<h1 align="center">RecordNow Studio</h1>
<p align="center">A focused desktop screen recorder and editor for product demos, tutorials, and short-form videos.</p>

<p align="center">
  <img alt="macOS Apple silicon" src="https://img.shields.io/badge/macOS-Apple%20silicon-black">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-black">
</p>

## Features

- Screen recording and media import into a timeline-based editor.
- Manual zoom, dynamic camera movement, and cursor-aware zoom for recordings with cursor data.
- Image and video overlays with position, size, timing, and trimming controls.
- A media library, backgrounds, frame styles, and flexible aspect ratios, including vertical 9:16.
- Music tracks, voice-over controls, editable captions, and SRT export.
- MP4 export for sharing your finished video.

## Project status

RecordNow Studio is an independent open-source development preview. The current development target is macOS on Apple silicon. The public preview uses built-in macOS narration voices; custom reference-voice assets are not included. Some capabilities are still being verified; other platforms are not claimed as supported by this fork. A redistributable installer will be provided only after packaging and dependency-license checks are complete.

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

Local transcription additionally needs the Whisper native helper; see the native-build scripts and [engineering notes](technical-documentation/engineering/build-and-packaging.md). Native dependencies are acquired or built locally; they are not included as cached binaries. A clean-machine build and distributable package have not yet been verified for this fork.

## Compatibility

Save or export new projects with the `.recordnow` extension. Existing project imports remain supported; some internal identifiers and file formats are retained for compatibility. Usage analytics and automatic update checks are disabled in this independent preview.

## About this fork

RecordNow Studio is based on [OpenScreen](https://github.com/getopenscreen/openscreen), version 2.5.0 (upstream commit `3da34992a33dfa6392370dc31619cc252c1e3386`).

The original project was created by Siddharth Vaddem and continued by the OpenScreen contributors. RecordNow Studio builds on that codebase with a revised editing interface and its own workflow for media overlays, narration, captions, and short-form video creation. It is an independent fork, not an official OpenScreen release.

## License

The source is distributed under the MIT license. Original copyright and license notices are retained in [LICENSE](LICENSE). See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for dependencies and third-party components, which may have their own licensing terms.
