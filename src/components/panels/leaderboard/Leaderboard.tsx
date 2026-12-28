import { setFilterMode, setRankingBoard } from "../../../stores/commands";
import { useMapData } from "../../../stores/dataset";
import { usePanel } from "../../../stores/panel";
import { FactionBoard } from "./faction/FactionBoard";
import { NodeBoard } from "./node/NodeBoard";
import { PlayerBoard } from "./player/PlayerBoard";
import styles from "./Leaderboard.module.css";

// Ba bảng xếp hạng theo thứ tự UI: Phe → Cá nhân → Cứ điểm.
export function Leaderboard() {
  const board = usePanel((state) => state.board);
  const filterMode = usePanel((state) => state.filterMode);
  const { factionBoard, leaderboard, nodeBoard, canvasIconByNode } =
    useMapData();
  return (
    <div className={`${styles.detail} ${styles.ranking}`}>
      <div className={styles.rankingHead}>
        <span className={styles.eyebrow}>TOÀN CHIẾN TRƯỜNG</span>
        {board === "player" && (
          <label
            className={styles.filterMode}
            title="Bật để mở nhiều dòng cùng lúc. Tắt để mở một dòng và lọc bản đồ theo dòng đó."
          >
            <input
              type="checkbox"
              checked={!filterMode}
              onChange={(event) => setFilterMode(!event.target.checked)}
            />
            Chọn nhiều
          </label>
        )}
      </div>
      <div className={styles.boardTabs}>
        <button
          className={board === "faction" ? styles.selected : ""}
          onClick={() => setRankingBoard("faction")}
        >
          Phe
        </button>
        <button
          className={board === "player" ? styles.selected : ""}
          onClick={() => setRankingBoard("player")}
        >
          Cá nhân
        </button>
        <button
          className={board === "node" ? styles.selected : ""}
          onClick={() => setRankingBoard("node")}
        >
          Cứ điểm
        </button>
      </div>
      {board === "faction" ? (
        <FactionBoard factions={factionBoard} />
      ) : board === "player" ? (
        <PlayerBoard players={leaderboard} />
      ) : (
        <NodeBoard
          nodes={nodeBoard}
          factions={factionBoard}
          canvasIconByNode={canvasIconByNode}
        />
      )}
    </div>
  );
}
