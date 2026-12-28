import { factionTextColor } from "../../../../utils/theme";
import { useEffect } from "react";
import { compact } from "../../../../utils/format";
import { bossImageUrl } from "../../../../data/nodeBosses";
import { isNodeStatus, NODE_STATUS } from "../../../shared/nodeStatus";
import { useSelection } from "../../../../stores/selection";
import { tintStyle } from "../tint";
import shared from "../shared.module.css";
import styles from "./NodeBoard.module.css";
import type { CanvasIcon } from "../../../../domain/selectors/canvasIcons";
import type { NodeBoardEntry } from "../../../../domain/selectors/board/types";

// Bấm dòng để focus đảo và mở panel chi tiết.
// Row có trạng thái icon canvas hiện icon đó trước tổng điểm.
export function NodeBoardRow({
  entry,
  rank,
  canvasIcon,
  onOpen,
}: {
  entry: NodeBoardEntry;
  rank: number;
  canvasIcon: CanvasIcon | undefined;
  onOpen: (id: string) => void;
}) {
  const { island, owner } = entry;
  const selected = useSelection((state) => state.selected === island.id);
  const hover = useSelection((state) => state.hover);
  // Lọc danh sách hoặc đổi tab có thể gỡ row trước khi mouseleave chạy.
  useEffect(
    () => () => {
      if (useSelection.getState().hovered === island.id) hover(null);
    },
    [hover, island.id]
  );
  const status = isNodeStatus(canvasIcon) ? canvasIcon : undefined;
  const StatusIcon = status && NODE_STATUS[status].Icon;
  // Base không bị đánh nên không có nền boss (giống chi tiết cứ điểm).
  const bossHalf =
    !island.base && island.monsterId
      ? bossImageUrl(island.monsterId, "half")
      : undefined;
  const summaryClass = [
    shared.summary,
    shared.tintedSummary,
    styles.row,
    bossHalf && styles.bossSummary,
    island.tier === 4 && styles.centerSummary,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={summaryClass}
      aria-current={selected ? "true" : undefined}
      onMouseEnter={() => hover(island.id)}
      onMouseLeave={() => hover(null)}
      onClick={() => onOpen(island.id)}
      style={
        {
          ...tintStyle(owner?.color),
          ...(bossHalf && { "--boss-bg": `url(${bossHalf})` }),
        } as React.CSSProperties
      }
    >
      <span className={`${shared.rank} ${styles.rankCell}`}>{rank}</span>
      <span className={styles.factionName}>
        <span className={styles.nodeTitle}>
          {island.id} {island.name}
        </span>
        <small>
          {entry.scores.filter((s) => s.score > 0).length} phe
          {entry.total > 0 && <TopShare entry={entry} />}
          {(!owner || entry.total === 0) && <ClaimNeed entry={entry} />}
        </small>
      </span>
      {StatusIcon && (
        <StatusIcon
          size={16}
          className={`${styles.nodeStatusIcon} ${status === "frontline" ? styles.frontlineIcon : ""}`}
          style={status === "frontline" ? undefined : { color: owner?.color }}
          role="img"
          aria-label={NODE_STATUS[status].label}
        />
      )}
      <span className={styles.score}>
        <b>{compact(entry.total)}</b>
        <span className={styles.scoreDelta} title="Điểm tăng so với ngày trước">
          {entry.scoreDelta === undefined
            ? "—"
            : `${entry.scoreDelta >= 0 ? "+" : ""}${compact(entry.scoreDelta)}`}
        </span>
      </span>
    </button>
  );
}

// Điểm phe góp cao nhất (màu label phe đó) + % so với tổng điểm đảo, làm
// tròn xuống số nguyên.
function TopShare({ entry }: { entry: NodeBoardEntry }) {
  const top = entry.scores.reduce((best, score) =>
    score.score > best.score ? score : best
  );
  return (
    <>
      {" · "}
      <span
        className={styles.topShare}
        style={{ color: factionTextColor(top.labelColor) }}
      >
        {compact(top.score)} ({Math.floor((top.score / entry.total) * 100)}%)
      </span>
    </>
  );
}

// "/ điểm cần claim" (đảo trung lập, hoặc đảo chưa ai góp điểm) — chữ đen,
// không theo màu phe.
function ClaimNeed({ entry }: { entry: NodeBoardEntry }) {
  return (
    <span className={`${styles.topShare} ${styles.claimNeed}`}>
      {" / "}
      {compact(entry.island.claimThreshold)}
    </span>
  );
}
