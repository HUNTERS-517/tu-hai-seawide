import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createViewportReturn,
  restoredViewport,
  type ViewportSnapshot,
} from "./viewportReturn";

const original: ViewportSnapshot = {
  viewport: { x: 120, y: 80, zoom: 1.8 },
  width: 1000,
  height: 600,
  factionFocus: null,
};
function deferred() {
  let finish!: () => void;
  const promise = new Promise<void>((resolve) => {
    finish = resolve;
  });
  return { promise, finish };
}

test("Reopening during restore keeps the original snapshot after old animation finishes", async () => {
  const session = createViewportReturn();
  session.capture(original);
  const animation = deferred();
  const returning = session.restore(() => animation.promise);
  session.cancel();
  session.capture({ ...original, viewport: { x: 200, y: 100, zoom: 0.7 } });
  animation.finish();
  await returning;
  assert.equal(session.snapshot, original);
  await session.restore(async (snapshot) => {
    assert.equal(snapshot, original);
  });
  assert.equal(session.snapshot, null);
});

test("A faction command discards the snapshot without letting stale completion clear the next one", async () => {
  const session = createViewportReturn();
  session.capture(original);
  const animation = deferred();
  const returning = session.restore(() => animation.promise);
  session.clear();
  const next = { ...original, factionFocus: { factionId: "east" } };
  session.capture(next);
  animation.finish();
  await returning;
  assert.equal(session.snapshot, next);
});

test("Restore after a breakpoint clamps zoom and preserves the original world center", () => {
  const target = restoredViewport(
    original,
    { width: 390, height: 500 },
    { minZoom: 0.05, maxZoom: 1 }
  );
  assert.equal(target.zoom, 1);
  assert.equal(
    (195 - target.x) / target.zoom,
    (500 - original.viewport.x) / original.viewport.zoom
  );
  assert.equal(
    (250 - target.y) / target.zoom,
    (300 - original.viewport.y) / original.viewport.zoom
  );
});

test("A larger fit floor also keeps the world center; unchanged dimensions restore exactly", () => {
  const snapshot = { ...original, viewport: { x: 100, y: 60, zoom: 0.07 } };
  const target = restoredViewport(
    snapshot,
    { width: 1400, height: 800 },
    { minZoom: 0.15, maxZoom: 2 }
  );
  assert.equal(target.zoom, 0.15);
  assert.equal(
    (700 - target.x) / target.zoom,
    (500 - snapshot.viewport.x) / snapshot.viewport.zoom
  );
  assert.deepEqual(
    restoredViewport(original, original, { minZoom: 0.05, maxZoom: 2 }),
    original.viewport
  );
});
