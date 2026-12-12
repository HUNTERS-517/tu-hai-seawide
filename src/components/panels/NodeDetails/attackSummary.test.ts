import test from "node:test";
import assert from "node:assert/strict";
import { isAttackListTruncated } from "./attackSummary";

const attackers = Array.from({ length: 20 }, (_, index) => ({
  faction: index < 10 ? "east" : "west",
  score: 1_000_000,
}));

test("capped attack lists mark missing people for the node and selected faction", () => {
  assert.equal(isAttackListTruncated(attackers, 30_000_000), true);
  assert.equal(isAttackListTruncated(attackers, 20_000_000, "east"), true);
  assert.equal(isAttackListTruncated(attackers, 5_000_000, "north"), true);
});

test("a complete faction list stays exact even when another faction is missing people", () => {
  assert.equal(isAttackListTruncated(attackers, 10_000_000, "west"), false);
  assert.equal(isAttackListTruncated(attackers, 0, "north"), false);
  assert.equal(isAttackListTruncated(attackers, 20_000_000), false);
});

test("short lists, small score differences and excess row scores do not imply missing people", () => {
  assert.equal(isAttackListTruncated(attackers.slice(1), 30_000_000), false);
  assert.equal(isAttackListTruncated(attackers, 10_050_000, "east"), false);
  assert.equal(isAttackListTruncated(attackers, 9_000_000, "east"), false);
});
