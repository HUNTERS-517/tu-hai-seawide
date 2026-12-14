import { useLayoutEffect, type RefObject } from "react";
import { useReactFlow, useStore, useStoreApi, type Edge } from "@xyflow/react";
import { iconBoxSize } from "../domain/buildMapNodes";
import { currentMapData } from "../stores/dataset";
import { useSelection } from "../stores/selection";
import type { AppNode } from "../types";
import {
  cameraDuration,
  inspectorViewport,
  prepareVisibleMap,
  sameViewport,
} from "./inspectorViewport";
import { useReturnViewport } from "./useReturnViewport";

export function useInspectorFraming(
  canvas: RefObject<HTMLDivElement | null>,
  panel: RefObject<HTMLElement | null>
) {
  useReturnViewport(canvas);
  const selected = useSelection((state) => state.selected);
  const openRequest = useSelection((state) => state.openRequest);
  const width = useStore((state) => state.width);
  const height = useStore((state) => state.height);
  const store = useStoreApi<AppNode, Edge>();
  const { getViewport, setViewport } = useReactFlow<AppNode, Edge>();

  useLayoutEffect(() => {
    if (!selected || !width || !height) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const island = currentMapData().ownedIslands.find(
          ({ id }) => id === selected
        );
        const map = canvas.current;
        const inspector = panel.current;
        if (!island || !map || !inspector) return;
        const current = getViewport();
        const target = inspectorViewport(
          current,
          { width, height },
          prepareVisibleMap(map, inspector),
          {
            position: island.position,
            iconSize: iconBoxSize(island),
          },
          store.getState()
        );
        if (!sameViewport(current, target)) {
          void setViewport(target, { duration: cameraDuration() });
        }
      });
    };
    // Gộp yêu cầu mở/resize trong frame và đợi layout của inspector cập nhật.
    schedule();
    // Orientation có thể đổi sheet thành drawer dù canvas không đổi kích thước.
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
    };
  }, [
    canvas,
    panel,
    selected,
    openRequest,
    width,
    height,
    getViewport,
    setViewport,
    store,
  ]);
}
