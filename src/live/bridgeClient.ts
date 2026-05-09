import { create } from "zustand";
import type {
  ClientMessage,
  ServerMessage,
  ServerStateMessage,
  ServerStatusMessage,
  ServerHelloMessage,
} from "./protocol";

// ---------------- Bridge connection store ----------------
export type LiveStatus = "idle" | "connecting" | "open" | "closed" | "error";

interface BridgeState {
  enabled: boolean;            // user toggle: ingin pakai mode LIVE?
  status: LiveStatus;
  host: string;                // ws://...
  bridgeVersion: string | null;
  pollIntervalMs: number;
  scanCount: number;           // dari bridge
  errorCount: number;
  lastError: string | null;
  // Snapshot terakhir dari bridge (semua symbol)
  values: Record<string, boolean | number>;

  // actions
  setEnabled: (v: boolean) => void;
  setHost: (host: string) => void;
  setStatus: (s: LiveStatus) => void;
  setHello: (h: ServerHelloMessage) => void;
  setStatusMessage: (s: ServerStatusMessage) => void;
  setValues: (v: Record<string, boolean | number>) => void;
  reset: () => void;
}

const DEFAULT_HOST = "ws://localhost:8080";

export const useBridgeStore = create<BridgeState>((set) => ({
  enabled: false,
  status: "idle",
  host: DEFAULT_HOST,
  bridgeVersion: null,
  pollIntervalMs: 100,
  scanCount: 0,
  errorCount: 0,
  lastError: null,
  values: {},

  setEnabled: (enabled) => set({ enabled }),
  setHost: (host) => set({ host }),
  setStatus: (status) => set({ status }),
  setHello: (h) => set({ bridgeVersion: h.bridgeVersion, pollIntervalMs: h.pollIntervalMs }),
  setStatusMessage: (s) =>
    set({
      scanCount: s.scanCount,
      errorCount: s.errorCount,
      lastError: s.lastError,
      pollIntervalMs: s.pollIntervalMs,
    }),
  setValues: (values) => set({ values }),
  reset: () =>
    set({
      status: "idle",
      bridgeVersion: null,
      scanCount: 0,
      errorCount: 0,
      lastError: null,
      values: {},
    }),
}));

// ---------------- WebSocket client (singleton) ----------------
let socket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

const clearReconnect = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
};

export const sendBridge = (msg: ClientMessage): void => {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(msg));
  }
};

const handleMessage = (raw: string): void => {
  let msg: ServerMessage;
  try {
    msg = JSON.parse(raw) as ServerMessage;
  } catch {
    return;
  }
  const store = useBridgeStore.getState();
  switch (msg.type) {
    case "hello":
      store.setHello(msg);
      break;
    case "state":
      store.setValues(msg.values);
      break;
    case "status":
      store.setStatusMessage(msg);
      break;
    case "error":
      console.error("[BRIDGE]", msg.message);
      break;
  }
};

export const connectBridge = (host?: string): void => {
  const store = useBridgeStore.getState();
  const target = host ?? store.host;
  store.setHost(target);

  if (socket) {
    try { socket.close(); } catch { /* */ }
    socket = null;
  }
  clearReconnect();

  store.setStatus("connecting");

  try {
    socket = new WebSocket(target);
  } catch (err) {
    store.setStatus("error");
    console.error("[BRIDGE] new WebSocket failed:", err);
    return;
  }

  socket.addEventListener("open", () => {
    useBridgeStore.getState().setStatus("open");
  });
  socket.addEventListener("message", (ev) => handleMessage(String(ev.data)));
  socket.addEventListener("error", () => {
    useBridgeStore.getState().setStatus("error");
  });
  socket.addEventListener("close", () => {
    useBridgeStore.getState().setStatus("closed");
    socket = null;
    // Auto-reconnect kalau user masih enable LIVE
    if (useBridgeStore.getState().enabled) {
      reconnectTimer = setTimeout(() => connectBridge(), 1500);
    }
  });
};

export const disconnectBridge = (): void => {
  clearReconnect();
  if (socket) {
    try { socket.close(); } catch { /* */ }
    socket = null;
  }
  useBridgeStore.getState().reset();
};
