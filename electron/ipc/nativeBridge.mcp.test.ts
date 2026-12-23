// The production bridge deliberately rejects requests from the retired assistant.

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NativeBridgeResponse } from "../../src/native/contracts";
import { type NativeBridgeContext, registerNativeBridgeHandlers } from "./nativeBridge";

const electron = vi.hoisted(() => ({ handle: vi.fn() }));
vi.mock("electron", () => ({
	app: { getAppPath: () => "", isPackaged: false },
	ipcMain: { handle: electron.handle, removeHandler: vi.fn() },
	shell: {},
}));
vi.mock("../native-bridge/services/compositorViewService", () => ({
	CompositorViewService: class {},
}));

let invoke: (action: string, payload: unknown) => Promise<NativeBridgeResponse>;

beforeEach(() => {
	electron.handle.mockClear();
	registerNativeBridgeHandlers({
		getPlatform: () => "linux",
		getAiEditionDocuments: () => ({}),
	} as unknown as NativeBridgeContext);
	const handler = electron.handle.mock.calls[0]?.[1] as (
		event: unknown,
		request: unknown,
	) => Promise<NativeBridgeResponse>;
	invoke = (action, payload) =>
		handler({ sender: {} }, { domain: "aiEdition", action, payload, requestId: "r" });
});

function errorCode(response: NativeBridgeResponse): string | undefined {
	return response.ok ? undefined : response.error?.code;
}

describe("retired Studio assistant", () => {
	it.each([
		"mcp.getStatus", "mcp.setEnabled", "mcp.setPort", "mcp.setAllowEdits", "mcp.regenerateToken",
		"llm.getSnapshot", "llm.setConfig", "llm.setApiKey", "llm.removeApiKey", "llm.disconnect",
		"llm.listProviderModels", "chat.run", "chat.cancel", "chat.listSessions", "chat.createSession",
		"captions.translate",
	])("does not accept %s", async (action) => {
		expect(errorCode(await invoke(action, {}))).toBe("UNSUPPORTED_ACTION");
	});
});
