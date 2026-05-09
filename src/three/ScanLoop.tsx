import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { usePlcStore } from "../store/plcStore";
import { useBridgeStore } from "../live/bridgeClient";

const SCAN_INTERVAL_MS = 20; // 50 Hz untuk SIM mode

// Drives PLC scan cycle.
// - SIM mode: jalankan engine internal di useFrame (50 Hz).
// - LIVE mode: tidak run scan; state diterima via bridge values, di-sync ke mem
//   (subscribe useBridgeStore di useEffect terpisah).
export function ScanLoop() {
  const accum = useRef(0);

  useFrame((_, dt) => {
    const mode = usePlcStore.getState().mode;
    if (mode !== "SIM") return; // skip internal scan saat LIVE
    accum.current += dt * 1000;
    const scan = usePlcStore.getState().scan;
    while (accum.current >= SCAN_INTERVAL_MS) {
      scan(SCAN_INTERVAL_MS);
      accum.current -= SCAN_INTERVAL_MS;
    }
  });

  // LIVE: subscribe ke bridge values, tiap update sync ke plcStore.mem
  useEffect(() => {
    let lastValuesRef = "";
    const unsubscribe = useBridgeStore.subscribe((s) => {
      const mode = usePlcStore.getState().mode;
      if (mode !== "LIVE") return;
      // Hindari kerja redundant kalau values reference sama
      const ref = JSON.stringify(s.values);
      if (ref === lastValuesRef) return;
      lastValuesRef = ref;
      usePlcStore.getState().syncFromBridge(s.values);
    });
    return unsubscribe;
  }, []);

  return null;
}
