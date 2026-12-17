import test from "node:test";
import assert from "node:assert/strict";
import { buildFactionBoard } from "./factionBoard";
import { factionChanges } from "./factionChanges";
import { contributions, factions, islands, row } from "../../testFixtures";

const withGuild = contributions.map((entry) => ({
  ...entry,
  guildId: entry.playerId === "p2" ? undefined : "10",
}));
const board = buildFactionBoard(
  withGuild,
  factions,
  islands,
  { a: [{ guildId: "10", name: "G", score: 450 }] },
  "score",
  { a: 900 }
);

test("Faction deltas use server guild totals, fuel and member contributions", () => {
  const [a] = factionChanges(board, {
    contributions: [row({ playerId: "p1", score: 100 })],
    factionGuilds: { a: [{ guildId: "10", name: "G", score: 300 }] },
    fuel: { a: 600 },
  });
  assert.equal(a.scoreDelta, 150);
  assert.equal(a.fuelDelta, 300);
  const guild = a.guilds.find((entry) => entry.id === "10");
  assert.equal(guild?.scoreDelta, 150);
  assert.deepEqual(
    guild?.members.map((member) => [member.id, member.scoreDelta]),
    [
      ["p1", 300],
      ["p3", 50],
    ]
  );
});

test("First day deltas equal current values; missing baseline leaves them unset", () => {
  const [first] = factionChanges(board, { contributions: [], firstDay: true });
  assert.equal(first.scoreDelta, first.score);
  assert.equal(first.fuelDelta, 900);
  const [none] = factionChanges(board, { contributions: [] });
  assert.equal(none.scoreDelta, undefined);
  assert.equal(none.fuelDelta, undefined);
  assert.equal(factionChanges(board)[0].scoreDelta, undefined);
});
