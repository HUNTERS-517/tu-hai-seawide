import { useCallback, useEffect, useRef } from "react";
import { currentMapData, useMapData } from "../stores/dataset";
import { openIsland } from "../stores/commands";
import { usePanel } from "../stores/panel";
import { useSelection } from "../stores/selection";

// Mở chi tiết và dọn ô tìm kiếm. Canvas tự căn đảo theo vùng còn nhìn thấy.
export function useFocusIsland() {
  return useCallback((id: string) => {
    if (!currentMapData().ownedIslands.some((island) => island.id === id))
      return;
    openIsland(id);
    usePanel.getState().setQuery("");
  }, []);
}

// Preview từ panel: highlight + hiện popup, giữ nguyên camera và đảo đang chọn.
export function usePreviewIsland() {
  const data = useMapData();
  const previewed = useRef<string | null>(null);
  const clear = useCallback(() => {
    const selection = useSelection.getState();
    if (previewed.current !== null && selection.hovered === previewed.current)
      selection.hover(null);
    previewed.current = null;
  }, []);
  useEffect(() => clear, [data, clear]);
  const preview = useCallback((id: string) => {
    const island = currentMapData().ownedIslands.find((node) => node.id === id);
    if (!island) return;
    if (previewed.current === id) return;
    previewed.current = id;
    useSelection.getState().hover(id, true);
  }, []);
  return { preview, clear };
}
