// FINS UDP client untuk Omron PLC.
// Reference: Omron W421 "FINS Commands Reference Manual"
//
// Frame layout (bytes):
//   0:  ICF (Information Control Field) - 0x80 = request, response required
//   1:  RSV (Reserved) = 0x00
//   2:  GCT (Gateway Count) = 0x02
//   3:  DNA (Destination Network Address) = 0x00 (local)
//   4:  DA1 (Destination Node Address) - 0 untuk CX-Simulator
//   5:  DA2 (Destination Unit Address) = 0x00 (CPU)
//   6:  SNA (Source Network Address) = 0x00
//   7:  SA1 (Source Node Address) - sembarang (mis. 0x01)
//   8:  SA2 (Source Unit Address) = 0x00
//   9:  SID (Service ID) - increment per request
//   10-11: Command Code
//   12+: Command parameters

import dgram from "node:dgram";

export interface FinsConfig {
  host: string;
  port: number;
  destNode: number;  // DA1: 0 untuk CX-Sim, host IP last octet untuk Ethernet PLC
  srcNode: number;   // SA1: identitas client (mis. 1)
  timeoutMs: number;
}

export class FinsClient {
  private socket: dgram.Socket;
  private sid = 0;
  private pending = new Map<number, (response: Buffer | null, err?: Error) => void>();
  private connected = false;
  public lastError: string | null = null;
  public requestCount = 0;
  public errorCount = 0;

  constructor(private cfg: FinsConfig) {
    this.socket = dgram.createSocket("udp4");
    this.socket.on("message", (msg) => this.handleResponse(msg));
    this.socket.on("error", (err) => {
      this.lastError = err.message;
      console.error("[FINS] socket error:", err.message);
    });
    this.socket.bind(0); // bind ephemeral port
    this.connected = true;
  }

  close(): void {
    this.socket.close();
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  private buildHeader(sid: number): Buffer {
    return Buffer.from([
      0x80,                    // ICF: request, response required
      0x00,                    // RSV
      0x02,                    // GCT
      0x00,                    // DNA
      this.cfg.destNode & 0xff,// DA1
      0x00,                    // DA2
      0x00,                    // SNA
      this.cfg.srcNode & 0xff, // SA1
      0x00,                    // SA2
      sid & 0xff,              // SID
    ]);
  }

  private nextSid(): number {
    this.sid = (this.sid + 1) & 0xff;
    if (this.sid === 0) this.sid = 1;
    return this.sid;
  }

  /**
   * Memory Area Read (FINS command 0x0101).
   * @returns Buffer berisi data raw (tanpa header/endcode)
   */
  async readArea(area: number, word: number, bit: number, count: number): Promise<Buffer> {
    const sid = this.nextSid();
    const header = this.buildHeader(sid);
    const cmd = Buffer.from([
      0x01, 0x01,                              // CMD: Memory Area Read
      area & 0xff,                             // memory area code
      (word >> 8) & 0xff, word & 0xff,         // beginning address (word)
      bit & 0xff,                              // bit (0 untuk word access)
      (count >> 8) & 0xff, count & 0xff,       // number of items
    ]);
    const frame = Buffer.concat([header, cmd]);
    return this.send(sid, frame);
  }

  /**
   * Memory Area Write (FINS command 0x0102).
   * @param data raw bytes; untuk word write = 2 bytes per word, untuk bit write = 1 byte per bit
   */
  async writeArea(area: number, word: number, bit: number, count: number, data: Buffer): Promise<void> {
    const sid = this.nextSid();
    const header = this.buildHeader(sid);
    const cmd = Buffer.from([
      0x01, 0x02,
      area & 0xff,
      (word >> 8) & 0xff, word & 0xff,
      bit & 0xff,
      (count >> 8) & 0xff, count & 0xff,
    ]);
    const frame = Buffer.concat([header, cmd, data]);
    await this.send(sid, frame);
  }

  private send(sid: number, frame: Buffer): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      this.requestCount++;
      let settled = false;
      const onDone = (resp: Buffer | null, err?: Error) => {
        if (settled) return;
        settled = true;
        if (err) {
          this.errorCount++;
          this.lastError = err.message;
          reject(err);
        } else if (resp) {
          resolve(resp);
        }
      };
      this.pending.set(sid, onDone);
      this.socket.send(frame, this.cfg.port, this.cfg.host, (err) => {
        if (err) {
          this.pending.delete(sid);
          onDone(null, err);
        }
      });
      setTimeout(() => {
        if (this.pending.has(sid)) {
          this.pending.delete(sid);
          onDone(null, new Error(`FINS timeout (sid=${sid})`));
        }
      }, this.cfg.timeoutMs);
    });
  }

  private handleResponse(msg: Buffer): void {
    if (msg.length < 14) {
      console.warn("[FINS] response too short:", msg.length);
      return;
    }
    const sid = msg[9];
    const handler = this.pending.get(sid);
    if (!handler) return;
    this.pending.delete(sid);

    // bytes 10-11: command echo, 12-13: end code
    const endCode = (msg[12] << 8) | msg[13];
    if (endCode !== 0x0000) {
      this.errorCount++;
      handler(null, new Error(`FINS end code ${endCode.toString(16).padStart(4, "0")}`));
      return;
    }
    // payload after end code
    handler(msg.subarray(14));
  }
}

// Decode word array dari response data (2 bytes per word, big-endian)
export const decodeWords = (data: Buffer, count: number): number[] => {
  const words: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i * 2 + 1 >= data.length) break;
    words.push((data[i * 2] << 8) | data[i * 2 + 1]);
  }
  return words;
};

// Encode word ke 2-byte big endian
export const encodeWord = (val: number): Buffer => {
  const b = Buffer.alloc(2);
  b[0] = (val >> 8) & 0xff;
  b[1] = val & 0xff;
  return b;
};
