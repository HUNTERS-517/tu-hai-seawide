import test from "node:test";
import assert from "node:assert/strict";
import { scoresForNode } from "./selectors";
import { buildMapEdges } from "./buildMapEdges";
import { buildMapNodes, matchNodeIds } from "./buildMapNodes";
import type { Island } from "../types";
import { contributions, factions, islands } from "./testFixtures";
import { layoutNodes } from "../data/map-layout";

test("All-stats popups paint above lower neighbors regardless of input order", () => {
  const ids = ["1-11", "2-14", "2-7", "1-8"];
  const nearby: Island[] = layoutNodes
    .filter((node) => ids.includes(node.id))
    .map((node) => ({ ...node, owner: null, claimThreshold: 1 }));
  const project = (input: Island[], showAll: boolean) =>
    new Map(
      buildMapNodes(
        input,
        new Map(),
        new Map(),
        new Set(),
        factions,
        { selected: null, pinned: new Set(), showAll, matched: null },
        { openIsland: () => {}, togglePin: () => {} }
      ).map((node) => [node.id, node.zIndex!])
    );
  const layers = project(nearby, true);
  assert.ok(layers.get("1-11")! > layers.get("2-14")!);
  assert.ok(layers.get("2-7")! > layers.get("1-8")!);
  const reversed = project([...nearby].reverse(), true);
  for (const id of ids) assert.equal(layers.get(id), reversed.get(id));
  assert.ok([...project(nearby, false).values()].every((layer) => layer === 1));
});

test("Map projection keeps pinning independent from global stats and filtering", () => {
  const scoresByNode = new Map(
    islands.map((island) => [
      island.id,
      scoresForNode(island, contributions, factions),
    ])
  );
  const nodes = buildMapNodes(
    islands,
    scoresByNode,
    new Map(),
    new Set(),
    factions,
    {
      selected: "1-1",
      pinned: new Set(["2-1"]),
      showAll: false,
      matched: new Set(["1-1"]),
    },
    { openIsland: () => {}, togglePin: () => {} }
  );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  assert.equal(byId.get("1-1")?.data.active, true);
  assert.equal(byId.get("1-1")?.data.dim, false);
  assert.equal(byId.get("1-1")?.data.pinned, false);
  assert.equal(byId.get("2-1")?.data.pinned, true);
  assert.equal(byId.get("2-1")?.data.dim, true);
  assert.equal(byId.get("2-1")?.zIndex, 10);
  const all = buildMapNodes(
    islands,
    scoresByNode,
    new Map(),
    new Set(),
    factions,
    { selected: null, pinned: new Set(), showAll: false, matched: null },
    { openIsland: () => {}, togglePin: () => {} }
  );
  assert.equal(
    all.every((node) => !node.data.dim),
    true
  );
});

test("Selecting outside a filter keeps the island dim and the matching islands lit", () => {
  for (const matched of [new Set(["1-1"]), new Set<string>()]) {
    const nodes = buildMapNodes(
      islands,
      new Map(),
      new Map(),
      new Set(),
      factions,
      { selected: "2-1", pinned: new Set(), showAll: false, matched },
      { openIsland: () => {}, togglePin: () => {} }
    );
    const selected = nodes.find((node) => node.id === "2-1")!;
    assert.equal(selected.data.active, true);
    assert.equal(selected.data.dim, true);
    assert.equal(selected.data.matched, false);
    assert.equal(
      nodes.find((node) => node.id === "1-1")?.data.dim,
      !matched.has("1-1")
    );
  }
});

test("Map projection carries icon, frontline info and defend flag onto node data", () => {
  const scoresByNode = new Map(
    islands.map((island) => [
      island.id,
      scoresForNode(island, contributions, factions),
    ])
  );
  const nodes = buildMapNodes(
    islands,
    scoresByNode,
    new Map([["1-1", { rival: factions[1], ratio: 0.5 }]]),
    new Set(["2-1"]),
    factions,
    { selected: null, pinned: new Set(), showAll: false, matched: null },
    { openIsland: () => {}, togglePin: () => {} },
    new Map([
      ["1-1", "frontline"],
      ["2-1", "defend"],
    ])
  );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  assert.equal(byId.get("1-1")?.data.canvasIcon, "frontline");
  assert.equal(byId.get("2-1")?.data.canvasIcon, "defend");
  assert.deepEqual(byId.get("1-1")?.data.frontline, {
    rival: factions[1],
    ratio: 0.5,
  });
  assert.equal(byId.get("2-1")?.data.frontline, undefined);
  assert.equal(byId.get("2-1")?.data.defend, true);
  assert.equal(byId.get("1-1")?.data.defend, false);
});

