import type { ServerPlayerRow } from "../../../data/sea-live/types";
import type { Contribution } from "../../../types";
import type { LeaderboardPlayer } from "./types";

export interface PlayerBoardBaseline {
  playerBoard: ServerPlayerRow[];
  contributions: Contribution[];
  firstDay?: boolean;
}

export function playerChanges(
  players: LeaderboardPlayer[],
  previous?: PlayerBoardBaseline
) {
  const rows = new Map(previous?.playerBoard.map((row) => [row.playerId, row]));
  const allocations = new Map<string, Map<string, number>>();
  for (const entry of previous?.contributions ?? []) {
    let nodes = allocations.get(entry.playerId);
    if (!nodes) allocations.set(entry.playerId, (nodes = new Map()));
    nodes.set(entry.nodeId, entry.score);
  }
  return players.map((player) => {
    const row = rows.get(player.id);
    return {
      ...player,
      rankDelta: row ? row.rank - player.rank : undefined,
      // Ngoài top BXH hôm trước: không biết tổng điểm, không giả định là 0.
      scoreDelta: previous?.firstDay
        ? player.score
        : row
          ? player.score - row.score
          : undefined,
      allocations: player.allocations.map((entry) => ({
        ...entry,
        scoreDelta: previous
          ? entry.score - (allocations.get(player.id)?.get(entry.nodeId) ?? 0)
          : undefined,
      })),
    };
  });
}
