import { useMemo } from "react";
import { lockedUntil as lockedUntilDay } from "../../data/eventCalendar";
import { factions } from "../../data/factions";
import { buildMapEdges } from "../../domain/buildMapEdges";
import { buildMapNodes, matchNodeIds } from "../../domain/buildMapNodes";
import { NO_GUILD } from "../../domain/selectors";
import { openIsland } from "../../stores/commands";
import { useDataset, useMapData } from "../../stores/dataset";
import { useDebug } from "../../stores/debug";
import { selectNodeHighlight, useMapView } from "../../stores/mapView";
import { usePanel } from "../../stores/panel";
import { useSelection } from "../../stores/selection";
import type { Edge } from "@xyflow/react";
import type { AppNode } from "../../types";
import { useHistoryGraph } from "./useHistoryGraph";

// Nodes/edges cho canvas — derived từ mapView (lọc) + debug (màu/overlay) +
// selection (chọn/ghim). Component nào cần graph tự subscribe hook này, thay
// vì App tính rồi truyền xuống.
export function useMapGraph(): { nodes: AppNode[]; edges: Edge[] } {
  const selectedIsland = useSelection((state) => state.selected);
  const openFaction = usePanel((state) => state.openFaction);
  const pinned = useSelection((state) => state.pinned);
  const togglePin = useSelection((state) => state.togglePin);
  const showAll = useMapView((state) => state.showAll);
  const filter = useMapView((state) => state.filter);
  const nodeHighlight = useMapView(selectNodeHighlight);
  const debug = useDebug((state) => state.debug);
  const neutralColor = useDebug((state) => state.neutralColor);
  const neutralOpacity = useDebug((state) => state.neutralOpacity);
  const round = useDataset((state) => state.round);
  const day = useDataset((state) => state.day);
  const {
    nodeIdsByGuild,
    nodeIdsByPlayer,
    ownedIslands,
    routes,
    scoresByNode,
    frontlineByNode,
    defendNodeIds,
    canvasIconByNode,
    attackerByNode,
    contributions,
    players,
    leaderboard,
    factionBoard,
  } = useMapData();

  const selected =
    selectedIsland ??
    ownedIslands.find(
      (island) => island.base && (island.owner ?? island.id) === openFaction
    )?.id ??
    null;

  // Đảo còn khóa ở ngày đang xem (lịch mở theo tier) → id → ngày mở.
  const lockedUntil = useMemo(() => {
    const locked = new Map<string, string>();
    for (const island of ownedIslands) {
      if (island.base) continue;
      const unlock = lockedUntilDay(round, day, island.tier);
      if (unlock) locked.set(island.id, unlock);
    }
    return locked;
  }, [ownedIslands, round, day]);
  // Highlight trực tiếp từ chi tiết căn cứ hoặc BXH Cứ điểm ưu tiên hơn
  // filter guild/player.
  const matched = useMemo(
    () =>
      nodeHighlight
        ? new Set(nodeHighlight)
        : matchNodeIds(filter, nodeIdsByGuild, nodeIdsByPlayer),
    [nodeHighlight, filter, nodeIdsByGuild, nodeIdsByPlayer]
  );
  // Highlight đóng góp trên từng đảo khi filter theo player hoặc guild: dải
  // màu đặc trong thanh điểm phe = phần của player/guild đó.
  const playerHighlight = useMemo(() => {
    if (!filter) return undefined;
    const scoresMap = new Map<string, number>();
    const add = (nodeId: string, score: number) =>
      scoresMap.set(nodeId, (scoresMap.get(nodeId) ?? 0) + score);
    if (filter.kind === "player") {
      const player =
        players.find((p) => p.id === filter.id) ??
        leaderboard.find((r) => r.id === filter.id);
      if (!player) return undefined;
      for (const c of contributions)
        if (c.playerId === filter.id) add(c.nodeId, c.score);
      return { faction: player.faction, scoresByNode: scoresMap };
    }
    // Guild: cùng rule nodeIdsByGuild — guildId không có row server rơi
    // "Không guild"; bucket đó chỉ tính trong phe đang mở ở BXH.
    const knownGuildIds = new Set(
      factionBoard.flatMap((entry) =>
        entry.guilds.filter((g) => g.id !== NO_GUILD).map((g) => g.id)
      )
    );
    const noGuild = filter.id === NO_GUILD;
    let faction: string | undefined = noGuild
      ? (openFaction ?? undefined)
      : undefined;
    for (const c of contributions) {
      const inGuild = noGuild
        ? !(c.guildId && knownGuildIds.has(c.guildId)) && c.faction === faction
        : c.guildId === filter.id;
      if (!inGuild) continue;
      faction ??= c.faction;
      add(c.nodeId, c.score);
    }
    return faction ? { faction, scoresByNode: scoresMap } : undefined;
  }, [filter, players, leaderboard, contributions, factionBoard, openFaction]);
  const nodes = useMemo(
    () =>
      buildMapNodes(
        ownedIslands,
        scoresByNode,
        frontlineByNode,
        defendNodeIds,
        factions,
        {
          selected,
          pinned,
          showAll,
          matched,
          lockedUntil,
          debug,
          playerHighlight,
        },
        { openIsland, togglePin },
        canvasIconByNode
      ),
    [
      ownedIslands,
      scoresByNode,
      frontlineByNode,
      defendNodeIds,
      canvasIconByNode,
      selected,
      pinned,
      showAll,
      matched,
      lockedUntil,
      debug,
      playerHighlight,
      togglePin,
    ]
  );
  // Edges không highlight theo filter nhưng dim xuống khi có filter (node
  // highlight nổi lên) — recompute theo matched + màu/opacity trung lập.
  const edges = useMemo(
    () =>
      buildMapEdges(
        routes,
        ownedIslands,
        factions,
        matched !== null,
        neutralColor,
        // Edge neutral đậm hơn node: opacity mặc định 0.55 → 0.6875.
        Math.min(1, neutralOpacity * 1.25),
        attackerByNode,
        new Set(lockedUntil.keys()),
        defendNodeIds
      ),
    [
      routes,
      ownedIslands,
      matched,
      neutralColor,
      neutralOpacity,
      attackerByNode,
      defendNodeIds,
      lockedUntil,
    ]
  );
  return useHistoryGraph(nodes, edges);
}