test("Map projection attaches playerHighlight when filtering by player", () => {
  const scoresByNode = new Map(
    islands.map((island) => [
      island.id,
      scoresForNode(island, contributions, factions),
    ])
  );
  const nodes = buildMapNodes(
    islands,
    scoresByNode,
    new Map(),
    new Set(),
    factions,
    {
      selected: null,
      pinned: new Set(),
      showAll: true,
      matched: new Set(["1-1"]),
      playerHighlight: {
        faction: "east",
        scoresByNode: new Map([["1-1", 5000]]),
      },
    },
    { openIsland: () => {}, togglePin: () => {} }
  );
  const byId = new Map(nodes.map((n) => [n.id, n]));
  assert.deepEqual(byId.get("1-1")?.data.playerHighlight, {
    faction: "east",
    score: 5000,
  });
  assert.deepEqual(byId.get("2-1")?.data.playerHighlight, {
    faction: "east",
    score: 0,
  });
});

test("Guild/player filter matches nodes by contribution", () => {
  const nodeIdsByGuild = new Map<string, Set<string>>([
    ["G", new Set(["2-1"])],
    ["Không guild", new Set(["1-1", "2-1"])],
  ]);
  const nodeIdsByPlayer = new Map<string, Set<string>>([
    ["p1", new Set(["1-1", "2-1"])],
    ["p2", new Set(["1-1"])],
    ["p3", new Set(["2-1"])],
  ]);
  assert.deepEqual(
    matchNodeIds({ kind: "guild", id: "G" }, nodeIdsByGuild, nodeIdsByPlayer),
    new Set(["2-1"])
  );
  // "Không guild" gộp mọi player không guild — p1 và p2.
  assert.deepEqual(
    matchNodeIds(
      { kind: "guild", id: "Không guild" },
      nodeIdsByGuild,
      nodeIdsByPlayer
    ),
    new Set(["1-1", "2-1"])
  );
  assert.deepEqual(
    matchNodeIds({ kind: "player", id: "p1" }, nodeIdsByGuild, nodeIdsByPlayer),
    new Set(["1-1", "2-1"])
  );
  assert.deepEqual(
    matchNodeIds(
      { kind: "guild", id: "Trống" },
      nodeIdsByGuild,
      nodeIdsByPlayer
    ),
    new Set()
  );
  assert.equal(matchNodeIds(null, nodeIdsByGuild, nodeIdsByPlayer), null);
});

test("Edge stroke prefers faction edgeColor over color", () => {
  const withEdge = [
    {
      id: "a",
      name: "A",
      color: "#123456",
      labelColor: "#0000ff",
      edgeColor: "#cc9a00",
    },
  ];
  const [edge] = buildMapEdges(
    [{ source: "1-1", target: "1-1" }],
    islands,
    withEdge
  );
  assert.equal(edge?.style?.stroke, "#cc9a00");
});

