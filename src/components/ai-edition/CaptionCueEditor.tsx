import { Pencil, Play } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { CaptionCue } from "@/lib/ai-edition/captions";
import { useProjectStore } from "@/lib/ai-edition/store/projectStore";
import ui from "./CaptionsPane.module.css";
import styles from "./NewEditorShell.module.css";

function timestamp(ms: number): string {
	const minutes = Math.floor(ms / 60_000);
	const seconds = Math.floor((ms % 60_000) / 1000);
	return `${minutes}:${String(seconds).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
}

export function CaptionCueEditor({
	projectId,
	cues,
	limitMs,
	onSeek,
}: {
	projectId: string;
	cues: CaptionCue[];
	limitMs: number;
	onSeek?: (sec: number) => void;
}) {
	const [editing, setEditing] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	async function save(event: FormEvent<HTMLFormElement>, cue: CaptionCue) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const startMs = Math.round(Number(data.get("start")) * 1000);
		const endMs = Math.round(Number(data.get("end")) * 1000);
		const text = String(data.get("text") ?? "").trim();
		if (
			!text ||
			!Number.isFinite(startMs) ||
			!Number.isFinite(endMs) ||
			startMs < 0 ||
			startMs >= endMs ||
			endMs > limitMs
		) {
			setError("Enter text and a time range within the video. End must be after start.");
			return;
		}
		if (
			cues.some(
				(other) => other.editKey !== cue.editKey && other.startMs < endMs && other.endMs > startMs,
			)
		) {
			setError("This time range overlaps another caption.");
			return;
		}
		const { editKey, rawStart, rawEnd } = cue;
		const store = useProjectStore.getState();
		if (
			store.document?.project.id !== projectId ||
			!editKey ||
			rawStart === undefined ||
			rawEnd === undefined
		) {
			setError("This caption changed. Close the editor and select the line again.");
			return;
		}
		setSaving(true);
		setError("");
		try {
			const ok = await store.saveDocument(
				{
					...store.document,
					captionEdits: {
						...store.document.captionEdits,
						[editKey]: { text, startDelta: startMs - rawStart, endDelta: endMs - rawEnd },
					},
				},
				{ history: true },
			);
			if (ok) setEditing(null);
			else setError("Could not save this caption. Your edits are still here.");
		} finally {
			setSaving(false);
		}
	}
	return (
		<div className={ui.cueEditor}>
			<h3>
				Edit captions <span>{cues.length}</span>
			</h3>
			<p className={ui.hint}>Select a line to change its text and timing.</p>
			<ol className={ui.cueList}>
				{cues.map((cue, index) => {
					const key = cue.editKey ?? cue.id;
					return (
						<li key={key} className={ui.cue}>
							<div className={ui.cueLine}>
								{onSeek ? (
									<button
										type="button"
										className={ui.timeButton}
										title="Jump to caption"
										aria-label={`Jump to caption ${index + 1}`}
										onClick={() => onSeek(cue.startMs / 1000)}
									>
										<Play size={11} /> {timestamp(cue.startMs)}
									</button>
								) : (
									<time>{timestamp(cue.startMs)}</time>
								)}
								<button
									type="button"
									className={ui.editButton}
									aria-label={`Edit caption ${index + 1}`}
									aria-expanded={editing === key}
									disabled={!cue.editKey || saving}
									onClick={() => {
										setEditing(editing === key ? null : key);
										setError("");
									}}
								>
									<Pencil size={12} /> Edit
								</button>
							</div>
							{editing === key ? (
								<form className={ui.form} onSubmit={(event) => void save(event, cue)}>
									<label>
										Caption text
										<textarea name="text" defaultValue={cue.text} rows={2} required />
									</label>
									<div className={ui.range}>
										<label>
											Start (s)
											<input
												name="start"
												type="number"
												step={0.001}
												min={0}
												defaultValue={cue.startMs / 1000}
												required
											/>
										</label>
										<label>
											End (s)
											<input
												name="end"
												type="number"
												step={0.001}
												min={0}
												defaultValue={cue.endMs / 1000}
												required
											/>
										</label>
									</div>
									<p className={ui.hint}>Times follow the timeline ruler.</p>
									{error && (
										<p className={ui.error} role="alert">
											{error}
										</p>
									)}
									<div className={ui.formActions}>
										<button
											type="button"
											className={styles.btn}
											disabled={saving}
											onClick={() => setEditing(null)}
										>
											Cancel
										</button>
										<button
											type="submit"
											className={`${styles.btn} ${styles.btnPrimary}`}
											disabled={saving}
										>
											{saving ? "Saving…" : "Save caption"}
										</button>
									</div>
								</form>
							) : (
								<p>{cue.text}</p>
							)}
						</li>
					);
				})}
			</ol>
		</div>
	);
}
