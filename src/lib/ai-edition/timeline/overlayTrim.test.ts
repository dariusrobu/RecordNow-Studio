import { expect, test } from "vitest";
import { fitVideoOverlaySpan } from "./overlayTrim";

test("left trim slips source by the same amount, with a bound at source zero", () => {
	expect(fitVideoOverlaySpan(2000, 4000, 0, 3000, 6000, 2600, 4000, "l"))
		.toEqual({ startMs: 2600, endMs: 4000, sourceInMs: 600 });
	expect(fitVideoOverlaySpan(2600, 4000, 600, 3000, 6000, 1000, 4000, "l"))
		.toEqual({ startMs: 2000, endMs: 4000, sourceInMs: 0 });
});

test("moving or trimming the right edge does not change source-in", () => {
	expect(fitVideoOverlaySpan(2600, 4000, 600, 3000, 6000, 3200, 4600, "move"))
		.toEqual({ startMs: 3200, endMs: 4600, sourceInMs: 600 });
	expect(fitVideoOverlaySpan(3200, 4600, 600, 3000, 6000, 3200, 5900, "r"))
		.toEqual({ startMs: 3200, endMs: 5600, sourceInMs: 600 });
});
