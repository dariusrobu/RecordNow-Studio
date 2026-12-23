# Local narration in RecordNow Studio

Open **Sound → Voice-over**, pick a macOS voice, write the script, and choose
**Preview voice → Add voice-over**. You can also record or import audio.

## Previous VoiceStudio integration (not exposed in Studio)

The previous integration relied on [VoiceStudio](https://github.com/debpalash/VoiceStudio#platforms)
as a separate app.
Set up OmniVoice in VoiceStudio's Model Manager, review and accept its
license if appropriate, and ensure the [local REST service](https://github.com/debpalash/VoiceStudio/blob/main/docs/agentic-voice.md)
is running on `127.0.0.1:3900`. RecordNow only contacts that loopback
endpoint on an explicit voice-generation request; no remote backend is
configured. Use the local VoiceStudio backend, not a cloud provider.
Installing or downloading VoiceStudio and its models is a separate step.
RecordNow does not bundle them. Initial model setup and inference can take
time. The installed macOS voices remain available without VoiceStudio.

[OmniVoice's code is Apache-2.0, but its official pretrained weights are CC BY-NC](https://huggingface.co/k2-fsa/OmniVoice#license).
Do not choose OmniVoice for monetized content or client work without
verifying your rights. For a different workflow, generate narration with an
appropriately licensed engine and import its audio file.
