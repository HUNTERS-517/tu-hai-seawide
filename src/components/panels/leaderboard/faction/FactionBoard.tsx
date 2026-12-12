import { useMemo, useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { factionFlagUrl } from "../../../../data/factionFlags";
import { compact } from "../../../../utils/format";
import {
  rankFactions,
  rankFactionsForHighlight,
  sortGuilds,
} from "../../../../domain/selectors";
import { toggleFactionView } from "../../../../stores/commands";
import { usePanel } from "../../../../stores/panel";
import {
  FactionFlag,
  FactionLines,
  ScoreCol,
} from "../../../shared/faction/FactionSummary";
import { InfoHint } from "../../../shared/InfoHint";
import { GuildList } from "./GuildAccordion";
import styles from "./FactionBoard.module.css";
import background from "../../../shared/faction/FactionBackground.module.css";
import pills from "../../../shared/FilterPills.module.css";
import shared from "../shared.module.css";
import type { FactionBoardEntry } from "../../../../domain/selectors/board/types";

export function FactionBoard({ factions }: { factions: FactionBoardEntry[] }) {
  const filterMode = usePanel((state) => state.filterMode);
  const openFaction = usePanel((state) => state.openFaction);
  // Sub-tabs mirror the game's bottom row: "chung" + one tab per faction.
  // Thuần view — không đụng canvas; state local nên tự reset khi rời board.
  const [focus, setFocus] = useState<string | null>(null);
  const [sortByScore, setSortByScore] = useState(false);

  const displayFactions = useMemo(() => {
    const sortBy = sortByScore ? "score" : "power";
    return factions.map((entry) => ({
      ...entry,
      guilds: sortGuilds(entry.guilds, sortBy).map((guild) => ({
        ...guild,
        members: [...guild.members].sort((a, b) =>
          sortByScore
            ? b.score - a.score
            : (b.power ?? 0) - (a.power ?? 0) || b.score - a.score
        ),
      })),
    }));
  }, [factions, sortByScore]);

  // List giữ thứ tự cố định; số hạng vẫn là thứ hạng theo điểm phe.
  const rankById = useMemo(() => rankFactions(factions), [factions]);
  // Tổng điểm ST của 4 phe — hiển thị cạnh phải tiêu đề board.
  const totalScore = useMemo(
    () => factions.reduce((total, entry) => total + entry.score, 0),
    [factions]
  );
  // Highlight riêng theo nhiên liệu (fallback Điểm phe khi dump thiếu fuel).
  const highlightById = useMemo(
    () => rankFactionsForHighlight(factions),
    [factions]
  );

  const faction = displayFactions.find((entry) => entry.id === focus);
  return (
    <>
      <div className={styles.headRow}>
        <h2>
          Xếp hạng phe
          <InfoHint>
            <p>
              Đảo chiếm, Đủ điểm và Đánh không tính căn cứ phe. Trong game Đảo
              chiếm có tính cả căn cứ, nên số trên web thấp hơn 1.
            </p>
          </InfoHint>
        </h2>
        <span className={styles.headTotal} title="Tổng điểm ST của 4 phe">
          {compact(totalScore)}
        </span>
      </div>
      <FactionTabs factions={factions} focus={focus} onFocus={setFocus} />
      <div className={shared.sortBar}>
        <label
          className={shared.sortOption}
          title="Bật: sắp xếp bang và member theo Điểm ST giảm dần. Tắt: mặc định sắp xếp cả bang và member theo Lực chiến (LC) giảm dần."
        >
          <input
            type="checkbox"
            checked={sortByScore}
            onChange={(event) => setSortByScore(event.target.checked)}
          />
          Sắp xếp theo điểm
        </label>
      </div>
      {faction ? (
        <SingleFaction faction={faction} filterMode={filterMode} />
      ) : (
        displayFactions.map((entry) => (
          <FactionItem
            key={entry.id}
            entry={entry}
            rank={rankById.get(entry.id) ?? 0}
            leading={highlightById.get(entry.id) === 1}
            filterMode={filterMode}
            open={openFaction === entry.id}
          />
        ))
      )}
    </>
  );
}

function FactionTabs({
  factions,
  focus,
  onFocus,
}: {
  factions: FactionBoardEntry[];
  focus: string | null;
  onFocus: (id: string | null) => void;
}) {
  return (
    <div className={pills.subTabs}>
      <button
        className={focus ? "" : pills.selected}
        onClick={() => onFocus(null)}
      >
        Chung
      </button>
      {factions.map((entry) => (
        <button
          key={entry.id}
          className={`${pills.factionPill} ${focus === entry.id ? pills.selected : ""}`}
          style={{ "--label": entry.labelColor } as React.CSSProperties}
          onClick={() => onFocus(focus === entry.id ? null : entry.id)}
        >
          {entry.name}
        </button>
      ))}
    </div>
  );
}

// Filter mode: open do store điều khiển, bấm summary = filter canvas theo phe.
// Free mode: <details> uncontrolled, mở/đóng tự do.
function FactionItem({
  entry,
  rank,
  leading,
  filterMode,
  open,
}: {
  entry: FactionBoardEntry;
  rank: number;
  leading: boolean;
  filterMode: boolean;
  open: boolean;
}) {
  return (
    <details className={shared.item} open={filterMode ? open : undefined}>
      <summary
        className={`${shared.summary} ${shared.tintedSummary} ${background.row}`}
        // Highlight phe dẫn đầu nhiên liệu (data cũ thiếu fuel → fallback Điểm
        // phe, xem factionHighlight): chỉ viền trái màu phe, không tô nền.
        style={
          {
            borderLeftColor: leading ? entry.color : undefined,
            "--faction-flag": factionFlagUrl(entry.id)
              ? `url(${factionFlagUrl(entry.id)})`
              : undefined,
          } as CSSProperties
        }
        onClick={
          filterMode
            ? (event) => {
                event.preventDefault();
                toggleFactionView(
                  entry.id,
                  entry.guilds.map((guild) => guild.guild)
                );
              }
            : undefined
        }
      >
        <span className={shared.rank}>{rank}</span>
        <FactionFlag entry={entry} />
        <FactionLines entry={entry} />
        <ScoreCol entry={entry} />
        <ChevronRight size={13} />
      </summary>
      <GuildList faction={entry} filterMode={filterMode} />
    </details>
  );
}

function SingleFaction({
  faction,
  filterMode,
}: {
  faction: FactionBoardEntry;
  filterMode: boolean;
}) {
  return (
    <>
      <div
        className={`${styles.factionCard} ${background.row}`}
        style={
          {
            borderColor: faction.color,
            "--faction-flag": factionFlagUrl(faction.id)
              ? `url(${factionFlagUrl(faction.id)})`
              : undefined,
          } as CSSProperties
        }
      >
        <FactionFlag entry={faction} />
        <FactionLines entry={faction} />
        <ScoreCol entry={faction} />
      </div>
      <GuildList faction={faction} filterMode={filterMode} />
    </>
  );
}
