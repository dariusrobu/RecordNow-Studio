# RecordNow Studio · local preview

Open **RecordNow Studio.command**. This is the public source preview. Install the pinned Node dependencies and build the native helpers before launching. Begin with a test project when trying the new features.

- **Record Screen** opens the recording selector. **Import Media** opens the file picker. **Media Library** opens imported assets without leaving the editor.
- Put a base clip on the timeline, move the playhead, then choose **Add Overlay** to select a photo or video. The file appears in a region above the base video. Use the canvas handles for position and size, the timeline for placement and duration, and Backspace to remove the selected region.
- Video overlays are silent. Add audio separately on the audio lane. Dragging a video's left edge trims from the source; moving the whole region preserves its source in-point. The right edge is bounded by the media's duration.
- Backgrounds, format ratios, frame styles, shadow levels, existing timeline and tools remain. Background animation is labeled **Wallpaper Motion**. The editor assistant, provider connections and agent tools are disabled; local transcription and narration remain available. Recording Access and the capture setup are redesigned, while actual permission prompts remain under macOS control.
- Use synthetic test media for verification; local test recordings and exports are not included in the repository.
- This local preview uses the installed Homebrew FFmpeg and is not a distributable DMG. Keep upstream attribution and notices in any release.

## Editing tools

- **Zoom from clicks** adds editable zoom regions from actual clicks in a recording with cursor tracking. Existing zooms are not overwritten. If a clip has no tracked clicks or is too short to fit a suggested shot, use **Canvas → Zoom** for a manual one.
- **Captions** opens the transcript tools. Generate locally from the recording or narration, then edit the text and timing or download SRT. Enable **Show captions** to render them into the video.
- **Sound → Add music** previews three included instrumentals or imports your own audio file. Added music lands at the playhead with a quiet default level. Select it on the timeline for **Output level**, fades and looping. Bundled scores and license are in `public/studio-music`; regenerate with `python3 scripts/generate-studio-music.py`.
- **Sound → Voice-over** uses built-in macOS voices. You can also import your own audio.