test("Edges style by ownership and dim under filter", () => {
  const neutral: Island = {
    id: "3-9",
    name: "Đảo Trung",
    position: { x: 90, y: 90 },
    owner: null,
    claimThreshold: 1,
  };
  const withNeutral = [...islands, neutral];
  const routes = [
    { source: "3-9", target: "3-9" },
    { source: "3-9", target: "1-1" },
    { source: "1-1", target: "2-1" },
    { source: "1-1", target: "1-1" },
  ];
  const edges = buildMapEdges(routes, withNeutral, factions);
  assert.equal(edges[0]?.style?.strokeDasharray, "16 16");
  assert.equal(edges[1]?.style?.strokeDasharray, "16 16");
  assert.equal(edges[2]?.style?.strokeDasharray, "16 16");
  assert.equal(edges[3]?.style?.strokeDasharray, undefined);
  assert.equal(edges[2]?.style?.stroke, "#9caeb9");
  assert.equal(edges[3]?.style?.stroke, "#123456");
  // Edge sở hữu phe đậm + đậm màu; neutral link nhạt (opacity mặc định 0.5
  // từ neutralOpacity) để đỡ rối toàn cảnh.
  assert.equal(edges[3]?.style?.strokeWidth, 8);
  assert.equal(edges[3]?.style?.opacity, 0.7);
  assert.equal(edges[0]?.style?.strokeWidth, 6);
  assert.equal(edges[0]?.style?.opacity, 0.5);
  assert.equal(edges[2]?.style?.opacity, 0.5);
  // Có filter: mọi connection dim xuống để node highlight nổi lên.
  const dimmed = buildMapEdges(routes, withNeutral, factions, true);
  assert.equal(dimmed[3]?.style?.opacity, 0.1);
  assert.equal(dimmed[0]?.style?.opacity, 0.06);
  assert.equal(dimmed[3]?.style?.strokeWidth, 8);
  assert.equal(dimmed[2]?.style?.strokeDasharray, "16 16");
});

test("Routes from the threatening faction draw dashes in its color", () => {
  const routes = [
    { source: "1-1", target: "1-1" },
    { source: "1-1", target: "2-1" },
    { source: "2-1", target: "2-1" },
  ];
  // Chỉ 1-1 bị b đe dọa: route từ lãnh thổ b vẽ dash màu b, khoảng trống
  // gấp 2 đoạn màu; route nội phe a giữ style cũ.
  const one = buildMapEdges(
    routes,
    islands,
    factions,
    false,
    "#999999",
    0.5,
    new Map([["1-1", "b"]])
  );
  assert.equal(one[0]?.data, undefined);
  assert.equal(one[0]?.style?.stroke, "#123456");
  assert.equal(one[1]?.style?.stroke, "#abcdef");
  assert.equal(one[1]?.style?.strokeDasharray, "16 32");
  // Route không chạm node bị tấn công giữ nguyên style cũ.
  assert.equal(one[2]?.data, undefined);
  assert.equal(one[2]?.style?.strokeDasharray, undefined);
  assert.equal(one[2]?.style?.stroke, "#abcdef");
  // Hai đầu bị tấn công: màu phe tấn công mỗi đầu.
  const both = buildMapEdges(
    routes,
    islands,
    factions,
    true,
    "#999999",
    0.5,
    new Map([
      ["1-1", "b"],
      ["2-1", "a"],
    ])
  );
  // Hai phe đe dọa lẫn nhau: màu b – trống – màu a – trống.
  assert.equal(both[1]?.style?.stroke, "#abcdef");
  assert.equal(both[1]?.data?.secondaryStyle?.stroke, "#123456");
  assert.equal(both[1]?.style?.strokeDasharray, "16 80");
  // Filter vẫn dim.
  assert.equal(both[1]?.style?.opacity, 0.1);
});

test("Defend threats use dots and alternate with frontline dashes in either route order", () => {
  const routes = [
    { source: "1-1", target: "2-1" },
    { source: "2-1", target: "1-1" },
  ];
  const attackers = new Map([["1-1", "b"]]);
  const edges = () =>
    buildMapEdges(
      routes,
      islands,
      factions,
      false,
      undefined,
      undefined,
      attackers,
      undefined,
      new Set(["1-1"])
    );
  for (const edge of edges()) {
    assert.equal(edge.style?.strokeDasharray, "0 48");
    assert.equal(edge.style?.strokeLinecap, "round");
    assert.equal(edge.style?.stroke, "#abcdef");
  }
  attackers.set("2-1", "a");
  const [forward, reverse] = edges();
  for (const [dot, dash] of [
    [forward.style, forward.data?.secondaryStyle],
    [reverse.data?.secondaryStyle, reverse.style],
  ]) {
    assert.equal(dot?.stroke, "#abcdef");
    assert.equal(dot?.strokeDasharray, "0 96");
    assert.equal(dot?.strokeLinecap, "round");
    assert.equal(dash?.stroke, "#123456");
    assert.equal(dash?.strokeDasharray, "16 80");
    assert.equal(
      Math.abs(
        Number(dot?.strokeDashoffset) - Number(dash?.strokeDashoffset) + 8
      ),
      48
    );
  }
});
