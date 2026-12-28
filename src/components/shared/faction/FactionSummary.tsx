import { factionTextColor } from "../../../utils/theme";
import { Fuel, HandFist } from "lucide-react";
import { factionFlagUrl } from "../../../data/factionFlags";
import { compact, formatDelta } from "../../../utils/format";
import { getFactionIcon } from "./factionIcons";
import styles from "./FactionSummary.module.css";
import type { FactionBoardEntry } from "../../../domain/selectors/board/types";

// Khối tóm tắt phe của BXH Phe (cờ / tên + ba tập đảo / cột điểm) — dùng lại
// ở popover căn cứ trên canvas và header chi tiết căn cứ.

// `image`: dùng ảnh cờ phe thay icon cung hoàng đạo (popover căn cứ), cỡ ô
// do `imageClassName` quyết định; phe không có ảnh cờ vẫn rơi về icon.
export function FactionFlag({
  entry,
  image,
  imageClassName,
}: {
  entry: FactionBoardEntry;
  image?: boolean;
  imageClassName?: string;
}) {
  const flagUrl = image ? factionFlagUrl(entry.id) : undefined;
  if (flagUrl) {
    return (
      <span className={`${styles.flag} ${imageClassName ?? ""}`}>
        <img className={styles.flagImage} src={flagUrl} alt={entry.name} />
      </span>
    );
  }
  const Icon = getFactionIcon(entry.id);
  return (
    <span
      className={styles.flag}
      style={{
        color: factionTextColor(entry.labelColor),
        background: `${entry.labelColor}18`,
      }}
    >
      {Icon ? <Icon size={16} /> : entry.name[0]}
    </span>
  );
}

// Tên phe, guild/LC và ba tập đảo: owned / claimable / touched.
export function FactionLines({
  entry,
  showIslandStats = true,
}: {
  entry: FactionBoardEntry;
  showIslandStats?: boolean;
}) {
  return (
    <div
      className={styles.name}
      style={{ color: factionTextColor(entry.labelColor) }}
    >
      {entry.name}
      <small>
        {entry.guilds.length} guild |{" "}
        <span className={styles.power}>
          <HandFist size={9} />
          {entry.power ? compact(entry.power) : "—"}
        </span>
      </small>
      {showIslandStats && <FactionIslandStats entry={entry} />}
    </div>
  );
}

function FactionIslandStats({ entry }: { entry: FactionBoardEntry }) {
  return (
    <span
      className={styles.islandStats}
      style={{ color: factionTextColor(entry.labelColor) }}
    >
      <span title="Số đảo phe đang sở hữu">
        <span className={styles.statLabel}>Đảo chiếm</span>
        <span className={styles.statValue}>{entry.islands}</span>
      </span>
      <span title="Có điểm và đủ ngưỡng claim, không xét đường nối">
        <span className={styles.statLabel}>Đủ điểm</span>
        <span className={styles.statValue}>{entry.claimable}</span>
      </span>
      <span title="Mọi đảo phe có điểm, gồm cả đảo đang chiếm có điểm">
        <span className={styles.statLabel}>Đánh</span>
        <span className={styles.statValue}>{entry.touched}</span>
      </span>
    </span>
  );
}

// Card hẹp đưa ba thống kê xuống hàng riêng để chừa chỗ cho tên và điểm.
export function ResponsiveFactionSummary({
  entry,
  rank,
}: {
  entry: FactionBoardEntry;
  rank: number;
}) {
  return (
    <div className={styles.responsive}>
      <div className={styles.cardSummary}>
        <span className={styles.rank} title="Hạng theo điểm phe">
          {rank}
        </span>
        <FactionFlag entry={entry} />
        <FactionLines entry={entry} showIslandStats={false} />
        <BoardScoreCol entry={entry} />
        <FactionIslandStats entry={entry} />
        {entry.fuel != null && (
          <span className={styles.fuel}>
            <small title="Tổng Nhiên Liệu">
              <Fuel size={9} />
              {compact(entry.fuel)}
            </small>
            <small
              className={styles.delta}
              title="Nhiên liệu tăng so với ngày trước"
            >
              {formatDelta(entry.fuelDelta)}
            </small>
          </span>
        )}
      </div>
    </div>
  );
}

// Cột phải card BXH Phe: tổng điểm, dưới là điểm tăng so với ngày trước.
// Tổng Nhiên Liệu + nhiên liệu tăng nằm riêng, ngang hàng ba thống kê đảo.
function BoardScoreCol({ entry }: { entry: FactionBoardEntry }) {
  return (
    <span className={`${styles.scoreCol} ${styles.boardScore}`}>
      <b>{compact(entry.score)}</b>
      <small className={styles.delta} title="Điểm tăng so với ngày trước">
        {formatDelta(entry.scoreDelta)}
      </small>
    </span>
  );
}

// Cột phải: tổng điểm phe, Tổng Nhiên Liệu xếp ngay dưới (ẩn khi dump thiếu
// fuel — data cũ).
export function ScoreCol({ entry }: { entry: FactionBoardEntry }) {
  return (
    <span className={styles.scoreCol}>
      <b>{compact(entry.score)}</b>
      {entry.fuel != null && (
        <small title="Tổng Nhiên Liệu">
          <Fuel size={9} />
          {compact(entry.fuel)}
        </small>
      )}
    </span>
  );
}
