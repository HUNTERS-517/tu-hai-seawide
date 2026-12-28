import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNodeBoard,
  buildServerLeaderboard,
  frontlineNodes,
  nodeDetails,
  playersFromContributions,
  scoresForNode,
  searchIslands,
} from "./selectors";
import { contributions, factions, islands, row } from "./testFixtures";

test("Node-board rows are the single source of player identity", () => {
  const players = playersFromContributions(contributions);
  assert.deepEqual(
    players.map((p) => [p.id, p.name, p.faction, p.guild]),
    [
      ["p1", "One", "a", undefined],
      ["p2", "Two", "b", undefined],
      ["p3", "Three", "a", "G"],
    ]
  );
});

test("Players keep power and server from node rows", () => {
  const players = playersFromContributions([
    row({ playerId: "p1", score: 100, power: 30_000_000, server: 517 }),
  ]);
  assert.equal(players[0].power, 30_000_000);
  assert.equal(players[0].server, 517);
});

test("Queries prepare detail and allocation data without mutating the source", () => {
  const details = nodeDetails("1-1", islands, contributions, factions);
  assert.ok(details);
  assert.equal(details.total, 300);
  assert.equal(details.attackers[0]?.player?.name, "Two");
  assert.equal(details.attackers[0]?.factionInfo?.id, "b");
  assert.deepEqual(
    scoresForNode(
      { ...islands[0], id: "missing" },
      contributions,
      factions
    ).map((f) => f.score),
    [0, 0]
  );
  assert.equal(nodeDetails("missing", islands, contributions, factions), null);
});

test("Node detail compares faction totals and player scores at the same node", () => {
  const details = nodeDetails("1-1", islands, contributions, factions, {
    islands: [{ ...islands[0], factionScores: { a: 900, b: 80 } }],
    contributions: [
      row({ playerId: "p1", score: 40 }),
      row({ playerId: "p2", score: 1000, nodeId: "2-1" }),
    ],
  });
  assert.deepEqual(
    details?.previousScores?.map((entry) => entry.score),
    [900, 80]
  );
  assert.deepEqual(
    details?.attackers.map((entry) => [entry.playerId, entry.scoreDelta]),
    [
      ["p2", 200],
      ["p1", 60],
    ]
  );
});

test("Node detail uses zero before the first event day and leaves missing history unknown", () => {
  const firstDay = nodeDetails("1-1", islands, contributions, factions, {
    islands: [],
    contributions: [],
  });
  assert.deepEqual(
    firstDay?.previousScores?.map((entry) => entry.score),
    [0, 0]
  );
  assert.ok(
    firstDay?.attackers.every((entry) => entry.scoreDelta === entry.score)
  );
  const unknown = nodeDetails("1-1", islands, contributions, factions);
  assert.equal(unknown?.previousScores, undefined);
  assert.ok(
    unknown?.attackers.every((entry) => entry.scoreDelta === undefined)
  );
});

test("Node detail preserves a decrease instead of displaying it as a gain", () => {
  const details = nodeDetails("1-1", islands, contributions, factions, {
    islands,
    contributions: [row({ playerId: "p1", score: 150 })],
  });
  assert.equal(
    details?.attackers.find((entry) => entry.playerId === "p1")?.scoreDelta,
    -50
  );
});

test("Node board lists islands by display id with faction breakdowns", () => {
  const board = buildNodeBoard(islands, contributions, factions);
  assert.deepEqual(
    board.map((entry) => [entry.island.id, entry.total]),
    [
      ["1-1", 300],
      ["2-1", 350],
    ]
  );
  assert.equal(board[1].scores.find((f) => f.id === "a")?.score, 350);
  assert.equal(board[1].scores.find((f) => f.id === "b")?.score, 0);
});

test("Frontline flags owned nodes a connected rival pressures", () => {
  const nodes = [
    { ...islands[0], factionScores: { a: 200, b: 100 } }, // owner a
    { ...islands[1], factionScores: { b: 100, a: 80 } }, // owner b
  ];
  const fl = frontlineNodes(
    nodes,
    [{ source: "1-1", target: "2-1" }],
    contributions,
    factions
  );
  // Mỗi node đều có láng giềng thuộc phe nhì → cùng giao tranh; list sort
  // theo ratio giảm dần.
  assert.deepEqual(
    [...fl.entries()].map(([id, f]) => [id, f.owner.id, f.rival.id, f.ratio]),
    [
      ["2-1", "b", "a", 0.8],
      ["1-1", "a", "b", 0.5],
    ]
  );
});

test("Frontline rival is the strongest non-owner faction", () => {
  const fl = frontlineNodes(
    [
      { ...islands[0], factionScores: { a: 100, b: 20, c: 40 } },
      { ...islands[1], owner: "c", factionScores: { a: 10, b: 10, c: 10 } },
    ],
    [{ source: "1-1", target: "2-1" }],
    contributions,
    [
      ...factions,
      { id: "c", name: "C", color: "#cccccc", labelColor: "#333333" },
    ]
  );
  assert.equal(fl.get("1-1")?.rival.id, "c");
  assert.equal(fl.get("1-1")?.ratio, 0.4);
});

