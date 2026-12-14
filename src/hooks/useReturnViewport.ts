import { useLayoutEffect, useRef, type RefObject } from "react";
import { useReactFlow, useStoreApi, type Edge } from "@xyflow/react";
import { useSelection } from "../stores/selection";
import { usePanel } from "../stores/panel";
import type { AppNode } from "../types";
import { cameraDuration } from "./inspectorViewport";
import { createViewportReturn, restoredViewport } from "./viewportReturn";

export function useReturnViewport(canvas: RefObject<HTMLDivElement | null>) {
  const selected = useSelection((state) => state.selected);
  const factionFocus = usePanel((state) => state.factionFocus);
  const { getViewport, setViewport } = useReactFlow<AppNode, Edge>();
  const store = useStoreApi<AppNode, Edge>();
  const session = useRef(createViewportReturn()).current;

  // Chụp trước khi inspector làm canvas co lại; đổi đảo không ghi đè góc gốc.
  useLayoutEffect(
    () =>
      useSelection.subscribe((state, previous) => {
        if (!state.selected || previous.selected) return;
        const { width, height } = store.getState();
        session.capture({
          viewport: getViewport(),
          width,
          height,
          factionFocus: usePanel.getState().factionFocus,
        });
      }),
    [getViewport, store, session]
  );

  useLayoutEffect(() => {
    if (selected || !session.snapshot) return;
    const frame = requestAnimationFrame(() => {
      if (useSelection.getState().selected) return;
      // Lệnh xem phe có camera riêng, ưu tiên hơn việc quay lại chi tiết đảo.
      if (session.snapshot?.factionFocus !== usePanel.getState().factionFocus) {
        session.clear();
        return;
      }
      // DOM đã nở lại nhưng ResizeObserver của React Flow có thể chưa chạy.
      const state = store.getState();
      const size = {
        width: canvas.current?.clientWidth ?? state.width,
        height: canvas.current?.clientHeight ?? state.height,
      };
      void session.restore((snapshot) =>
        setViewport(restoredViewport(snapshot, size, state), {
          duration: cameraDuration(),
        })
      );
    });
    return () => {
      cancelAnimationFrame(frame);
      session.cancel();
    };
  }, [canvas, selected, factionFocus, setViewport, store, session]);
}
