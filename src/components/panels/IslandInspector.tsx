import { useLayoutEffect, useRef, useState, type Ref } from "react";
import { X } from "lucide-react";
import { closeIsland } from "../../stores/commands";
import { useSelection } from "../../stores/selection";
import { NodeDetails } from "./NodeDetails";
import { useNodeDetails } from "./useNodeDetails";
import styles from "./IslandInspector.module.css";

export function IslandInspector({ panelRef }: { panelRef: Ref<HTMLElement> }) {
  const details = useNodeDetails();
  const [retained, setRetained] = useState(details);

  useLayoutEffect(() => {
    if (details) {
      setRetained(details);
      return;
    }
    if (
      !window.matchMedia("(max-width: 1000px)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setRetained(null);
      return;
    }
    // Dự phòng khi animation bị ngắt hoặc không phát animationend.
    const timeout = window.setTimeout(() => setRetained(null), 250);
    return () => window.clearTimeout(timeout);
  }, [details]);

  const visibleDetails = details ?? retained;
  return (
    visibleDetails && (
      <Inspector
        details={visibleDetails}
        panelRef={panelRef}
        closing={!details}
        onExited={() => setRetained(null)}
      />
    )
  );
}

function Inspector({
  details,
  panelRef,
  closing,
  onExited,
}: {
  closing: boolean;
  onExited: () => void;
  details: NonNullable<ReturnType<typeof useNodeDetails>>;
  panelRef: Ref<HTMLElement>;
}) {
  const { island } = details;
  const pinned = useSelection((state) => state.pinned.has(island.id));
  const togglePin = useSelection((state) => state.togglePin);
  const [expanded, setExpanded] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const dragStart = useRef<number | null>(null);
  const dragged = useRef(false);

  useLayoutEffect(() => {
    const previous = document.activeElement;
    const closeButton = close.current;
    const panel = closeButton?.closest("aside");
    closeButton?.focus({ preventScroll: true });
    return () => {
      const active = document.activeElement;
      if (
        previous instanceof HTMLElement &&
        previous.isConnected &&
        (active === document.body || panel?.contains(active))
      ) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  useLayoutEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [island.id]);

  const closeButton = (
    <button
      ref={close}
      type="button"
      className={styles.close}
      aria-label="Đóng chi tiết"
      onClick={closeIsland}
    >
      <X size={18} />
    </button>
  );

  return (
    <aside
      ref={panelRef}
      className={styles.inspector}
      data-expanded={expanded}
      data-closing={closing}
      inert={closing}
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget) onExited();
      }}
      aria-label={`Chi tiết ${island.name}`}
    >
      <div
        className={`${styles.controls} ${!island.base ? styles.nodeControls : ""}`}
      >
        <button
          type="button"
          className={styles.handle}
          aria-label={
            expanded ? "Thu gọn bảng chi tiết" : "Mở rộng bảng chi tiết"
          }
          aria-expanded={expanded}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            dragStart.current = event.clientY;
            dragged.current = false;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerCancel={() => {
            dragStart.current = null;
          }}
          onPointerUp={(event) => {
            if (dragStart.current === null) return;
            const distance = event.clientY - dragStart.current;
            dragStart.current = null;
            if (Math.abs(distance) >= 28) {
              dragged.current = true;
              if (distance > 0 && !expanded) closeIsland();
              else setExpanded(distance < 0);
            }
          }}
          onClick={(event) => {
            if (!dragged.current || event.detail === 0)
              setExpanded((value) => !value);
            dragged.current = false;
          }}
        >
          <span />
        </button>
        {island.base && closeButton}
      </div>
      <div className={styles.body} ref={body}>
        <NodeDetails
          key={island.id}
          headerAction={closeButton}
          details={details}
          pinned={pinned}
          onTogglePin={togglePin}
        />
      </div>
    </aside>
  );
}
