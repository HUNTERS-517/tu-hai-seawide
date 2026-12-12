import { useLayoutEffect, useRef } from "react";
import { Flag, Trophy } from "lucide-react";
import { BaseDetails } from "./BaseDetails";
import { NodeDetails } from "./NodeDetails";
import { Leaderboard } from "./leaderboard/Leaderboard";
import { useDefaultBase, useNodeDetails } from "./useNodeDetails";
import { closeIsland, setPanelTab } from "../../stores/commands";
import { useSelection } from "../../stores/selection";
import { usePanel } from "../../stores/panel";
import styles from "./Sidebar.module.css";

// Panel tự đọc stores thay vì nhận props: tab & board (panel), chi tiết đảo
// & ghim (selection), lọc guild/player (mapView — Leaderboard tự subscribe).
export function Sidebar() {
  const tab = usePanel((state) => state.tab);
  const board = usePanel((state) => state.board);
  const details = useNodeDetails();
  // Chưa chọn đảo: tab Cứ điểm mặc định là căn cứ phe top 1; click đảo / chấm
  // dot plot / carousel mới đè lên.
  const defaultBase = useDefaultBase();
  const pinned = useSelection((state) => state.pinned);
  const togglePin = useSelection((state) => state.togglePin);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollPositions = useRef(new Map<string, number>());
  const nodeDetailId =
    tab === "node" && details && !details.island.base
      ? details.island.id
      : null;
  const paneKey =
    tab === "ranking"
      ? `ranking/${board}`
      : `node/${details?.island.id ?? defaultBase.id}`;
  useLayoutEffect(() => {
    bodyRef.current?.scrollTo({
      top:
        nodeDetailId !== null ? 0 : (scrollPositions.current.get(paneKey) ?? 0),
      behavior: "instant",
    });
  }, [paneKey, nodeDetailId]);
  return (
    <aside className={styles.sidebar}>
      <div className={styles.tabs}>
        <button
          className={tab === "ranking" ? styles.selected : ""}
          onClick={() => setPanelTab("ranking")}
        >
          <Trophy size={15} /> Xếp hạng
        </button>
        <button
          className={tab === "node" ? styles.selected : ""}
          onClick={() => setPanelTab("node")}
        >
          <Flag size={15} /> Cứ điểm
        </button>
      </div>
      <div
        key={paneKey}
        ref={bodyRef}
        className={styles.body}
        onScroll={(event) => {
          scrollPositions.current.set(paneKey, event.currentTarget.scrollTop);
        }}
      >
        {tab === "ranking" ? (
          <Leaderboard />
        ) : details?.island.base ? (
          <BaseDetails
            island={details.island}
            pinned={pinned.has(details.island.id)}
            onClose={closeIsland}
            onTogglePin={togglePin}
          />
        ) : details ? (
          <NodeDetails
            key={details.island.id}
            details={details}
            pinned={pinned.has(details.island.id)}
            onClose={closeIsland}
            onTogglePin={togglePin}
          />
        ) : (
          <BaseDetails
            island={defaultBase}
            pinned={pinned.has(defaultBase.id)}
            onTogglePin={togglePin}
          />
        )}
      </div>
    </aside>
  );
}
