import type { Viewport } from "@xyflow/react";
import { clampZoom, type ZoomLimits } from "./inspectorViewport";

export interface ViewportSnapshot {
  viewport: Viewport;
  width: number;
  height: number;
  factionFocus: { factionId: string | null } | null;
}

export function restoredViewport(
  snapshot: ViewportSnapshot,
  size: { width: number; height: number },
  limits: ZoomLimits
): Viewport {
  const original = snapshot.viewport;
  const zoom = clampZoom(original.zoom, limits);
  return {
    x:
      size.width / 2 -
      ((snapshot.width / 2 - original.x) / original.zoom) * zoom,
    y:
      size.height / 2 -
      ((snapshot.height / 2 - original.y) / original.zoom) * zoom,
    zoom,
  };
}

// Giữ góc gốc đến khi trả camera xong; completion cũ không kết thúc phiên mới.
export function createViewportReturn() {
  let snapshot: ViewportSnapshot | null = null;
  let revision = 0;
  return {
    get snapshot() {
      return snapshot;
    },
    capture(value: ViewportSnapshot) {
      ++revision;
      snapshot ??= value;
    },
    cancel() {
      ++revision;
    },
    clear() {
      ++revision;
      snapshot = null;
    },
    async restore(move: (value: ViewportSnapshot) => Promise<unknown>) {
      if (!snapshot) return;
      const pending = ++revision;
      await move(snapshot);
      if (revision === pending) snapshot = null;
    },
  };
}
