import { useLayoutEffect, useRef } from "react";
import { Leaderboard } from "./leaderboard/Leaderboard";
import { usePanel } from "../../stores/panel";
import styles from "./Sidebar.module.css";

export function Sidebar() {
  const board = usePanel((state) => state.board);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollPositions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    bodyRef.current?.scrollTo({
      top: scrollPositions.current.get(board) ?? 0,
      behavior: "instant",
    });
  }, [board]);
  return (
    <aside className={styles.sidebar} aria-label="Bảng xếp hạng">
      <div
        key={board}
        ref={bodyRef}
        className={styles.body}
        onScroll={(event) => {
          scrollPositions.current.set(board, event.currentTarget.scrollTop);
        }}
      >
        <Leaderboard />
      </div>
    </aside>
  );
}
