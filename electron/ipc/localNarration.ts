import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
const say = promisify(execFile);
export async function localVoices() {
	if (process.platform !== "darwin") return [];
	const { stdout } = await say("/usr/bin/say", ["-v", "?"]);
	return [
		...new Set(
			stdout.split("\n").flatMap((line) => {
				const match = line.match(/^(.+?)\s+([a-z]{2,3}_\S+)\s+#/);
				return match ? [match[1].trim()] : [];
			}),
		),
	];
}
export async function renderNarration(voice: string, script: string) {
	if (typeof script !== "string" || !script.trim() || script.length > 5000)
		throw Error("Enter up to 5000 characters of narration.");
	if (!(await localVoices()).includes(voice)) throw Error("Select an available voice.");
	const dir = await mkdtemp(join(tmpdir(), "recordnow-"));
	try {
		const input = join(dir, "script.txt"),
			output = join(dir, "voice.wav");
		await writeFile(input, script, { mode: 0o600 });
		await say(
			"/usr/bin/say",
			["-v", voice, "-f", input, "-o", output, "--data-format=LEI16@16000"],
			{ timeout: 120000 },
		);
		const data = await readFile(output);
		if (data.length <= 4096) throw Error("No audio returned. Try another installed voice.");
		return data;
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}
