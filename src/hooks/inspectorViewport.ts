import type { Viewport, XYPosition } from "@xyflow/react";

export interface VisibleMapArea {
  left: number;
  right: number;
  top: number;
  bottom: number;
  overlay: boolean;
}

export function cameraDuration() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : 300;
}

// Đưa drawer/map vào màn nếu cần, rồi đọc vùng nhìn thấy theo vị trí layout.
export function prepareVisibleMap(
  canvas: HTMLDivElement,
  panel: HTMLElement
): VisibleMapArea {
  let map = canvas.getBoundingClientRect();
  const full = {
    left: 0,
    right: canvas.clientWidth,
    top: 0,
    bottom: canvas.clientHeight,
    overlay: false,
  };
  const style = getComputedStyle(panel);
  if (style.position !== "fixed") return full;
  const drawer = style.getPropertyValue("--inspector-edge").trim() === "right";
  if (drawer) {
    const visibleHeight = Math.max(
      0,
      Math.min(map.bottom, window.innerHeight) - Math.max(map.top, 0)
    );
    if (visibleHeight < Math.min(240, map.height)) {
      window.scrollBy({ top: map.top - 12, behavior: "instant" });
      map = canvas.getBoundingClientRect();
    }
  }
  const area = {
    left: Math.max(map.left, 0) - map.left,
    right:
      Math.min(map.right, drawer ? panel.offsetLeft : map.right) - map.left,
    top: Math.max(map.top, 0) - map.top,
    bottom:
      Math.min(map.bottom, drawer ? window.innerHeight : panel.offsetTop) -
      map.top,
    overlay: true,
  };
  // Mở sheet từ BXH dưới map: giữ cuộn trang, vẫn đưa camera tới đảo.
  return area.right > area.left && area.bottom > area.top ? area : full;
}

export interface ZoomLimits {
  minZoom: number;
  maxZoom: number;
}

export function clampZoom(zoom: number, limits: ZoomLimits) {
  return Math.max(limits.minZoom, Math.min(limits.maxZoom, zoom));
}

export function inspectorViewport(
  current: Viewport,
  size: { width: number; height: number },
  area: VisibleMapArea,
  island: { position: XYPosition; iconSize: number },
  limits: ZoomLimits
): Viewport {
  const { width, height } = size;
  const { left, right, top, bottom } = area;
  // Mức thử chi tiết đảo; giữ mức zoom gần hơn do người dùng chọn.
  let zoom = Math.max(0.38, current.zoom);
  if (area.overlay) {
    const size = island.iconSize + 48;
    zoom = Math.min(zoom, (right - left) / size, (bottom - top) / size);
  }
  zoom = clampZoom(zoom, limits);
  // Zoom quanh tâm map, rồi chỉ pan đủ để đảo và nhãn không bị che.
  const x = width / 2 - ((width / 2 - current.x) / current.zoom) * zoom;
  const y = height / 2 - ((height / 2 - current.y) / current.zoom) * zoom;
  const margin = (island.iconSize * zoom) / 2 + 48;
  const insetX = Math.min(margin, (right - left) / 2);
  const insetY = Math.min(margin, (bottom - top) / 2);
  const nodeX = x + island.position.x * zoom;
  const nodeY = y + island.position.y * zoom;
  return {
    x: x + Math.max(left + insetX, Math.min(right - insetX, nodeX)) - nodeX,
    y: y + Math.max(top + insetY, Math.min(bottom - insetY, nodeY)) - nodeY,
    zoom,
  };
}

export function sameViewport(a: Viewport, b: Viewport) {
  return (
    Math.abs(a.x - b.x) < 0.01 &&
    Math.abs(a.y - b.y) < 0.01 &&
    Math.abs(a.zoom - b.zoom) < 0.0001
  );
}
