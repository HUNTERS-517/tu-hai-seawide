import test from "node:test";
import assert from "node:assert/strict";
import { buildServerLeaderboard } from "./leaderboard";
import { playerChanges } from "./playerChanges";
import { contributions, factions, row } from "../../testFixtures";

const players = buildServerLeaderboard(
  [
    { rank: 1, playerId: "p1", name: "One", faction: "a", score: 500 },
    { rank: 2, playerId: "p2", name: "Two", faction: "b", score: 200 },
    { rank: 3, playerId: "p3", name: "Three", faction: "a", score: 50 },
  ],
  contributions,
  factions
);

test("Daily changes use server totals/ranks and match allocations by player and island", () => {
  const result = playerChanges(players, {
    playerBoard: [
      { rank: 3, playerId: "p1", name: "One", faction: "a", score: 400 },
      { rank: 1, playerId: "p2", name: "Two", faction: "b", score: 250 },
      { rank: 3, playerId: "p3", name: "Three", faction: "a", score: 50 },
    ],
    contributions: [
      row({ playerId: "p1", nodeId: "1-1", score: 150 }),
      row({ playerId: "p2", nodeId: "2-1", score: 1000 }),
    ],
  });
  assert.deepEqual(
    result.map((p) => [p.id, p.rankDelta, p.scoreDelta]),
    [
      ["p1", 2, 100],
      ["p2", -1, -50],
      ["p3", 0, 0],
    ]
  );
  assert.deepEqual(
    result[0].allocations.map((a) => [a.nodeId, a.scoreDelta]),
    [
      ["2-1", 300],
      ["1-1", -50],
    ]
  );
  assert.equal(result[1].allocations[0].scoreDelta, 200);
  assert.equal("scoreDelta" in players[0], false);
});

test("Missing history and players outside yesterday's board keep global changes unknown", () => {
  const unknown = playerChanges(players);
  assert.ok(
    unknown.every(
      (p) => p.scoreDelta === undefined && p.rankDelta === undefined
    )
  );
  assert.ok(
    unknown.every((p) => p.allocations.every((a) => a.scoreDelta === undefined))
  );
  const outside = playerChanges(players, {
    playerBoard: [],
    contributions: [],
  });
  assert.ok(
    outside.every(
      (p) => p.scoreDelta === undefined && p.rankDelta === undefined
    )
  );
});

test("First event day compares points against zero without inventing previous ranks", () => {
  const result = playerChanges(players, {
    playerBoard: [],
    contributions: [],
    firstDay: true,
  });
  assert.ok(
    result.every((p) => p.scoreDelta === p.score && p.rankDelta === undefined)
  );
  assert.ok(
    result.every((p) => p.allocations.every((a) => a.scoreDelta === a.score))
  );
});
