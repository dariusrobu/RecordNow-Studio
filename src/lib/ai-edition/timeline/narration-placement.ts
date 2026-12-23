/** Find room for generated narration without putting it past the visible video or over another take. */
export function fitNarrationToTimeline(
	seconds: number,
	playheadSec: number,
	timelineEndSec: number,
	tracks: ReadonlyArray<{ kind: string; startMs: number; endMs: number }>,
): { startSec: number; spanSec: number } | null {
	const end = Math.round(timelineEndSec * 1000);
	const duration = Math.min(end, Math.round(seconds * 1000));
	if (!Number.isFinite(duration) || duration <= 0) return null;
	const target = Math.min(end - duration, Math.max(0, Math.round(playheadSec * 1000)));
	const existing = tracks
		.filter((track) => track.kind === "voiceover" && track.startMs < end && track.endMs > 0)
		.sort((a, b) => a.startMs - b.startMs);
	let lower = 0;
	let closest: number | null = null;
	for (const upperAndNext of [...existing, { startMs: end, endMs: end }]) {
		const upper = Math.min(upperAndNext.startMs, end);
		if (upper - lower >= duration) {
			const candidate = Math.max(lower, Math.min(target, upper - duration));
			if (closest === null || Math.abs(target - candidate) < Math.abs(target - closest)) {
				closest = candidate;
			}
		}
		lower = Math.max(lower, upperAndNext.endMs);
	}
	return closest === null ? null : { startSec: closest / 1000, spanSec: duration / 1000 };
}
