import { Accessibility, Check, Mic, MonitorPlay, Video, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useScopedT } from "@/contexts/I18nContext";
import styles from "./PermissionsWindow.module.css";

type PermissionsApi = Window["electronAPI"]["permissions"];
type Snapshot = Awaited<ReturnType<PermissionsApi["get"]>>;
type Kind = Parameters<PermissionsApi["request"]>[0];
type Status = Snapshot["screen"];

/**
 * How often the statuses are re-read while the window is open. The user changes them in
 * System Settings, which tells no one, so polling is the only way to follow along; each
 * Screen Recording read spawns a short-lived helper, which is cheap at this rate.
 */
export const PERMISSIONS_POLL_MS = 500;

type Row = {
	kind: Kind;
	level: "required" | "recommended" | "optional";
	Icon: typeof MonitorPlay;
};

const OTHER_ROWS: readonly Row[] = [
	{ kind: "accessibility", level: "recommended", Icon: Accessibility },
	{ kind: "microphone", level: "optional", Icon: Mic },
	{ kind: "camera", level: "optional", Icon: Video },
];

/**
 * With the app's own picker, Screen Recording is required and also covers system audio.
 * With Apple's picker (macOS 15.2+) nothing is required: the pick is the consent, and
 * system audio comes from a Core Audio tap under its own, optional grant.
 */
function rowsFor(snapshot: Snapshot): readonly Row[] {
	const first: Row = snapshot.screenRequired
		? { kind: "screen", level: "required", Icon: MonitorPlay }
		: { kind: "systemAudio", level: "optional", Icon: Volume2 };
	return [first, ...OTHER_ROWS];
}

/**
 * From macOS 15, any app that uses ScreenCaptureKit outside Apple's system picker gets an
 * alert asking whether it may "bypass the system private window picker", on top of the
 * Screen Recording grant and again periodically. It cannot be raised on demand (replayd
 * shows it on its own schedule, whatever the last answer was), and its approval cannot be
 * read, so it cannot be a row with a status. What the window can do is say it is coming,
 * and which button to press, before the first recording meets it.
 */
const RECURRING_SCREEN_ALERT_FROM_MACOS = 15;

export function PermissionsWindow() {
	const translate = useScopedT("launch");
	const t: T = (key, vars) => translate(key, vars).replace(/OpenScreen/g, "RecordNow Studio");
	const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
	const [busy, setBusy] = useState<Kind | null>(null);
	const mounted = useRef(true);

	const refresh = useCallback(async () => {
		try {
			const next = await window.electronAPI.permissions.get();
			if (mounted.current) {
				setSnapshot(next);
			}
		} catch (error) {
			console.warn("[permissions] read failed:", error);
		}
	}, []);

	useEffect(() => {
		mounted.current = true;
		let timer: number | undefined;
		// Sequential rather than setInterval: a slow read must not stack up behind itself.
		const tick = async () => {
			await refresh();
			if (mounted.current) {
				timer = window.setTimeout(tick, PERMISSIONS_POLL_MS);
			}
		};
		void tick();
		return () => {
			mounted.current = false;
			window.clearTimeout(timer);
		};
	}, [refresh]);

	const act = useCallback(
		async (kind: Kind, status: Status) => {
			setBusy(kind);
			try {
				if (status === "denied" || status === "requested") {
					await window.electronAPI.permissions.openSettings(kind);
				} else {
					await window.electronAPI.permissions.request(kind);
				}
				await refresh();
			} finally {
				if (mounted.current) {
					setBusy(null);
				}
			}
		},
		[refresh],
	);

	if (!snapshot) {
		return <div className={styles.page} aria-busy="true" />;
	}

	const screenReady =
		!snapshot.screenRequired || (snapshot.screen === "granted" && !snapshot.screenRequiresRelaunch);
	const needsRelaunch = snapshot.screen === "granted" && snapshot.screenRequiresRelaunch;

	return (
		<main className={styles.page}>
			<header className={styles.hero}>
				<img src={`${import.meta.env.BASE_URL}recordnow-studio.svg`} alt="" />
				<div>
					<p className={styles.eyebrow}>RecordNow Studio</p>
					<h1>Recording access</h1>
					<p className={styles.intro}>{t("permissions.subtitle")}</p>
				</div>
			</header>

			<ul className={styles.rows}>
				{rowsFor(snapshot).map(({ kind, level, Icon }) => {
					const status = snapshot[kind];
					return (
						<li
							key={kind}
							data-testid={`permission-${kind}`}
							data-status={status}
							className={styles.row}
						>
							<div className={styles.line}>
								<Icon className={styles.icon} aria-hidden />
								<div className={styles.detail}>
									<div className={styles.labels}>
										<span className={styles.name}>{t(`permissions.rows.${kind}.name`)}</span>
										<span className={styles.level} data-level={level}>
											{t(`permissions.level.${level}`)}
										</span>
									</div>
									<p className={styles.description}>{t(`permissions.rows.${kind}.description`)}</p>
								</div>
								<PermissionAction
									kind={kind}
									status={status}
									busy={busy === kind}
									onAct={() => void act(kind, status)}
									t={t}
								/>
							</div>
							{kind === "screen" && (
								<ScreenHelp snapshot={snapshot} needsRelaunch={needsRelaunch} t={t} />
							)}
							{kind === "systemAudio" && <SystemAudioHelp status={status} t={t} />}
						</li>
					);
				})}
			</ul>

			<div className={styles.footer}>
				<p className={styles.description}>
					{screenReady ? t("permissions.footer.ready") : t("permissions.footer.screenRequired")}
				</p>
				{needsRelaunch ? (
					<button
						type="button"
						data-testid="permissions-relaunch"
						onClick={() => void window.electronAPI.permissions.relaunch()}
						className={styles.primary}
					>
						{t("permissions.actions.restart")}
					</button>
				) : (
					<button
						type="button"
						data-testid="permissions-start"
						disabled={!screenReady}
						onClick={() => void window.electronAPI.permissions.close()}
						className={styles.primary}
					>
						{t("permissions.actions.start")}
					</button>
				)}
			</div>
		</main>
	);
}