test("Neutral islands, weak pressure and cut-off rivals stay out", () => {
  const routes = [{ source: "1-1", target: "2-1" }];
  // Phe nhì 100/300 = 0.333 — dưới ngưỡng 40%.
  assert.equal(
    frontlineNodes(
      [{ ...islands[0], factionScores: { a: 300, b: 100 } }],
      routes,
      contributions,
      factions
    ).size,
    0
  );
  // Phe claim bị vượt điểm thì không còn là giao tranh dù phe nhì kề bên.
  assert.equal(
    frontlineNodes(
      [{ ...islands[0], factionScores: { a: 100, b: 101 } }, islands[1]],
      routes,
      contributions,
      factions
    ).has("1-1"),
    false
  );
  // Phe nhì có điểm cao hơn phe claim nhưng không owns láng giềng nào —
  // chồng điểm thô của phe đã bị cắt đường (ngưng xét ownership).
  assert.equal(
    frontlineNodes(
      [{ ...islands[0], factionScores: { a: 200, b: 100 } }],
      [],
      contributions,
      factions
    ).size,
    0
  );
  // Đảo chưa chủ: chưa phe nào thật sự commit.
  const neutral = [
    {
      id: "3-1",
      name: "Đảo Trống",
      position: { x: 0, y: 0 },
      owner: null,
      claimThreshold: 1,
      factionScores: { a: 100, b: 90 },
    },
  ];
  assert.equal(
    frontlineNodes(
      neutral,
      [{ source: "3-1", target: "1-1" }],
      contributions,
      factions
    ).size,
    0
  );
});

test("Server faction scores override the capped node-board sum", () => {
  // Server total cho "1-1" cao hơn Σ rows (a: 100, b: 200) — row bị cắt top-N.
  const withServer = islands.map((island) =>
    island.id === "1-1"
      ? { ...island, factionScores: { a: 1_000, b: 500 } }
      : island
  );
  const board = buildNodeBoard(withServer, contributions, factions);
  assert.deepEqual(
    board.map((entry) => [entry.island.id, entry.total]),
    [
      ["1-1", 1_500],
      ["2-1", 350],
    ]
  );
  const details = nodeDetails("1-1", withServer, contributions, factions);
  assert.deepEqual(
    details?.scores.map((f) => f.score),
    [1_000, 500]
  );
  // Danh sách player vẫn là node-board rows.
  assert.deepEqual(
    details?.attackers.map((a) => a.playerId),
    ["p2", "p1"]
  );
});

test("Node board carries per-node attackers for the expanded row", () => {
  const node = buildNodeBoard(islands, contributions, factions).find(
    (entry) => entry.island.id === "2-1"
  )!;
  // Sort theo điểm đóng góp giảm dần, kèm factionInfo để tô màu phe.
  assert.deepEqual(
    node.attackers.map((a) => [a.playerId, a.score]),
    [
      ["p1", 300],
      ["p3", 50],
    ]
  );
  assert.equal(node.attackers[0]?.factionInfo?.id, "a");
});

test("Search handles whitespace, casing, indexes, empty queries and result limits", () => {
  assert.deepEqual(searchIslands("   ", islands), []);
  assert.equal(searchIslands("đảo", islands).length, 2);
  assert.equal(searchIslands("BIỂN", islands)[0]?.id, "2-1");
  assert.equal(searchIslands("1-1", islands)[0]?.name, "Đảo Gió");
  assert.equal(searchIslands("không có", islands).length, 0);
  assert.equal(searchIslands("đảo", islands, 1).length, 1);
});

test("Server leaderboard keeps server rank/score and joins allocations", () => {
  const rows = [
    {
      rank: 1,
      playerId: "p2",
      name: "Two",
      faction: "b",
      score: 900,
      power: 12_000_000,
    },
    { rank: 2, playerId: "p1", name: "One", faction: "a", score: 300 },
    // Trên server board nhưng không lọt top-N node nào → allocations rỗng.
    { rank: 3, playerId: "p9", name: "#p9", faction: "a", score: 1 },
  ];
  const board = buildServerLeaderboard(rows, contributions, factions);
  // Thứ tự server giữ nguyên — không sort lại theo score/allocations.
  assert.deepEqual(
    board.map((p) => [p.id, p.score, p.nodes]),
    [
      ["p2", 900, 1],
      ["p1", 300, 2],
      ["p9", 1, 0],
    ]
  );
  assert.equal(board[0].factionInfo?.id, "b");
  // Lực chiến từ brief đi theo row — thiếu brief thì undefined (UI ẩn "| lc").
  assert.equal(board[0].power, 12_000_000);
  assert.equal(board[1].power, undefined);
  // Hạng server giữ trên row — badge đầu row không đổi khi list sort theo LC.
  assert.deepEqual(
    board.map((p) => [p.id, p.rank]),
    [
      ["p2", 1],
      ["p1", 2],
      ["p9", 3],
    ]
  );
  // playerAllocations sort theo score giảm dần.
  assert.deepEqual(
    board[1].allocations.map((a) => [a.nodeId, a.score]),
    [
      ["2-1", 300],
      ["1-1", 100],
    ]
  );
});
