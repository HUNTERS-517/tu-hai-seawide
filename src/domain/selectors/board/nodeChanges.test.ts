import test from "node:test";
import assert from "node:assert/strict";
import { contributions, factions, islands } from "../../testFixtures";
import { buildNodeBoard } from "./nodeBoard";
import { nodeChanges } from "./nodeChanges";

test("Node changes compare full server totals, preserving unchanged and decreasing scores", () => {
  const nodes = buildNodeBoard(
    islands.map((island) => ({
      ...island,
      factionScores: { a: 1000, b: 500 },
    })),
    contributions,
    factions
  );
  const compare = (totals: number[]) =>
    nodeChanges(nodes, {
      islands: islands.map((island, index) => ({
        ...island,
        factionScores: { a: totals[index] },
      })),
      contributions,
    });
  assert.deepEqual(
    compare([900, 1500]).map((node) => node.scoreDelta),
    [600, 0]
  );
  assert.deepEqual(
    compare([1600, 1700]).map((node) => node.scoreDelta),
    [-100, -200]
  );
  assert.ok(nodes.every((node) => node.scoreDelta === undefined));
});

test("First-day nodes compare against zero; missing history stays unknown", () => {
  const nodes = buildNodeBoard(islands, contributions, factions);
  assert.deepEqual(
    nodeChanges(nodes, { islands: [], contributions: [] }).map(
      (node) => node.scoreDelta
    ),
    [300, 350]
  );
  assert.ok(nodeChanges(nodes).every((node) => node.scoreDelta === undefined));
});

test("Older snapshots without faction totals use their node contributions", () => {
  const nodes = buildNodeBoard(islands, contributions, factions);
  assert.deepEqual(
    nodeChanges(nodes, {
      islands,
      contributions: contributions.map((entry) => ({
        ...entry,
        score: entry.score / 2,
      })),
    }).map((node) => node.scoreDelta),
    [150, 175]
  );
});
