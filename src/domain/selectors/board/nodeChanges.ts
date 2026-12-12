import type { NodeBoardEntry } from "./types";
import type { NodeDetailBaseline } from "../nodeDetails";
import { scoresForNode } from "../nodeScores";

// Compare the full faction totals, rather than the capped player board.
export function nodeChanges(
  nodes: NodeBoardEntry[],
  previous?: NodeDetailBaseline
): NodeBoardEntry[] {
  const islands = new Map(
    previous?.islands.map((island) => [island.id, island])
  );
  return nodes.map((entry) => {
    const previousTotal = previous
      ? scoresForNode(
          islands.get(entry.island.id) ?? {
            ...entry.island,
            factionScores: {},
          },
          previous.contributions,
          entry.scores
        ).reduce((sum, faction) => sum + faction.score, 0)
      : undefined;
    return {
      ...entry,
      scoreDelta:
        previousTotal === undefined ? undefined : entry.total - previousTotal,
    };
  });
}
