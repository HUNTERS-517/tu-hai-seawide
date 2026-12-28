import { factionIslandStats } from "../../../domain/selectors";
import { useMapData } from "../../../stores/dataset";
import { useFocusIsland } from "../../../hooks/useFocusIsland";
import detail from "../NodeDetails/NodeDetails.module.css";
import { FactionStatsTable } from "./components/FactionStatsTable";
import { NodeFilterChips } from "./components/NodeFilterChips";
import { ScoreDotPlot } from "./components/Plot/ScoreDotPlot";
import { useBaseFilter } from "./useBaseFilter";

export function FactionIslandDetails({
  factionId,
  active,
}: {
  factionId: string;
  active: boolean;
}) {
  const { factionBoard, islandStatsByFaction } = useMapData();
  const entry = factionBoard.find((faction) => faction.id === factionId);
  const stats = islandStatsByFaction.get(factionId) ?? NO_STATS;
  const focusIsland = useFocusIsland();
  const {
    activeFilter,
    setActiveFilter,
    toggleFilter,
    threshold,
    thresholdActive,
    setThreshold,
    highlight,
  } = useBaseFilter(factionId, stats, active);
  return (
    <div>
      <p style={{ fontSize: 10, color: "var(--text-muted)" }}>
        Không tính căn cứ phe.
      </p>
      <NodeFilterChips
        stats={stats}
        activeFilter={activeFilter}
        onToggle={toggleFilter}
      />
      <div className={detail.sectionTitle}>
        Điểm phe trên các đảo<span>tổng / trung bình / trung vị</span>
      </div>
      <FactionStatsTable
        stats={stats}
        color={entry?.color}
        activeFilter={activeFilter}
        onSelect={setActiveFilter}
        onToggle={toggleFilter}
      />
      {stats.enoughIslands.length > 0 && (
        <>
          <div className={detail.sectionTitle}>
            Phân bố điểm đảo đủ điểm<span>mỗi chấm một đảo, trục log</span>
          </div>
          <ScoreDotPlot
            islands={stats.enoughIslands}
            stats={stats.enough}
            color={entry?.color || "#5b7a8c"}
            highlight={highlight}
            threshold={threshold}
            thresholdActive={thresholdActive}
            onThreshold={setThreshold}
            onSelect={focusIsland}
          />
        </>
      )}
    </div>
  );
}

const NO_STATS = factionIslandStats("", [], new Map(), new Map(), new Map());
