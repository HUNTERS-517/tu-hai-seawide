import { useState, type CSSProperties, type ReactNode } from "react";
import { Pin } from "lucide-react";
import { bossImageUrl } from "../../../data/nodeBosses";
import { compact } from "../../../utils/format";
import { FactionScoreBars } from "../../shared/faction/FactionScoreBars";
import { PlayerTable } from "./PlayerTable";
import { isAttackListTruncated } from "./attackSummary";
import styles from "./NodeDetails.module.css";
import type { NodeDetailData } from "../../../domain/selectors/nodeDetails";

export interface NodeDetailsProps {
  details: NodeDetailData;
  headerAction: ReactNode;
  pinned: boolean;
  onTogglePin: (id: string) => void;
}

export function NodeDetails({
  details,
  headerAction,
  pinned,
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
  // Căn cứ phe render BaseDetails — ở đây luôn là đảo thường.
  const bossId = island.monsterId;
  const bossImage = bossId ? bossImageUrl(bossId) : undefined;
  return (
    <div className={`${styles.detail} ${styles.nodeDetail}`}>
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
        <button
          type="button"
          className={styles.titlePin}
          aria-label="Ghim điểm trên map"
          aria-pressed={pinned}
          title={pinned ? "Bỏ ghim điểm trên map" : "Ghim điểm trên map"}
          onClick={() => onTogglePin(island.id)}
        >
          <Pin size={15} aria-hidden="true" />
        </button>
        <h2 className={styles.title}>
          <span>{island.name}</span>
          {"\u00a0"}
          <span className={styles.threshold}>
            ({compact(island.claimThreshold)})
          </span>
        </h2>
        {headerAction}
      </div>
      <div
        className={`${styles.content} ${bossImage ? styles.hasBoss : ""}`}
        style={
          bossImage
            ? ({ "--boss-bg": `url(${bossImage})` } as CSSProperties)
            : undefined
        }
      >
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
      </div>
    </div>
  );
}
