// Bridge: FINS UDP <-> WebSocket
//
// Usage:
//   npm run bridge -- --host 127.0.0.1 --port 9600 --ws 8080 --interval 100
//
// Default targets CX-Simulator pada 127.0.0.1:9600.
// Browser konek ke ws://localhost:8080
//
// Run: from `simulator/` directory:
//   npm run bridge

import { WebSocketServer, WebSocket } from "ws";
import { FinsClient, decodeWords, encodeWord } from "./fins.js";
import { SYMBOLS, SymbolDef, READ_GROUPS, FINS_AREA, bitFromWord } from "./symbols.js";
import type {
  ClientMessage,
  ServerMessage,
  ServerStateMessage,
  ServerStatusMessage,
  ServerHelloMessage,
} from "../src/live/protocol.js";

const VERSION = "0.1.0";

interface CliArgs {
  host: string;
  port: number;
  ws: number;
  interval: number;
  destNode: number;
  srcNode: number;
}

const parseArgs = (): CliArgs => {
  const argv = process.argv.slice(2);
  const get = (flag: string, def: string): string => {
    const i = argv.indexOf(`--${flag}`);
    return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
  };
  return {
    host: get("host", "127.0.0.1"),
    port: parseInt(get("port", "9600"), 10),
    ws: parseInt(get("ws", "8080"), 10),
    interval: parseInt(get("interval", "100"), 10),
    destNode: parseInt(get("dest-node", "0"), 10),
    srcNode: parseInt(get("src-node", "1"), 10),
  };
};

const args = parseArgs();
console.log(`╔══════════════════════════════════════════════════════════════╗`);
console.log(`║  Elevator PLC Bridge v${VERSION}                                ║`);
console.log(`╠══════════════════════════════════════════════════════════════╣`);
console.log(`║  FINS target  : ${args.host}:${args.port}`.padEnd(63) + "║");
console.log(`║  WebSocket    : ws://localhost:${args.ws}`.padEnd(63) + "║");
console.log(`║  Poll interval: ${args.interval} ms`.padEnd(63) + "║");
console.log(`║  Dest node    : ${args.destNode}, Src node: ${args.srcNode}`.padEnd(63) + "║");
console.log(`╚══════════════════════════════════════════════════════════════╝`);

// ---------------- FINS client ----------------
const fins = new FinsClient({
  host: args.host,
  port: args.port,
  destNode: args.destNode,
  srcNode: args.srcNode,
  timeoutMs: Math.max(500, args.interval * 3),
});

// Cached snapshot semua symbol values
const snapshot: Record<string, boolean | number> = {};

// Read semua group dan update snapshot
const pollPlc = async (): Promise<void> => {
  for (const group of READ_GROUPS) {
    try {
      const areaCode = FINS_AREA[group.area];
      const data = await fins.readArea(areaCode, group.startWord, 0, group.numWords);
      const words = decodeWords(data, group.numWords);

      for (const sym of group.members) {
        const wordOffset = sym.word - group.startWord;
        if (wordOffset < 0 || wordOffset >= words.length) continue;
        const wordVal = words[wordOffset];

        if (sym.kind === "BOOL" && sym.bit !== undefined) {
          snapshot[sym.name] = bitFromWord(wordVal, sym.bit);
        } else if (sym.kind === "UINT") {
          snapshot[sym.name] = wordVal;
        }
      }
    } catch (err) {
      // Silent fail; status message will surface error count to UI
      // console.error(`[FINS] read error ${group.area}@${group.startWord}:`, (err as Error).message);
    }
  }
};

