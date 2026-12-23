export type OverlayDragMode = "move" | "l" | "r";

/** Time on the editor ruler and the source in-point are integer milliseconds. */
export function fitVideoOverlaySpan(
	start: number, end: number, sourceIn: number, duration: number | undefined, total: number,
	requestedStart: number, requestedEnd: number, mode: OverlayDragMode,
): { startMs: number; endMs: number; sourceInMs: number } {
	if (mode === "l") {
		const next = Math.max(0, start - sourceIn, Math.min(end - 1, requestedStart));
		return { startMs: next, endMs: end, sourceInMs: sourceIn + next - start };
	}
	if (mode === "r") {
		// If a legacy file cannot be probed, don't grow beyond its known placed span.
		const last = duration === undefined ? end : start + Math.max(1, duration - sourceIn);
		return { startMs: start, endMs: Math.min(total, last, Math.max(start + 1, requestedEnd)), sourceInMs: sourceIn };
	}
	const length = end - start;
	const next = Math.max(0, Math.min(total - length, requestedStart));
	return { startMs: next, endMs: next + length, sourceInMs: sourceIn };
}
