# Beta testing

Thank you for trying RecordNow Studio! Please use non-sensitive sample recordings and keep backups of important projects. This beta is for testing, not production work.

## Quick checklist (5–10 minutes)

1. Download the installer for your platform directly from the [beta release](https://github.com/dariusrobu/RecordNow-Studio/releases/tag/v2.5.0-beta.1) and verify its checksum with `SHA256SUMS.txt`.
2. Install and launch the app. Note any installer or OS security warnings (don't disable security features). Grant screen recording, microphone or camera permissions only for features you want to test.
3. Record your screen for 10 seconds, then stop and check the preview.
4. Split or trim the clip, add a zoom and one text/image overlay.
5. Export a vertical 9:16 MP4 and play it in a separate video player. Check picture, audio and timing.
6. Save a `.recordnow` project, close and reopen it. Try caption generation separately if desired (a local speech model may download on first use).

## Report an issue

[Open an issue](https://github.com/dariusrobu/RecordNow-Studio/issues/new) with:
- Your operating system and version, and CPU/GPU (e.g. Windows 11 / Intel or AMD, macOS 15 / M1).
- The version (2.5.0 beta 1), what you tried, expected result and actual result.
- A screenshot or error message if safe to share. Do not upload private recordings, account details or personal paths.

## What has been checked

- [macOS package build](https://github.com/dariusrobu/RecordNow-Studio/actions/runs/51394162144): ARM64 executable, signature and disk image integrity.
- macOS local smoke test: verified checksum, mounted DMG, verified app signature and ran the bundled CLI `help` entry point.
- [Windows package build](https://github.com/dariusrobu/RecordNow-Studio/actions/runs/51390234569): x64 payload and installer verified.
- [Windows installation smoke test](https://github.com/dariusrobu/RecordNow-Studio/actions/runs/51398695815): installer installed and packaged CLI `help` exited successfully.
- GUI capture, editing and export on a clean end-user system remain to be tested. The beta is not notarized/signed with developer certificates.
