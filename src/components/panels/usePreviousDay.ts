import { useEffect, useState } from "react";
import { addDays } from "../../data/eventCalendar";
import { buildLiveData } from "../../data/sea-live";
import { hasSnapshot, loadSnapshot } from "../../data/snapshots";
import { useDataset } from "../../stores/dataset";
import type { PlayerBoardBaseline } from "../../domain/selectors/board/playerChanges";
import type { FactionBoardBaseline } from "../../domain/selectors/board/factionChanges";
import type { Island } from "../../types";

type DailyBaseline = PlayerBoardBaseline &
  FactionBoardBaseline & { islands: Island[] };

// Chỉ so với đúng ngày trước trong cùng đợt và cụm đang xem.
export function usePreviousDay(): DailyBaseline | undefined {
  const server = useDataset((state) => state.server);
  const day = useDataset((state) => state.day);
  const round = useDataset((state) => state.round);
  const key = `${server}/${round}/${day}`;
  const [baseline, setBaseline] = useState<{
    key: string;
    data: DailyBaseline;
  } | null>(null);
  useEffect(() => {
    if (!day || day === round) return;
    const previousDay = addDays(day, -1);
    if (!hasSnapshot(previousDay, server)) return;
    let cancelled = false;
    void loadSnapshot(previousDay, server)
      .then((dump) => {
        const data = buildLiveData(dump);
        if (!cancelled) setBaseline({ key, data });
      })
      .catch((error) => console.error(error));
    return () => {
      cancelled = true;
    };
  }, [server, day, round, key]);
  const previous =
    day === round
      ? EMPTY_BASELINE
      : baseline?.key === key
        ? baseline.data
        : undefined;
  return previous;
}

const EMPTY_BASELINE: DailyBaseline = {
  islands: [],
  contributions: [],
  playerBoard: [],
  firstDay: true,
};
