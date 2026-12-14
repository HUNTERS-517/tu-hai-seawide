import { useEffect } from "react";
import { useReactFlow, type Edge } from "@xyflow/react";
import { currentMapData } from "../stores/dataset";
import { usePanel } from "../stores/panel";
import { FIT_VIEW_OPTIONS } from "./useFitMap";
import { cameraDuration } from "./inspectorViewport";
import type { AppNode } from "../types";

export function useFactionFraming() {
  const { setCenter, fitView } = useReactFlow<AppNode, Edge>();
  const factionFocus = usePanel((state) => state.factionFocus);
  useEffect(() => {
    if (!factionFocus) return;
    const frame = requestAnimationFrame(() => {
      const duration = cameraDuration();
      if (factionFocus.factionId === null) {
        void fitView({ ...FIT_VIEW_OPTIONS, duration });
        return;
      }
      const base = currentMapData().ownedIslands.find(
        (node) =>
          node.base && (node.owner ?? node.id) === factionFocus.factionId
      );
      if (base)
        void setCenter(base.position.x, base.position.y, { zoom: 1, duration });
    });
    return () => cancelAnimationFrame(frame);
  }, [factionFocus, fitView, setCenter]);
}
