import type { Contribution, Faction, FactionScore, Island } from "../../types";
import { attackersForNode, scoresForNode, type Attacker } from "./nodeScores";

export interface NodeDetailData {
  island: Island;
  owner?: Faction;
  scores: FactionScore[];
  total: number;
  attackers: Attacker[];
  previousScores?: FactionScore[];
}

export interface NodeDetailBaseline {
  islands: Island[];
  contributions: Contribution[];
}

export function nodeDetails(
  nodeId: string | null,
  islands: Island[],
  contributions: Contribution[],
  factions: Faction[],
  previous?: NodeDetailBaseline
): NodeDetailData | null {
  if (!nodeId) return null;
  const island = islands.find((node) => node.id === nodeId);
  if (!island) return null;
  const scores = scoresForNode(island, contributions, factions);
  const attackers = attackersForNode(nodeId, contributions, factions);
  const previousIsland = previous?.islands.find((node) => node.id === nodeId);
  const previousScores = previous
    ? scoresForNode(
        previousIsland ?? { ...island, factionScores: {} },
        previous.contributions,
        factions
      )
    : undefined;
  const previousPlayers = new Map(
    previous?.contributions
      .filter((entry) => entry.nodeId === nodeId)
      .map((entry) => [entry.playerId, entry.score])
  );
  return {
    island,
    owner: factions.find((faction) => faction.id === island.owner),
    scores,
    total: scores.reduce((sum, faction) => sum + faction.score, 0),
    attackers: attackers.map((entry) => ({
      ...entry,
      scoreDelta: previous
        ? entry.score - (previousPlayers.get(entry.playerId) ?? 0)
        : undefined,
    })),
    previousScores,
  };
}