type T = ReturnType<typeof useScopedT>;

function PermissionAction({
	kind,
	status,
	busy,
	onAct,
	t,
}: {
	kind: Kind;
	status: Status;
	busy: boolean;
	onAct: () => void;
	t: T;
}) {
	if (status === "granted") {
		return (
			<span className={styles.granted}>
				<Check className="h-4 w-4" aria-hidden />
				{t("permissions.status.granted")}
			</span>
		);
	}
	if (status === "restricted") {
		return <span className={styles.restricted}>{t("permissions.status.restricted")}</span>;
	}

	// Screen Recording's first step says "Continue", not "Allow": macOS' own prompt has no
	// Allow button, only a way into System Settings, and the label must not promise one.
	// `requested` is system audio's "asked, answer unknown": all that is left to offer is the
	// pane where the answer can be changed.
	const label =
		status === "denied" || status === "requested"
			? t("permissions.actions.openSettings")
			: kind === "screen"
				? t("permissions.actions.continue")
				: t("permissions.actions.allow");

	return (
		<button
			type="button"
			data-testid={`permission-${kind}-action`}
			disabled={busy}
			onClick={onAct}
			className={styles.secondary}
		>
			{label}
		</button>
	);
}

function ScreenHelp({
	snapshot,
	needsRelaunch,
	t,
}: {
	snapshot: Snapshot;
	needsRelaunch: boolean;
	t: T;
}) {
	const lines: string[] = [];
	if (needsRelaunch) {
		lines.push(t("permissions.help.screenRestart"));
	} else if (snapshot.screen === "denied") {
		lines.push(t("permissions.help.screenSettings"), t("permissions.help.screenNotListed"));
	} else if (snapshot.screen === "not-requested") {
		lines.push(t("permissions.help.screenPrompt"));
	}
	// Captures started from Apple's picker never raise that alert, so there is nothing to
	// warn about when the picker owns the choice.
	if (
		snapshot.screenRequired &&
		snapshot.screen === "granted" &&
		snapshot.macosMajor >= RECURRING_SCREEN_ALERT_FROM_MACOS
	) {
		lines.push(t("permissions.help.screenRecurring"));
	}
	if (lines.length === 0) {
		return null;
	}
	return (
		<div className={styles.help}>
			{lines.map((line) => (
				<p key={line}>{line}</p>
			))}
		</div>
	);
}

function SystemAudioHelp({ status, t }: { status: Status; t: T }) {
	const line =
		status === "not-requested"
			? t("permissions.help.systemAudioPrompt")
			: status === "requested"
				? t("permissions.help.systemAudioRequested")
				: null;
	if (!line) {
		return null;
	}
	return (
		<div className={styles.help}>
			<p>{line}</p>
		</div>
	);
}
