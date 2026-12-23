import { useCallback, useEffect, useState } from "react";
import { useScopedT } from "@/contexts/I18nContext";
import { Button } from "../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import styles from "./SourceSelector.module.css";

interface DesktopSource {
	id: string;
	name: string;
	thumbnail: string | null;
	display_id: string;
	appIcon: string | null;
}

export function SourceSelector() {
	const t = useScopedT("launch");
	const tc = useScopedT("common");
	const [sources, setSources] = useState<DesktopSource[]>([]);
	const [selectedSource, setSelectedSource] = useState<DesktopSource | null>(null);
	const [loading, setLoading] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);

	const fetchSources = useCallback(async () => {
		setLoading(true);
		setLoadFailed(false);
		try {
			const rawSources = await window.electronAPI.getSources({
				types: ["screen", "window"],
				thumbnailSize: { width: 320, height: 180 },
				fetchWindowIcons: true,
			});
			setSources(
				rawSources.map((source) => ({
					id: source.id,
					name:
						source.id.startsWith("window:") && source.name.includes(" — ")
							? source.name.split(" — ")[1] || source.name
							: source.name,
					thumbnail: source.thumbnail,
					display_id: source.display_id,
					appIcon: source.appIcon,
				})),
			);
			setSelectedSource((current) =>
				current && rawSources.some((source) => source.id === current.id) ? current : null,
			);
		} catch (error) {
			console.error("Error loading sources:", error);
			setSources([]);
			setSelectedSource(null);
			setLoadFailed(true);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchSources();
	}, [fetchSources]);

	const screenSources = sources.filter((s) => s.id.startsWith("screen:"));
	const windowSources = sources.filter((s) => s.id.startsWith("window:"));
	const hasNoSources = !loading && sources.length === 0;

	const handleSourceSelect = (source: DesktopSource) => setSelectedSource(source);
	const handleShare = async () => {
		if (selectedSource) await window.electronAPI.selectSource(selectedSource);
	};

	const renderSourceCard = (source: DesktopSource) => {
		const isSelected = selectedSource?.id === source.id;
		const sourceKind = source.id.startsWith("screen:") ? "screen" : "window";
		return (
			<button
				key={source.id}
				type="button"
				data-testid="source-selector-card"
				data-source-kind={sourceKind}
				aria-pressed={isSelected}
				className={`${styles.sourceCard} ${isSelected ? styles.selected : ""}`}
				onClick={() => handleSourceSelect(source)}
			>
				<div className={styles.thumb}>
					{source.thumbnail ? <img src={source.thumbnail} alt="" /> : <span aria-hidden>▣</span>}
				</div>
				<div className={styles.sourceLabel}>
					{source.appIcon ? (
						<img src={source.appIcon} alt="" className={styles.icon} />
					) : (
						<span className={styles.iconFallback}>
							<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
								<circle cx="12" cy="12" r="10" />
							</svg>
						</span>
					)}
					<div className={`${styles.name} truncate`}>{source.name}</div>
				</div>
			</button>
		);
	};

	return (
		<main className={styles.glassContainer}>
			<header className={styles.header}>
				<img src={`${import.meta.env.BASE_URL}recordnow-studio.svg`} alt="" />
				<div>
					<p>RecordNow Studio</p>
					<h1>Choose what to record</h1>
				</div>
			</header>
			{loading || hasNoSources ? (
				<div className={styles.empty}>
					{loading ? (
						<p>{t("sourceSelector.loading")}</p>
					) : (
						<>
							<h2>{t("sourceSelector.emptyTitle")}</h2>
							<p>
								{t(
									loadFailed
										? "sourceSelector.loadFailedDescription"
										: "sourceSelector.emptyDescription",
								).replace(/OpenScreen/g, "RecordNow Studio")}
							</p>
							<Button onClick={() => void fetchSources()} className={styles.secondary}>
								{tc("actions.reload")}
							</Button>
						</>
					)}
				</div>
			) : (
				<Tabs
					defaultValue={screenSources.length === 0 ? "windows" : "screens"}
					className={styles.tabs}
				>
					<TabsList className={styles.tabBar}>
						<TabsTrigger value="screens" className={styles.tab}>
							{t("sourceSelector.screens", { count: String(screenSources.length) })}
						</TabsTrigger>
						<TabsTrigger value="windows" className={styles.tab}>
							{t("sourceSelector.windows", { count: String(windowSources.length) })}
						</TabsTrigger>
					</TabsList>
					<div className={styles.scrollArea}>
						<TabsContent value="screens" className="h-full mt-0">
							<div className={styles.sourceGridScroll}>{screenSources.map(renderSourceCard)}</div>
						</TabsContent>
						<TabsContent value="windows" className="h-full mt-0">
							<div className={styles.sourceGridScroll}>{windowSources.map(renderSourceCard)}</div>
						</TabsContent>
					</div>
				</Tabs>
			)}
			<footer className={styles.footer}>
				<span>{selectedSource?.name ?? "Select a screen or window"}</span>
				<Button
					data-testid="source-selector-cancel-button"
					variant="ghost"
					onClick={() => window.close()}
					className={styles.secondary}
				>
					{tc("actions.cancel")}
				</Button>
				<Button
					data-testid="source-selector-share-button"
					onClick={handleShare}
					disabled={!selectedSource}
					className={styles.primary}
				>
					{tc("actions.share")}
				</Button>
			</footer>
		</main>
	);
}
