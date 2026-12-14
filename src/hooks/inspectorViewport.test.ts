import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectorViewport, sameViewport } from "./inspectorViewport";

const limits = { minZoom: 0.05, maxZoom: 2 };
const size = { width: 800, height: 500 };
const full = { left: 0, right: 800, top: 0, bottom: 500, overlay: false };
const center = { position: { x: 400, y: 250 }, iconSize: 60 };

test("Opening from overview uses 38% without shifting the world center", () => {
  const target = inspectorViewport(
    { x: 340, y: 212.5, zoom: 0.15 },
    size,
    full,
    center,
    limits
  );
  assert.deepEqual(target, { x: 248, y: 155, zoom: 0.38 });
});

test("A visible island at a closer manual zoom leaves the camera unchanged", () => {
  const current = { x: 0, y: 0, zoom: 0.7 };
  assert.ok(
    sameViewport(
      inspectorViewport(current, size, full, center, limits),
      current
    )
  );
});

test("An offscreen island is brought inside the drawer's uncovered map area", () => {
  const area = { ...full, right: 440, overlay: true };
  const island = { position: { x: 2400, y: 1400 }, iconSize: 60 };
  const target = inspectorViewport(
    { x: 0, y: 0, zoom: 0.38 },
    size,
    area,
    island,
    limits
  );
  const screenX = target.x + island.position.x * target.zoom;
  const screenY = target.y + island.position.y * target.zoom;
  assert.equal(target.zoom, 0.38);
  assert.ok(
    screenX >= 0 &&
      screenX + (island.iconSize * target.zoom) / 2 + 48 <= area.right + 1e-8
  );
  assert.ok(
    screenY >= 0 &&
      screenY + (island.iconSize * target.zoom) / 2 + 48 <= area.bottom + 1e-8
  );
});

test("A short sheet opening reduces zoom enough to fit the island", () => {
  const area = { ...full, bottom: 30, overlay: true };
  const target = inspectorViewport(
    { x: 0, y: 0, zoom: 0.38 },
    size,
    area,
    center,
    limits
  );
  assert.ok(target.zoom < 0.38);
  assert.ok((center.iconSize + 48) * target.zoom <= area.bottom + 1e-8);
  assert.ok(
    Math.abs(target.y + center.position.y * target.zoom - area.bottom / 2) <
      1e-8
  );
});

test("Framing the same island again is stable and needs no second camera move", () => {
  const island = { position: { x: -2000, y: -1800 }, iconSize: 60 };
  const current = inspectorViewport(
    { x: 0, y: 0, zoom: 0.15 },
    size,
    full,
    island,
    limits
  );
  const repeated = inspectorViewport(current, size, full, island, limits);
  assert.ok(sameViewport(current, repeated));
  assert.equal(sameViewport(current, { ...current, x: current.x + 1 }), false);
});

test("A desktop zoom above the mobile cap is clamped before framing", () => {
  const target = inspectorViewport(
    { x: 0, y: 0, zoom: 1.8 },
    size,
    full,
    center,
    { minZoom: 0.05, maxZoom: 1 }
  );
  assert.equal(target.zoom, 1);
  const repeated = inspectorViewport(target, size, full, center, {
    minZoom: 0.05,
    maxZoom: 1,
  });
  assert.ok(sameViewport(target, repeated));
});

test("A short overlay cannot push zoom below the map's fit floor", () => {
  const target = inspectorViewport(
    { x: 0, y: 0, zoom: 0.38 },
    size,
    { ...full, bottom: 5, overlay: true },
    center,
    { minZoom: 0.15, maxZoom: 1 }
  );
  assert.equal(target.zoom, 0.15);
});
