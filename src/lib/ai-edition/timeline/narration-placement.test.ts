import { describe, expect, it } from "vitest";
import { fitNarrationToTimeline } from "./narration-placement";
describe("fitNarrationToTimeline", () => {
	it("keeps a valid playhead and allows music underneath", () => {
		expect(fitNarrationToTimeline(2, 2, 8, [{ kind: "music", startMs: 0, endMs: 8000 }]))
			.toEqual({ startSec: 2, spanSec: 2 });
	});
	it("puts narration before the end instead of outside the video", () => {
		expect(fitNarrationToTimeline(2.5, 3, 3, [])).toEqual({ startSec: 0.5, spanSec: 2.5 });
	});
	it("fits around an existing voice-over, and rejects if every gap is too short", () => {
		const existing = [{ kind: "voiceover", startMs: 2000, endMs: 6000 }];
		expect(fitNarrationToTimeline(2, 4, 8, existing)).toEqual({ startSec: 6, spanSec: 2 });
		expect(fitNarrationToTimeline(3, 4, 8, existing)).toBeNull();
	});
	it("fits a longer reading to the video and rejects a project with no clip", () => {
		expect(fitNarrationToTimeline(7, 0, 3, [])).toEqual({ startSec: 0, spanSec: 3 });
		expect(fitNarrationToTimeline(7, 0, 0, [])).toBeNull();
	});
});
