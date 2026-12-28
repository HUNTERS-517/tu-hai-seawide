import { useMemo } from "react";
import { usePreviousDay } from "./usePreviousDay";
import { factions } from "../../data/factions";
import { nodeDetails } from "../../domain/selectors";
import { useMapData } from "../../stores/dataset";
import { useSelection } from "../../stores/selection";

export function useNodeDetails() {
  const selected = useSelection((state) => state.selected);
  const { contributions, ownedIslands } = useMapData();
  const previous = usePreviousDay();
  return useMemo(
    () =>
      nodeDetails(selected, ownedIslands, contributions, factions, previous),
    [selected, ownedIslands, contributions, previous]
  );
}
