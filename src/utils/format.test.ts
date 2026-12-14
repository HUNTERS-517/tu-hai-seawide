import test from "node:test";
import assert from "node:assert/strict";
import { compact } from "./format";

test("compact selects units at the raw value boundaries", () => {
  for (const [value, expected] of [
    [0, "0"],
    [1, "1"],
    [999, "999"],
    [999.999, "999.99"],
    [1_000, "1k"],
    [1_001, "1k"],
    [999_999, "999.99k"],
    [1_000_000, "1M"],
    [1_000_001, "1M"],
    [1_000_000_000, "1000M"],
  ] as const) {
    assert.equal(compact(value), expected, String(value));
  }
});

test("compact cuts to two decimals without rounding up or trailing zeros", () => {
  for (const [value, expected] of [
    [2_000_000, "2M"],
    [12_500_000, "12.5M"],
    [12_345_678, "12.34M"],
    [12_999_999, "12.99M"],
    [71_579, "71.57k"],
    [1_239, "1.23k"],
    [1_250, "1.25k"],
    [1_130_000, "1.13M"],
    [1_129_999, "1.12M"],
    [10.999, "10.99"],
    [0.29, "0.29"],
    [1.13, "1.13"],
    [0.009, "0"],
    [1_234.567, "1.23k"],
  ] as const) {
    assert.equal(compact(value), expected, String(value));
  }
});

test("compact preserves the sign and unit for score decreases", () => {
  assert.equal(compact(-12_345_678), "-12.34M");
  assert.equal(compact(-999_999), "-999.99k");
  assert.equal(compact(-1_000), "-1k");
  assert.equal(compact(-999), "-999");
  assert.equal(compact(-0), "0");
  assert.equal(compact(-0.001), "0");
});
