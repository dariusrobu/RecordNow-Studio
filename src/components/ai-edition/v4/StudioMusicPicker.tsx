import { useEffect, useRef, useState } from "react";
import { Headphones, Music2, Plus, Upload } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const STUDIO_MUSIC = [
	{ id: "soft-focus", name: "Soft Focus", style: "Warm keys · 84 BPM" },
	{ id: "signal-bloom", name: "Signal Bloom", style: "A light synth pulse · 108 BPM" },
	{ id: "after-hours", name: "After Hours", style: "A mellow beat · 92 BPM" },
] as const;

export function StudioMusicPicker({
	disabled, onAdd, onImport,
}: {
	disabled: boolean;
	onAdd: (id: string, label: string) => Promise<boolean>;
	onImport: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [playing, setPlaying] = useState<string | null>(null);
	const [busy, setBusy] = useState<string | null>(null);
	const [error, setError] = useState("");
	const preview = useRef<HTMLAudioElement>(null);

	useEffect(() => {
		if (!open) {
			preview.current?.pause();
			setPlaying(null);
			setError("");
		}
	}, [open]);

	return (
		<Popover open={open && !disabled} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button type="button" disabled={disabled}>Add music</button>
			</PopoverTrigger>
			<PopoverContent side="right" align="start" sideOffset={10} className="w-[320px] space-y-3">
				<div className="flex items-start gap-2">
					<Music2 size={17} aria-hidden />
					<div>
						<h3 className="text-sm font-semibold">Background music</h3>
						<p className="mt-1 text-xs opacity-70">Three original instrumentals. Add at the playhead, then select the track to adjust its volume.</p>
					</div>
				</div>
				<audio ref={preview} preload="none" onEnded={() => setPlaying(null)} />
				<ul className="m-0 list-none space-y-1 p-0">
					{STUDIO_MUSIC.map((track) => (
						<li key={track.id} className="flex items-center gap-2 rounded-lg border px-2 py-2">
							<div className="min-w-0 flex-1">
								<div className="text-sm font-medium">{track.name}</div>
								<div className="text-xs opacity-70">{track.style}</div>
							</div>
							<button
								type="button"
								className="rounded border p-1.5"
								aria-label={playing === track.id ? `Stop preview: ${track.name}` : `Preview ${track.name}`}
								aria-pressed={playing === track.id}
								onClick={async () => {
									const audio = preview.current;
									if (!audio) return;
									setError("");
									if (playing === track.id) {
										audio.pause();
										setPlaying(null);
										return;
									}
									audio.src = `${import.meta.env.BASE_URL}studio-music/${track.id}.wav`;
									audio.volume = 0.6;
									setPlaying(track.id);
									try { await audio.play(); }
									catch (err) {
										if (err instanceof DOMException && err.name === "AbortError") return;
										setPlaying(null);
										setError("This music preview could not be played.");
									}
								}}
							><Headphones size={14} /></button>
							<button
								type="button"
								className="rounded border p-1.5"
								disabled={busy !== null}
								aria-label={`Add ${track.name}`}
								onClick={async () => {
									setBusy(track.id);
									setError("");
									preview.current?.pause();
									setPlaying(null);
									try {
										if (await onAdd(track.id, track.name)) setOpen(false);
										else setError("Place the playhead over a clip and try again.");
									} catch (err) {
										setError(err instanceof Error ? err.message : "The music could not be added.");
									} finally { setBusy(null); }
								}}
							><Plus size={14} /></button>
						</li>
					))}
				</ul>
				{error && <p role="status" className="text-xs">{error}</p>}
				<button type="button" className="flex items-center gap-2 rounded border px-2 py-1.5 text-xs" disabled={busy !== null} onClick={() => { setOpen(false); onImport(); }}>
					<Upload size={13} /> Import my own audio…
				</button>
			</PopoverContent>
		</Popover>
	);
}

