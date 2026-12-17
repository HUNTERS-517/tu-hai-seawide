import {
  useEffect,
  useRef,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { ChevronRight } from "lucide-react";
import { factionFlagUrl } from "../../../../data/factionFlags";
import { compact, formatDelta } from "../../../../utils/format";
import {
  factionChanges,
  rankFactions,
  rankFactionsForHighlight,
  sortGuilds,
} from "../../../../domain/selectors";
import { toggleFactionView } from "../../../../stores/commands";
import { usePanel } from "../../../../stores/panel";
import { ResponsiveFactionSummary } from "../../../shared/faction/FactionSummary";
import { InfoHint } from "../../../shared/InfoHint";
import { FactionIslandDetails } from "../../BaseDetails/FactionIslandDetails";
import { usePreviousDay } from "../../usePreviousDay";
import { GuildList } from "./GuildAccordion";
import styles from "./FactionBoard.module.css";
import background from "../../../shared/faction/FactionBackground.module.css";
import shared from "../shared.module.css";
import type { FactionBoardEntry } from "../../../../domain/selectors/board/types";

export function FactionBoard({ factions }: { factions: FactionBoardEntry[] }) {
  const openFaction = usePanel((state) => state.openFaction);
  const [sortByScore, setSortByScore] = useState(false);
  const previous = usePreviousDay();

  const displayFactions = useMemo(() => {
    const sortBy = sortByScore ? "score" : "power";
    return factionChanges(factions, previous).map((entry) => ({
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
  }, [factions, previous, sortByScore]);

  // List giữ thứ tự cố định; số hạng vẫn là thứ hạng theo điểm phe.
  const rankById = useMemo(() => rankFactions(factions), [factions]);
  // Tổng điểm ST của 4 phe — hiển thị cạnh phải tiêu đề board.
  const totalScore = useMemo(
    () => factions.reduce((total, entry) => total + entry.score, 0),
    [factions]
  );
  // Điểm 4 phe tăng so với ngày trước; thiếu baseline phe nào → "—".
  const totalDelta = useMemo(
    () =>
      displayFactions.every((entry) => entry.scoreDelta !== undefined)
        ? displayFactions.reduce(
            (total, entry) => total + (entry.scoreDelta ?? 0),
            0
          )
        : undefined,
    [displayFactions]
  );
  // Highlight riêng theo nhiên liệu (fallback Điểm phe khi dump thiếu fuel).
  const highlightById = useMemo(
    () => rankFactionsForHighlight(factions),
    [factions]
  );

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
        <span className={styles.headTotal}>
          <b title="Tổng điểm ST của 4 phe">{compact(totalScore)}</b>
          <small title="Tổng điểm 4 phe tăng so với ngày trước">
            {formatDelta(totalDelta)}
          </small>
        </span>
      </div>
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
      {displayFactions.map((entry) => (
        <FactionItem
          key={entry.id}
          entry={entry}
          rank={rankById.get(entry.id) ?? 0}
          leading={highlightById.get(entry.id) === 1}
          open={openFaction === entry.id}
        />
      ))}
    </>
  );
}

// Open do store điều khiển: chỉ mở một phe tại một thời điểm.
// Mở phe căn camera về base; đóng phe trả canvas về toàn cảnh.
function FactionItem({
  entry,
  rank,
  leading,
  open,
}: {
  entry: FactionBoardEntry;
  rank: number;
  leading: boolean;
  open: boolean;
}) {
  const row = useRef<HTMLDetailsElement>(null);
  const focus = usePanel((state) => state.factionFocus);
  const tab = usePanel((state) => state.factionTabs[entry.id] ?? "guild");
  const setTab = usePanel((state) => state.setFactionTab);
  useEffect(() => {
    if (!open || focus?.factionId !== entry.id) return;
    const element = row.current;
    if (!element) return;
    // Desktop cuộn trong BXH; mobile đưa dòng phe vừa chọn vào vùng nhìn thấy.
    const rect = element.getBoundingClientRect();
    if (rect.top < 0 || rect.top > window.innerHeight - 120) {
      element.scrollIntoView({ block: "start", behavior: "smooth" });
    } else {
      const scroller = element.closest("aside")?.firstElementChild;
      if (scroller && rect.top < scroller.getBoundingClientRect().top)
        scroller.scrollTop += rect.top - scroller.getBoundingClientRect().top;
    }
  }, [open, focus, entry.id]);
  return (
    <details ref={row} className={shared.item} open={open}>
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
        onClick={(event) => {
          event.preventDefault();
          toggleFactionView(entry.id);
        }}
      >
        <ResponsiveFactionSummary entry={entry} rank={rank} />
        <ChevronRight size={13} />
      </summary>
      {open && (
        <div className={styles.factionDetail}>
          <div className={styles.tabs} aria-label="Nội dung phe">
            <button
              type="button"
              aria-pressed={tab === "guild"}
              onClick={() => setTab(entry.id, "guild")}
            >
              Guild ({entry.guilds.length})
            </button>
            <button
              type="button"
              aria-pressed={tab === "stats"}
              onClick={() => setTab(entry.id, "stats")}
            >
              Thống kê đảo
            </button>
          </div>
          <div hidden={tab !== "guild"}>
            <GuildList faction={entry} />
          </div>
          <div hidden={tab !== "stats"}>
            <FactionIslandDetails
              factionId={entry.id}
              active={tab === "stats"}
            />
          </div>
        </div>
      )}
    </details>
  );
}
