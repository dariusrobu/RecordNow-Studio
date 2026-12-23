import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { doNotTrack, sendUsagePing } from "./usage-ping";
it("disables upstream usage analytics even when the opt-out variable is absent", () => {
 expect(doNotTrack({})).toBe(true);
 expect(doNotTrack({DO_NOT_TRACK:"0"})).toBe(true);
});
it("never sends a usage ping", async () => {
 const dir = mkdtempSync(join(tmpdir(),"recordnow-no-analytics-"));
 const fakeFetch = vi.fn(async () => ({ok:true}));
 try {
  await sendUsagePing(dir,{version:"2.5.0",os:"darwin",arch:"arm64",channel:"dmg",surface:"app"},{},new Date(),fakeFetch);
  expect(fakeFetch).not.toHaveBeenCalled();
 } finally { rmSync(dir,{recursive:true,force:true}); }
});
