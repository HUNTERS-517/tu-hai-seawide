// Translate routes to React Flow edges.
import type { Edge } from "@xyflow/react";
import type { CSSProperties } from "react";
import type { Faction, Island, Route } from "../types";

// Route dẫn đe dọa: độ dài một đoạn màu và khoảng trống giữa hai đoạn.
export const ROUTE_DASH = 16;
export const ROUTE_GAP = ROUTE_DASH * 2;

// Route dẫn đe dọa vào node cần thủ / tranh chấp: một màu (một chiều) hoặc
// hai màu xen kẽ (hai phe đe dọa lẫn nhau).
export interface RouteEdgeData extends Record<string, unknown> {
  secondaryStyle?: CSSProperties;
  history?: {
    previous: {
      style?: CSSProperties;
      secondaryStyle?: CSSProperties;
    };
    delay: number;
    duration: number;
    slot: number;
    reverse: boolean;
    retreat?: { delay: number; duration: number; reverse: boolean };
  };
}

export function buildMapEdges(
  routes: Route[],
  islands: Island[],
  factions: Faction[],
  filterActive = false,
  // Màu + opacity nhóm trung lập (edge không thuộc phe) — chỉnh từ picker debug.
  neutralColor = "#9caeb9",
  neutralOpacity = 0.5,
  // nodeId → phe đang đe dọa node cần thủ / tranh chấp.
  attackerByNode: ReadonlyMap<string, string> = new Map(),
  // Node còn khóa ở ngày đang xem — route chạm node khóa vẽ nét đứt mờ.
  lockedIds: ReadonlySet<string> = new Set(),
  defendNodeIds: ReadonlySet<string> = new Set()
): Edge<RouteEdgeData>[] {
  const byId = new Map(islands.map((island) => [island.id, island]));
  const factionColor = (id: string | undefined) => {
    const faction = factions.find((entry) => entry.id === id);
    return faction ? (faction.edgeColor ?? faction.color) : undefined;
  };
  // Filter không highlight edge — chỉ dim toàn bộ connection để node được
  // highlight nổi lên.
  return routes.map((route) => {
    const source = byId.get(route.source);
    const target = byId.get(route.target);
    const faction =
      source?.owner && source.owner === target?.owner
        ? factions.find((entry) => entry.id === source.owner)
        : null;
    const id = `${route.source}__${route.target}`;
    const base = {
      ...route,
      id,
      sourceHandle: "out",
      targetHandle: "in",
      type: "route",
      selectable: false,
    };

    if (lockedIds.has(route.source) || lockedIds.has(route.target))
      return {
        ...base,
        style: {
          stroke: neutralColor,
          strokeWidth: 4,
          opacity: filterActive ? 0.04 : 0.25,
          strokeDasharray: "4 12",
        },
      };

    // Một đầu chỉ tính bị đe dọa qua route này khi đầu kia do chính phe đe
    // dọa own — route nội phe không vẽ. Một chiều: màu phe đe dọa xen
    // neutral. Hai phe đe dọa lẫn nhau: màu phe đe dọa của mỗi đầu.
    const threatVia = (end: string, other: Island | undefined) => {
      const attacker = attackerByNode.get(end);
      return attacker && attacker === other?.owner
        ? factionColor(attacker)
        : undefined;
    };
    const sourceAttacker = threatVia(route.source, target);
    const targetAttacker = threatVia(route.target, source);
    if (sourceAttacker || targetAttacker) {
      // Mỗi hướng chiếm một ô 48px. Căn giữa chấm và gạch trong cùng
      // khoảng 16px để khoảng cách giữa các dấu luôn đều.
      const step = ROUTE_DASH + ROUTE_GAP;
      const period = sourceAttacker && targetAttacker ? 2 * step : step;
      const mark = (
        end: string,
        stroke: string,
        offset: number
      ): CSSProperties => {
        const dot = defendNodeIds.has(end);
        const length = dot ? 0 : ROUTE_DASH;
        return {
          stroke,
          strokeWidth: 8,
          opacity: filterActive ? 0.1 : 0.8,
          strokeLinecap: dot ? "round" : "butt",
          strokeDasharray: `${length} ${period - length}`,
          strokeDashoffset: -(offset + (dot ? ROUTE_DASH / 2 : 0)),
        };
      };
      return {
        ...base,
        style: sourceAttacker
          ? mark(route.source, sourceAttacker, 0)
          : mark(route.target, targetAttacker!, 0),
        data: {
          secondaryStyle:
            sourceAttacker && targetAttacker
              ? mark(route.target, targetAttacker, step)
              : undefined,
        },
      };
    }

    // Edge không thuộc cùng một phe dùng nét đứt, kể cả nối hai phe khác nhau.
    const neutralLink = faction ? undefined : `${ROUTE_DASH} ${ROUTE_DASH}`;
    return {
      ...base,
      style: {
        stroke: faction?.edgeColor ?? faction?.color ?? neutralColor,
        strokeWidth: faction ? 8 : 6,
        opacity: filterActive
          ? faction
            ? 0.1
            : 0.06
          : faction
            ? 0.7
            : neutralOpacity,
        strokeDasharray: neutralLink,
      },
    };
  });
}
