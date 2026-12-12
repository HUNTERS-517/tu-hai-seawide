import { useState, type CSSProperties } from "react";
import { Pin, X } from "lucide-react";
import { bossImageUrl } from "../../../data/nodeBosses";
import { compact } from "../../../utils/format";
import { FactionScoreBars } from "../../shared/faction/FactionScoreBars";
import { PlayerTable } from "./PlayerTable";
import { isAttackListTruncated } from "./attackSummary";
import styles from "./NodeDetails.module.css";
import type { NodeDetailData } from "../../../domain/selectors/nodeDetails";

export interface NodeDetailsProps {
  details: NodeDetailData;
  pinned: boolean;
  onClose: () => void;
  onTogglePin: (id: string) => void;
}

export function NodeDetails({
  details,
  pinned,
  onClose,
  onTogglePin,
}: NodeDetailsProps) {
  const { island, owner, scores, total, attackers } = details;
  const [selectedFaction, setSelectedFaction] = useState<string | null>(null);
  const byFaction = selectedFaction
    ? scores.find((faction) => faction.id === selectedFaction)
    : undefined;
  const visibleTotal = byFaction?.score ?? total;
  const attackersTruncated = isAttackListTruncated(
    attackers,
    visibleTotal,
    selectedFaction
  );
  // Căn cứ phe render BaseDetails (Sidebar) — ở đây luôn là đảo thường.
  const bossId = island.monsterId;
  const bossImage = bossId ? bossImageUrl(bossId) : undefined;
  return (
    <div
      className={`${styles.detail} ${bossImage ? styles.hasBoss : ""}`}
      style={
        bossImage
          ? ({
              "--boss-bg": `url(${bossImage})`,
            } as CSSProperties)
          : undefined
      }
    >
      <div className={styles.detailTop}>
        <span className={styles.eyebrow}>THÔNG TIN CỨ ĐIỂM</span>
        <button aria-label="Đóng chi tiết" onClick={onClose}>
          <X size={17} />
        </button>
      </div>
      <div className={styles.titleRow}>
        <span
          className={styles.idTag}
          style={
            owner
              ? {
                  background: owner.color,
                  borderColor: owner.color,
                  color: "#1b2329",
                }
              : undefined
          }
        >
          #{island.id}
        </span>
        <h2 className={styles.title}>
          <span>{island.name}</span>
          {"\u00a0"}
          <span className={styles.threshold}>
            ({compact(island.claimThreshold)})
          </span>
        </h2>
      </div>
      <div className={styles.factionScores}>
        <FactionScoreBars
          scores={scores}
          total={total}
          previousScores={details.previousScores}
          selectedFaction={selectedFaction}
          onFactionClick={(id) =>
            setSelectedFaction((current) => (current === id ? null : id))
          }
        />
      </div>
      <PlayerTable
        attackers={attackers}
        faction={selectedFaction}
        total={visibleTotal}
        attackersTruncated={attackersTruncated}
      />
      <button
        className={`${styles.pinDetail} ${pinned ? styles.isPinned : ""}`}
        onClick={() => onTogglePin(island.id)}
      >
        <Pin size={15} />
        {pinned ? "Bỏ ghim điểm trên map" : "Ghim điểm trên map"}
      </button>
    </div>
  );
}
