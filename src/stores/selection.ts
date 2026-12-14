import { create } from "zustand";

// Island selection — đảo nào đang mở chi tiết (selected) và đảo nào được giữ
// hiển thị bất chấp filter (pinned). Command focus (dời camera) không nằm
// store vì cần instance ReactFlow: xem hooks/useFocusIsland.ts.
interface SelectionState {
  selected: string | null;
  // Mỗi lần mở là một yêu cầu căn camera, kể cả khi chọn lại cùng đảo.
  openRequest: number;
  pinned: Set<string>;
  // Đảo đang được trỏ từ panel (BXH cứ điểm / dot plot căn cứ) — node tương
  // ứng trên canvas hiện viền hover như khi rê chuột trực tiếp.
  hovered: string | null;
  // Hover từ dòng đảo trong BXH cá nhân còn mở popover điểm trên map.
  hoverPopover: boolean;
  open: (id: string) => void;
  close: () => void;
  togglePin: (id: string) => void;
  hover: (id: string | null, showPopover?: boolean) => void;
}

export const useSelection = create<SelectionState>()((set) => ({
  // Vào app ở trạng thái trung lập — không mở chi tiết cứ điểm nào.
  selected: null,
  openRequest: 0,
  pinned: new Set<string>(),
  hovered: null,
  hoverPopover: false,
  hover: (id, showPopover = false) =>
    set({ hovered: id, hoverPopover: id !== null && showPopover }),
  open: (id) =>
    set((state) => ({ selected: id, openRequest: state.openRequest + 1 })),
  close: () => set({ selected: null }),
  togglePin: (id) =>
    set((state) => {
      const pinned = new Set(state.pinned);
      if (pinned.has(id)) pinned.delete(id);
      else pinned.add(id);
      return { pinned };
    }),
}));
