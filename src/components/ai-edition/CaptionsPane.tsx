import { formatSubtitleFile, subtitleCuesForExport } from "@/lib/ai-edition/captions/subtitleFile";
import { deriveCaptionCues } from "@/lib/ai-edition/captions/cues";
import { useTranscriptionStore } from "@/lib/ai-edition/store/transcriptionStore";
import { Captions as CaptionsIcon, Loader2, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip";
import { useScopedT } from "@/contexts/I18nContext";
import type {
	CaptionAnchorH,
	CaptionAnchorV,
	CaptionPlate,
	CaptionStyleId,
} from "@/lib/ai-edition/captions";
import {
	CAPTION_FONT_SIZE_MAX,
	CAPTION_FONT_SIZE_MIN,
	CAPTION_INSET_X_MAX,
	CAPTION_INSET_Y_MAX,
	CAPTION_PLATE_OPACITY_MAX,
	CAPTION_PLATE_OPACITY_MIN,
	CAPTION_STYLES,
	captionPlateOf,
	captionPlatePatch,
	captionStyleOf,
	DEFAULT_CAPTION_SETTINGS,
} from "@/lib/ai-edition/captions";
import {
	CAPTION_WORDS_PER_LINE_MAX,
	CAPTION_WORDS_PER_LINE_MIN,
} from "@/lib/ai-edition/captions/wordsPerLine";
import { useProjectStore } from "@/lib/ai-edition/store/projectStore";
import { useAssetTranscriptions } from "@/lib/ai-edition/store/transcriptionStore";
import { useCaptions } from "@/lib/ai-edition/store/useCaptions";
import { resolveTranscriptGate } from "@/lib/ai-edition/transcription/status";
import { resolveCaptionLane } from "@/lib/ai-edition/captions/settings";
import { TEXT_FONT_FAMILIES } from "@/lib/textFonts";
import styles from "./NewEditorShell.module.css";
import captionUi from "./CaptionsPane.module.css";
import { CaptionCueEditor } from "./CaptionCueEditor";
import { ChoiceRow, SliderCell, Toggle } from "./RightPanes";
import { TextColorField } from "./TextColorField";
import { useTranscriptionLabel } from "./TranscriptionStatus";
import { transcriptionBusyLabel } from "./transcriptionBusyLabel";

const CAPTION_ANCHORS = (["top", "bottom"] as const).flatMap((v) =>
	(["left", "center", "right"] as const).map((h) => [v, h] as const),
);

const CAPTION_ANCHOR_KEYS: Record<string, string> = {
	"top-left": "layout.anchors.topLeft",
	"top-center": "layout.anchors.top",
	"top-right": "layout.anchors.topRight",
	"bottom-left": "layout.anchors.bottomLeft",
	"bottom-center": "layout.anchors.bottom",
	"bottom-right": "layout.anchors.bottomRight",
};

/** The frame with a caption line where this anchor puts it (same viewBox as the camera icons). */
function captionAnchorIcon(v: CaptionAnchorV, h: CaptionAnchorH) {
	const fx = h === "left" ? 0 : h === "center" ? 0.5 : 1;
	return (
		<svg
			viewBox="0 0 32 22"
			width={32}
			height={22}
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			aria-hidden="true"
		>
			<rect x="1.5" y="1.5" width="29" height="19" rx="3" />
			<rect
				x={5 + fx * 10}
				y={v === "top" ? 5 : 14}
				width="12"
				height="3"
				rx="1.5"
				fill="currentColor"
				stroke="none"
			/>
		</svg>
	);
}

export function CaptionsPane({
	onClose,
	onSeek,
}: {
	onClose?: () => void;
	onSeek?: (sec: number) => void;
} = {}) {
	const t = useScopedT("settings");
	const te = useScopedT("editor");
	const tc = useScopedT("common");
	const {
		settings,
		translations,
		cues,
		hasDocument,
		hasTranscript,
		set,
		setLive,
		commit,
		deleteTranslation,
	} = useCaptions();
	const document = useProjectStore((s) => s.document);
	const saveDocument = useProjectStore((s) => s.saveDocument);
	const [generating, setGenerating] = useState(false);
	const [generationError, setGenerationError] = useState("");
	const voiceTracks = useMemo(
		() => (document?.audioTracks ?? []).filter((track) => track.kind === "voiceover"),
		[document],
	);
	const lane = resolveCaptionLane(document, settings);
	const assetIds = useMemo(
		() => [
			...new Set(
				(lane === "voiceover" ? voiceTracks : (document?.timeline.clips ?? [])).map(
					(range) => range.assetId,
				),
			),
		],
		[document, lane, voiceTracks],
	);
	const transcriptions = useAssetTranscriptions();
	const views = assetIds.flatMap((id) => (transcriptions[id] ? [transcriptions[id]] : []));
	const gate = resolveTranscriptGate(views);
	const transcriptionLabel = useTranscriptionLabel();
	const isTranscribing = generating || gate.state === "pending";
	const busyView =
		views.find((view) => view.status === "running") ??
		views.find((view) => view.status === "queued");
	const busyLabel = transcriptionBusyLabel(
		busyView ?? (isTranscribing ? { assetId: "", status: "running" } : undefined),
		transcriptionLabel,
	);
	const silentMedia = gate.reason === "no-audio";
	const engineError = gate.reason === "failed" ? gate.message : null;
	const editableCues = useMemo(
		() =>
			document
				? deriveCaptionCues(
						{ ...document, captionEdits: document.captionEdits ?? {} },
						{ ...settings, enabled: true },
						translations,
					)
				: [],
		[document, settings, translations],
	);
	const cueLimitMs = Math.round(
		Math.max(0, ...(document?.timeline.clips ?? []).map((clip) => clip.timelineEndSec)) * 1000,
	);

	async function generateCaptions() {
		if (!assetIds.length || isTranscribing) return;
		setGenerating(true);
		setGenerationError("");
		try {
			const store = useTranscriptionStore.getState();
			const retry = views.filter(
				(view) =>
					view.status === "failed" &&
					view.failure?.kind !== "no-audio" &&
					view.failure?.kind !== "unsupported-audio",
			);
			// Batch the ordinary requests first; explicitly retry only recoverable failed jobs.
			await store.requestTimelineTranscripts(
				assetIds.filter((id) => !retry.some((view) => view.assetId === id)),
			);
			for (const view of retry) {
				if (useProjectStore.getState().document?.project.id !== document?.project.id) return;
				await store.request(view.assetId);
			}
			if (useProjectStore.getState().document?.project.id === document?.project.id) {
				const latest = useProjectStore.getState().document;
				if (
					latest?.transcripts.some(
						(entry) =>
							assetIds.includes(entry.assetId) &&
							(entry.segments.some((segment) => segment.kind === "speech" && segment.text.trim()) ||
								entry.words.some((word) => word.text.trim())),
					)
				) {
					await set({ enabled: true });
				}
			}
		} catch {
			setGenerationError("Could not generate captions. Try again.");
		} finally {
			setGenerating(false);
		}
	}

	// Documents made by the old "generate captions" flow carry caption text as
	// real annotations. They'd now render *on top of* the derived layer, so the
	// pane offers to clear them — explicitly, since they are the user's data.
	const legacyCaptionAnnotations = useMemo(
		() => (document?.annotations ?? []).filter((a) => a.annotationSource === "auto-caption"),
		[document],
	);

	const disabled = !hasDocument;
	const plate = captionPlateOf(settings);
	const languageOptions = useMemo(() => Object.values(translations), [translations]);

	const clearLegacyCaptionAnnotations = async () => {
		const doc = useProjectStore.getState().document;
		if (!doc) return;
		await saveDocument(
			{
				...doc,
				annotations: doc.annotations.filter((a) => a.annotationSource !== "auto-caption"),
			},
			{ history: true },
		);
	};

	return (
		<div
			className={`${styles.pane} ${styles.isActive}`}
			style={{ minHeight: 0, display: "flex", flexDirection: "column" }}
		>
			<header
				className={styles.paneHead}
				style={{
					position: "relative",
					flexShrink: 0,
				}}
			>
				<span style={{ display: "inline-flex", alignItems: "center", color: "var(--muted)" }}>
					<CaptionsIcon size={14} />
				</span>
				<h2>{t("facets.captions")}</h2>
				{/* Its own provider, like `Toggle`: the pane renders without the app's root one in the
				    tests. */}
				{onClose ? (
					<TooltipProvider>
						<Tooltip content={tc("actions.close")}>
							<button
								type="button"
								className={styles.iconBtn}
								style={{ marginLeft: "auto" }}
								aria-label={tc("actions.close")}
								onClick={onClose}
							>
								<X size={14} />
							</button>
						</Tooltip>
					</TooltipProvider>
				) : null}
			</header>
			<div
				className={styles.paneBody}
				style={{
					padding: "8px 0 16px",
					minHeight: 0,
					flex: "1 1 auto",
					overflowY: "auto",
					overflowX: "hidden",
					scrollbarWidth: "thin",
					scrollbarColor: "var(--border) transparent",
				}}
			>
				<div className={styles.paneRow}>
					<span className={styles.label}>{t("captions.show")}</span>
					<Toggle
						checked={settings.enabled}
						ariaLabel={t("captions.show")}
						disabled={disabled || !hasTranscript}
						onChange={(next) => void set({ enabled: next })}
					/>
				</div>

				{!hasTranscript ? (
					<div
						style={{
							margin: "0 var(--sp-4) 12px",
							padding: "14px",
							border: "1px dashed var(--border-hi)",
							borderRadius: 10,
							background: "var(--surface-2)",
							display: "flex",
							flexDirection: "column",
							gap: 10,
						}}
					>
						<p style={{ margin: 0, font: "400 12px/1.5 var(--font-body)", color: "var(--muted)" }}>
							{silentMedia ? te("mediaStage.noAudioTrackHint") : t("captions.noTranscript")}
						</p>
						{engineError ? (
							<p
								style={{
									margin: 0,
									font: "400 11.5px/1.5 var(--font-body)",
									color: "var(--danger)",
								}}
							>
								{engineError}
							</p>
						) : null}
						{isTranscribing ? (
							<p
								style={{
									margin: 0,
									display: "inline-flex",
									alignItems: "center",
									gap: 6,
									font: "400 12px/1.5 var(--font-body)",
									color: "var(--muted)",
								}}
							>
								<Loader2 size={14} className="animate-spin" />
								{busyLabel ?? t("transcript.transcribing")}
							</p>
						) : null}
					</div>
				) : (
					<p
						style={{
							margin: "0 var(--sp-4) 12px",
							font: "400 11.5px/1.5 var(--font-body)",
							color: "var(--muted)",
						}}
					>
						{/* The cue count is only meaningful while the layer is on — deriving
						    cues short-circuits when it's off, so a "0 lines" reading there
						    would say the transcript is empty when it isn't. While a
						    regeneration is in flight the phase label matters more than the
						    count of cues about to be replaced. */}
						{busyLabel ??
							(settings.enabled
								? t("captions.derivedFromTranscript", { count: cues.length })
								: t("captions.hiddenHint"))}
					</p>
				)}

				{document && (
					<section className={captionUi.workspace} aria-label="Caption workflow">
						<label className={captionUi.source}>
							<span>Caption source</span>
							<select
								value={lane}
								disabled={generating}
								onChange={(e) => {
									setGenerationError("");
									void set({
										captionLane: e.currentTarget.value === "voiceover" ? "voiceover" : "recording",
									});
								}}
							>
								<option value="recording">Recording</option>
								{voiceTracks.length > 0 && <option value="voiceover">Voice-over</option>}
							</select>
						</label>
						{!editableCues.length && (
							<>
								<button
									type="button"
									className={`${styles.btn} ${styles.btnPrimary}`}
									disabled={
										isTranscribing || silentMedia || gate.reason === "no-speech" || !assetIds.length
									}
									onClick={() => void generateCaptions()}
								>
									Generate captions
								</button>
								<p className={captionUi.hint}>
									{gate.reason === "no-speech"
										? "No speech was detected in this source."
										: "Speech is transcribed on this Mac."}
								</p>
								{generationError && (
									<p role="alert" className={captionUi.error}>
										{generationError}
									</p>
								)}
							</>
						)}
						{editableCues.length > 0 && (
							<>
								{!settings.enabled && (
									<p className={captionUi.hint}>
										Turn on Show captions to put these lines in the preview and video export.
									</p>
								)}
								<CaptionCueEditor
									key={`${document.project.id}:${lane}:${settings.language ?? ""}`}
									projectId={document.project.id}
									cues={editableCues}
									limitMs={cueLimitMs}
									onSeek={onSeek}
								/>
								<button
									type="button"
									className={`${styles.btn} ${styles.btnSecondary}`}
									disabled={!subtitleCuesForExport(document).length}
									onClick={() => {
										const a = window.document.createElement("a");
										a.href = URL.createObjectURL(
											new Blob([formatSubtitleFile(subtitleCuesForExport(document), "srt")], {
												type: "application/x-subrip",
											}),
										);
										a.download = "captions.srt";
										a.click();
										setTimeout(() => URL.revokeObjectURL(a.href), 10000);
									}}
								>
									Download SRT
								</button>
							</>
						)}
					</section>
				)}
				{legacyCaptionAnnotations.length > 0 ? (
					<div
						style={{
							margin: "0 var(--sp-4) 12px",
							padding: "12px 14px",
							border: "1px solid var(--border)",
							borderRadius: 10,
							background: "var(--surface-2)",
							display: "flex",
							flexDirection: "column",
							gap: 8,
						}}
					>
						<p style={{ margin: 0, font: "400 11.5px/1.5 var(--font-body)", color: "var(--fg-2)" }}>
							{t("captions.legacyAnnotations", { count: legacyCaptionAnnotations.length })}
						</p>
						<button
							type="button"
							className={`${styles.btn} ${styles.btnSecondary}`}
							onClick={() => void clearLegacyCaptionAnnotations()}
						>
							<Trash2 size={13} />
							{t("captions.removeLegacyAnnotations")}
						</button>
					</div>
				) : null}

				{/* ── Style ──────────────────────────────────────────────── */}
				{/* Named looks first: each sets font, size, colour and plate together, and is a
				    readable pair by construction. Tuning anything below leaves none selected. */}
				<div className={styles.sectionLabel}>{t("captions.style")}</div>
				<div style={{ margin: "0 var(--sp-4) 12px" }}>
					<ChoiceRow<CaptionStyleId | "custom">
						label={t("captions.style")}
						disabled={disabled}
						columns={2}
						options={CAPTION_STYLE_IDS.map((id) => ({
							value: id,
							label: t(`captions.styles.${id}`),
						}))}
						value={captionStyleOf(settings) ?? "custom"}
						onChange={(id) => {
							if (id !== "custom") void set(CAPTION_STYLES[id]);
						}}
					/>
				</div>

				{/* ── Language ───────────────────────────────────────────── */}
				{languageOptions.length > 0 ? (
					<div className={styles.sectionLabel}>{t("captions.language")}</div>
				) : null}
				{/* Only once there is a translation to switch to: alone, "Original" would be a
				    button that changes nothing. */}
				{languageOptions.length > 0 ? (
					<div className={`${styles.field} ${styles.fieldStack}`}>
						<span className={styles.fieldLabel}>{t("captions.displayLanguage")}</span>
						<ChoiceRow<string>
							label={t("captions.displayLanguage")}
							columns={2}
							options={[
								{ value: "", label: t("captions.original") },
								...languageOptions.map((entry) => ({ value: entry.language, label: entry.label })),
							]}
							value={settings.language ?? ""}
							disabled={disabled}
							onChange={(language) => void set({ language: language || null })}
						/>
					</div>
				) : null}

				{settings.language ? (
					<button
						type="button"
						className={`${styles.btn} ${styles.btnSecondary}`}
						style={{ margin: "0 var(--sp-4) 12px" }}
						disabled={disabled}
						onClick={() => void deleteTranslation(settings.language as string)}
					>
						<Trash2 size={13} />
						{t("captions.deleteTranslation")}
					</button>
				) : null}
				{/* ── Customise ─────────────────────────────────────────── */}
				{/* The detailed look controls, folded behind the named styles above: still one
				    click away, never the first thing to read. */}
				<details>
					<summary className={styles.sectionLabel} style={{ cursor: "pointer" }}>
						{t("captions.customize")}
					</summary>
					<div className={styles.sectionLabel}>{t("captions.text")}</div>
					<div className={`${styles.field} ${styles.fieldStack}`}>
						<span className={styles.fieldLabel}>{t("captions.font")}</span>
						{/* Only the families the compositor ships: it never reads the machine's
						    installed fonts, so any other name would draw a fallback. Each button is a
						    specimen, in the face it picks. */}
						<ChoiceRow<string>
							label={t("captions.font")}
							columns={2}
							options={TEXT_FONT_FAMILIES.map((font) => ({
								value: font,
								label: font,
								icon: <span style={{ fontFamily: font }}>{font}</span>,
								// The specimen already spells the name.
								title: null,
							}))}
							value={settings.fontFamily}
							disabled={disabled}
							onChange={(fontFamily) => void set({ fontFamily })}
						/>
					</div>
					<div className={styles.paneRow}>
						<span className={styles.label}>{t("captions.bold")}</span>
						<Toggle
							checked={settings.fontWeight === "bold"}
							disabled={disabled}
							onChange={(next) => void set({ fontWeight: next ? "bold" : "normal" })}
						/>
					</div>
					<div className={styles.sliderGrid}>
						<SliderCell
							label={t("captions.fontSize")}
							value={settings.fontSize}
							min={CAPTION_FONT_SIZE_MIN}
							max={CAPTION_FONT_SIZE_MAX}
							defaultValue={DEFAULT_CAPTION_SETTINGS.fontSize}
							suffix="px"
							disabled={disabled}
							onChange={(v) => setLive({ fontSize: v })}
							onCommit={() => void commit()}
						/>
					</div>
					<div className={styles.paneRow}>
						<span className={styles.label}>{t("captions.textColor")}</span>
						<TextColorField
							label={t("captions.textColor")}
							value={settings.color}
							plate={settings.backgroundEnabled ? settings.backgroundColor : "transparent"}
							disabled={disabled}
							onChange={(color) => setLive({ color })}
							onCommit={() => void commit()}
						/>
					</div>

					{/* ── Background ─────────────────────────────────────────── */}
					{/* Named plates, like the annotation pane's: the plate choice alone turns it on
				    or off, and choosing one moves text that would vanish on it. An older free
				    colour stays shown while the project carries it. */}
					<div className={styles.sectionLabel}>{t("captions.background")}</div>
					<div style={{ margin: "0 var(--sp-4) 10px" }}>
						<ChoiceRow<CaptionPlate | "custom">
							label={t("captions.background")}
							disabled={disabled}
							options={[
								{ value: "none", label: t("textPlate.none") },
								{ value: "dark", label: t("textPlate.dark") },
								{ value: "light", label: t("textPlate.light") },
								...(plate === "custom"
									? [{ value: "custom" as const, label: t("textPlate.custom") }]
									: []),
							]}
							value={plate}
							onChange={(next) => {
								if (next !== "custom") void set(captionPlatePatch(settings, next));
							}}
						/>
					</div>
					{settings.backgroundEnabled ? (
						<div className={styles.sliderGrid}>
							<SliderCell
								label={t("captions.backgroundOpacity")}
								value={Math.round(settings.backgroundOpacity * 100)}
								min={CAPTION_PLATE_OPACITY_MIN * 100}
								max={CAPTION_PLATE_OPACITY_MAX * 100}
								defaultValue={Math.round(DEFAULT_CAPTION_SETTINGS.backgroundOpacity * 100)}
								suffix="%"
								disabled={disabled}
								onChange={(v) => setLive({ backgroundOpacity: v / 100 })}
								onCommit={() => void commit()}
							/>
						</div>
					) : null}
				</details>

				{/* ── Placement ──────────────────────────────────────────── */}
				{/* One control per axis, each naming the edge it measures from. The old pane
				    had four that overlapped: a band width nothing drew, an offset measured
				    against that invisible band, and a text alignment fighting the offset for
				    the same visual outcome. */}
				<div className={styles.sectionLabel}>{t("captions.position")}</div>
				{/* Same 3-column picker as the camera position, minus the middle row: a
				    caption is anchored to the top or bottom edge, never the centre. */}
				<div style={{ padding: "0 var(--sp-4) 12px" }}>
					<ChoiceRow<string>
						label={t("captions.position")}
						columns={3}
						options={CAPTION_ANCHORS.map(([v, h]) => ({
							value: `${v}-${h}`,
							label: t(CAPTION_ANCHOR_KEYS[`${v}-${h}`]),
							icon: captionAnchorIcon(v, h),
						}))}
						value={`${settings.anchorV}-${settings.anchorH}`}
						disabled={disabled}
						onChange={(key) => {
							const [anchorV, anchorH] = key.split("-") as [CaptionAnchorV, CaptionAnchorH];
							void set({ anchorV, anchorH });
						}}
					/>
				</div>
				<div className={styles.sliderGrid}>
					<SliderCell
						label={
							settings.anchorV === "bottom"
								? t("captions.distanceFromBottom")
								: t("captions.distanceFromTop")
						}
						value={settings.insetY}
						min={0}
						max={CAPTION_INSET_Y_MAX}
						defaultValue={DEFAULT_CAPTION_SETTINGS.insetY}
						step={0.5}
						decimals={1}
						suffix="%"
						disabled={disabled}
						onChange={(v) => setLive({ insetY: v })}
						onCommit={() => void commit()}
					/>
				</div>

				{/* Centre has no edge to measure from, so the control is ABSENT rather than
				    disabled — a dead slider reads as a bug. */}
				{settings.anchorH === "center" ? null : (
					<div className={styles.sliderGrid}>
						<SliderCell
							label={
								settings.anchorH === "left"
									? t("captions.distanceFromLeft")
									: t("captions.distanceFromRight")
							}
							value={settings.insetX}
							min={0}
							max={CAPTION_INSET_X_MAX}
							defaultValue={DEFAULT_CAPTION_SETTINGS.insetX}
							step={0.5}
							decimals={1}
							suffix="%"
							disabled={disabled}
							onChange={(v) => setLive({ insetX: v })}
							onCommit={() => void commit()}
						/>
					</div>
				)}

				{/* ── Line length ────────────────────────────────────────── */}
				{/* Two counts on one scale, so two sliders; each stops at the other, so the
				    minimum never passes the maximum. */}
				<div className={styles.sectionLabel}>{t("captions.lineLength")}</div>
				<div className={styles.sliderGrid}>
					<SliderCell
						label={t("captions.minWords")}
						value={settings.minWordsPerLine}
						min={CAPTION_WORDS_PER_LINE_MIN}
						max={CAPTION_WORDS_PER_LINE_MAX}
						defaultValue={DEFAULT_CAPTION_SETTINGS.minWordsPerLine}
						showValue
						disabled={disabled}
						onChange={(v) => setLive({ minWordsPerLine: Math.min(v, settings.maxWordsPerLine) })}
						onCommit={() => void commit()}
					/>
					<SliderCell
						label={t("captions.maxWords")}
						value={settings.maxWordsPerLine}
						min={CAPTION_WORDS_PER_LINE_MIN}
						max={CAPTION_WORDS_PER_LINE_MAX}
						defaultValue={DEFAULT_CAPTION_SETTINGS.maxWordsPerLine}
						showValue
						disabled={disabled}
						onChange={(v) => setLive({ maxWordsPerLine: Math.max(v, settings.minWordsPerLine) })}
						onCommit={() => void commit()}
					/>
				</div>
			</div>
		</div>
	);
}

const CAPTION_STYLE_IDS = Object.keys(CAPTION_STYLES) as CaptionStyleId[];
