// Tipe pesan WebSocket antara bridge (Node) dan simulator (browser).
// Pesan dikirim sebagai JSON.

// Server -> Client
export interface ServerStateMessage {
  type: "state";
  ts: number; // timestamp ms
  // Dictionary symbol name -> value (boolean atau number sesuai SymbolKind di plc/symbols.ts)
  values: Record<string, boolean | number>;
}

export interface ServerStatusMessage {
  type: "status";
  connected: boolean;
  host: string;
  scanCount: number;
  errorCount: number;
  lastError: string | null;
  pollIntervalMs: number;
}

export interface ServerErrorMessage {
  type: "error";
  message: string;
}

export interface ServerHelloMessage {
  type: "hello";
  bridgeVersion: string;
  pollIntervalMs: number;
}

export type ServerMessage =
  | ServerStateMessage
  | ServerStatusMessage
  | ServerErrorMessage
  | ServerHelloMessage;

// Client -> Server
export interface ClientWriteMessage {
  type: "write";
  symbol: string;            // mis. "HALL_UP_F1", "CAPACITY_KG"
  value: boolean | number;   // boolean untuk BOOL, number untuk UINT
}

export interface ClientPulseMessage {
  type: "pulse";
  symbol: string;
  durationMs?: number;       // default 100ms
}

export interface ClientPingMessage {
  type: "ping";
}

export type ClientMessage =
  | ClientWriteMessage
  | ClientPulseMessage
  | ClientPingMessage;
