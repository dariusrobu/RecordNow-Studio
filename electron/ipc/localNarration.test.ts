import { expect, it } from "vitest";
import { renderNarration } from "./localNarration";
it("rejects empty scripts before generating audio", async () => {
 await expect(renderNarration("System voice", " ")).rejects.toThrow("5000");
});
