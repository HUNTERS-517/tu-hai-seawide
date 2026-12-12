import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import { compact } from "../../../../utils/format";
import { PlayerIdentity } from "../../../shared/PlayerIdentity";
import { togglePlayerFilter } from "../../../../stores/commands";
import { usePanel } from "../../../../stores/panel";
import { EASTER_EGG_PLAYER_ID, tapEasterEgg } from "../../../../stores/debug";
import {
  useFocusIsland,
  usePreviewIsland,
} from "../../../../hooks/useFocusIsland";
import { usePreviousDay } from "../../usePreviousDay";
import { playerChanges } from "../../../../domain/selectors/board/playerChanges";
import shared from "../shared.module.css";
import styles from "./PlayerBoard.module.css";
import type { LeaderboardPlayer } from "../../../../domain/selectors/board/types";

// Tab Cá nhân: filter mode — accordion một player mở tại một thời điểm,
// player mở chính là filter canvas (cùng logic với member-click tab Phe).
// Dòng đảo trong expand: hover preview trên map, click mở chi tiết đảo.
export function PlayerBoard({ players }: { players: LeaderboardPlayer[] }) {
  const focusIsland = useFocusIsland();
  const { preview, clear } = usePreviewIsland();
  const previous = usePreviousDay();
  const comparedPlayers = useMemo(
    () => playerChanges(players, previous),
    [players, previous]
  );
  const filterMode = usePanel((state) => state.filterMode);
  const openPlayer = usePanel((state) => state.openPlayer);
  const [expandedPlayers, setExpandedPlayers] = useState(
    () => new Set(openPlayer ? [openPlayer] : [])
  );
  // Sort là state local — tự reset khi rời board (như sort guild Tab Phe).
  const [sortByPower, setSortByPower] = useState(false);

  // Bật: LC giảm dần (player không brief không LC → chạm đáy, giữ thứ tự
  // server). Tắt: thứ tự board server — số hạng đầu row vẫn là hạng server.
  const displayPlayers = useMemo(
    () =>
      sortByPower
        ? [...comparedPlayers].sort((a, b) => (b.power ?? 0) - (a.power ?? 0))
        : comparedPlayers,
    [comparedPlayers, sortByPower]
  );

  return (
    <>
      <h2>Xếp hạng cá nhân</h2>
      <div className={shared.sortBar}>
        <label
          className={shared.sortOption}
          title="Bật: sắp xếp theo Lực chiến (LC) giảm dần. Tắt: thứ tự BXH điểm server (mặc định). Số hạng đầu row luôn là hạng server."
        >
          <input
            type="checkbox"
            checked={sortByPower}
            onChange={(event) => setSortByPower(event.target.checked)}
          />
          Sắp xếp theo lực chiến
        </label>
      </div>
      {displayPlayers.map((player) => {
        // Easter egg: click liên tiếp dòng của dev mở picker màu (xem debug store).
        const onEasterEgg =
          player.id === EASTER_EGG_PLAYER_ID ? tapEasterEgg : undefined;
        const summary = (
          <>
            <span className={shared.rank}>{player.rank}</span>
            <PlayerIdentity
              player={player}
              faction={player.factionInfo}
              nodeCount={player.nodes}
              power={player.power}
              inline
            />
            <div className={styles.score}>
              <b>{compact(player.score)}</b>
              <span className={styles.changes}>
                {player.rankDelta !== undefined && player.rankDelta !== 0 && (
                  <span
                    className={
                      player.rankDelta > 0 ? styles.rankUp : styles.rankDown
                    }
                    title={`${player.rankDelta > 0 ? "Tăng" : "Giảm"} ${Math.abs(player.rankDelta)} hạng so với ngày trước`}
                  >
                    {player.rankDelta > 0 ? (
                      <ArrowUp size={10} />
                    ) : (
                      <ArrowDown size={10} />
                    )}
                    {Math.abs(player.rankDelta)}
                  </span>
                )}
                <span title="Điểm tăng so với ngày trước">
                  {formatDelta(player.scoreDelta)}
                </span>
              </span>
            </div>
            <ChevronRight size={13} />
          </>
        );
        const allocations = (
          <div className={`${shared.allocation} ${styles.allocations}`}>
            {player.allocations.map((entry) => (
              <button
                type="button"
                key={entry.nodeId}
                className={styles.allocRow}
                onMouseEnter={() => preview(entry.nodeId)}
                onMouseLeave={clear}
                onFocus={() => preview(entry.nodeId)}
                onBlur={clear}
                onClick={() => {
                  clear();
                  focusIsland(entry.nodeId, player.id);
                }}
              >
                <span>Đảo {entry.nodeId}</span>
                <b>
                  <span
                    className={styles.allocationDelta}
                    title="Điểm tăng tại đảo so với ngày trước"
                  >
                    {formatDelta(entry.scoreDelta)}
                  </span>
                  {" / "}
                  {compact(entry.score)}
                </b>
              </button>
            ))}
          </div>
        );
        return filterMode ? (
          <details
            key={player.id}
            className={`${shared.item} ${styles.item}`}
            onToggle={(event) => {
              if (!event.currentTarget.open) clear();
            }}
            open={openPlayer === player.id}
          >
            <summary
              className={shared.summary}
              onClick={(event) => {
                event.preventDefault();
                togglePlayerFilter(player.id);
                onEasterEgg?.();
              }}
            >
              {summary}
            </summary>
            {allocations}
          </details>
        ) : (
          <details
            key={player.id}
            open={expandedPlayers.has(player.id)}
            className={`${shared.item} ${styles.item}`}
            onToggle={(event) => {
              if (!event.currentTarget.open) clear();
            }}
          >
            <summary
              className={shared.summary}
              onClick={(event) => {
                event.preventDefault();
                setExpandedPlayers((expanded) => {
                  const next = new Set(expanded);
                  if (next.has(player.id)) next.delete(player.id);
                  else next.add(player.id);
                  return next;
                });
                onEasterEgg?.();
              }}
            >
              {summary}
            </summary>
            {allocations}
          </details>
        );
      })}
    </>
  );
}

function formatDelta(value: number | undefined) {
  return value === undefined
    ? "—"
    : `${value >= 0 ? "+" : ""}${compact(value)}`;
}
