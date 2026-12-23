import { readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseDocumentFile } from "@/lib/ai-edition/schema";
import { formatSubtitleFile, subtitleCuesForExport } from "@/lib/ai-edition/captions/subtitleFile";
import { patchCaptionSettings } from "@/lib/ai-edition/captions/settings";
import { buildSceneDescription } from "./sceneDescription";
it.skipIf(!process.env.RECORDNOW_SAMPLE)(
	"reopens edited narration and projects it to both outputs",
	() => {
		const doc = parseDocumentFile(JSON.parse(readFileSync(process.env.RECORDNOW_SAMPLE!, "utf8")));
		const cues = subtitleCuesForExport(doc);
		expect(cues[0]).toMatchObject({ text: "Edited short test.", startSec: 0.1 });
		const scene = buildSceneDescription(patchCaptionSettings(doc, { enabled: true }));
		expect(JSON.stringify(scene.annotations)).toContain(cues[0].text);
		writeFileSync("verification/voice.srt", formatSubtitleFile(cues, "srt"));
		writeFileSync("/tmp/rn-export-scene.json", JSON.stringify(scene));
	},
);