// Tulis satu symbol ke PLC. Tangani BOOL via CIO_BIT/W_BIT, UINT via DM_WORD.
const writeSymbol = async (name: string, value: boolean | number): Promise<void> => {
  const sym = SYMBOLS.find((s) => s.name === name);
  if (!sym) {
    console.warn(`[BRIDGE] unknown symbol: ${name}`);
    return;
  }
  if (sym.kind === "BOOL" && sym.bit !== undefined) {
    // Tulis bit area langsung
    const bitAreaMap: Record<string, number> = {
      CIO_BIT: FINS_AREA.CIO_BIT,
      W_BIT: FINS_AREA.W_BIT,
      T_FLAG: FINS_AREA.T_FLAG,
    };
    const areaCode = bitAreaMap[sym.area];
    if (areaCode === undefined) {
      console.warn(`[BRIDGE] cannot write ${name} (area ${sym.area})`);
      return;
    }
    const data = Buffer.from([value ? 0x01 : 0x00]);
    await fins.writeArea(areaCode, sym.word, sym.bit, 1, data);
  } else if (sym.kind === "UINT") {
    if (sym.area !== "DM_WORD") {
      console.warn(`[BRIDGE] cannot write UINT ${name} on area ${sym.area}`);
      return;
    }
    const data = encodeWord(typeof value === "number" ? value : value ? 1 : 0);
    await fins.writeArea(FINS_AREA.DM_WORD, sym.word, 0, 1, data);
  }
};

// ---------------- WebSocket server ----------------
const wss = new WebSocketServer({ port: args.ws });
const clients = new Set<WebSocket>();

wss.on("listening", () => {
  console.log(`[WS] listening on ws://localhost:${args.ws}`);
});

const broadcast = (msg: ServerMessage): void => {
  const payload = JSON.stringify(msg);
  for (const c of clients) {
    if (c.readyState === c.OPEN) c.send(payload);
  }
};

const sendTo = (ws: WebSocket, msg: ServerMessage): void => {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
};

wss.on("connection", (ws) => {
  console.log(`[WS] client connected (${clients.size + 1} total)`);
  clients.add(ws);

  // Greet
  const hello: ServerHelloMessage = {
    type: "hello",
    bridgeVersion: VERSION,
    pollIntervalMs: args.interval,
  };
  sendTo(ws, hello);
  // Send current snapshot immediately so UI doesn't wait for next poll
  sendTo(ws, { type: "state", ts: Date.now(), values: { ...snapshot } });

  ws.on("message", async (buf) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(buf.toString()) as ClientMessage;
    } catch {
      return;
    }
    try {
      if (msg.type === "write") {
        await writeSymbol(msg.symbol, msg.value);
      } else if (msg.type === "pulse") {
        await writeSymbol(msg.symbol, true);
        const dur = msg.durationMs ?? 100;
        setTimeout(() => {
          writeSymbol(msg.symbol, false).catch(() => {});
        }, dur);
      } else if (msg.type === "ping") {
        // no-op (status broadcasts cover liveness)
      }
    } catch (err) {
      console.error(`[BRIDGE] write error:`, (err as Error).message);
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
    console.log(`[WS] client disconnected (${clients.size} remaining)`);
  });
});

// ---------------- Main loop ----------------
let scanCount = 0;
const tick = async (): Promise<void> => {
  await pollPlc();
  scanCount++;
  const stateMsg: ServerStateMessage = {
    type: "state",
    ts: Date.now(),
    values: { ...snapshot },
  };
  broadcast(stateMsg);

  // Periodically broadcast status (every 10 scans)
  if (scanCount % 10 === 0) {
    const statusMsg: ServerStatusMessage = {
      type: "status",
      connected: fins.isConnected(),
      host: `${args.host}:${args.port}`,
      scanCount,
      errorCount: fins.errorCount,
      lastError: fins.lastError,
      pollIntervalMs: args.interval,
    };
    broadcast(statusMsg);
  }
};

setInterval(() => {
  tick().catch((err) => console.error("[BRIDGE] tick error:", err));
}, args.interval);

// Graceful shutdown
const shutdown = () => {
  console.log("\n[BRIDGE] shutting down...");
  for (const c of clients) c.close();
  wss.close();
  fins.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
