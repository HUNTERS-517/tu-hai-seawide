// Điểm, lực chiến và nhiên liệu: k / M, cắt phần lẻ theo độ lớn,
// tối đa 2 chữ số thập phân và bỏ số 0 thừa. Số âm giữ dấu cho chênh lệch điểm.
export const compact = (value: number): string => {
  const magnitude = Math.abs(value);
  const unit =
    magnitude >= 1_000_000 ? 1_000_000 : magnitude >= 1_000 ? 1_000 : 1;
  const suffix = unit === 1_000_000 ? "M" : unit === 1_000 ? "k" : "";
  const scaled = value / unit;
  // Cắt trên chuỗi để không làm mất 1 chữ số do sai số phép nhân (1.13 * 100).
  const [whole, fraction = ""] = String(scaled).split(".");
  const truncated =
    Math.abs(scaled) < 0.01 ? 0 : Number(`${whole}.${fraction.slice(0, 2)}`);
  return `${truncated}${suffix}`;
};

// Chênh lệch so với ngày trước: "+1.2M" / "-300k"; chưa có baseline → "—".
export const formatDelta = (value: number | undefined): string =>
  value === undefined ? "—" : `${value >= 0 ? "+" : ""}${compact(value)}`;

const ROMAN: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

// Số la mã cho hạng (1 → I, 4 → IV); số nguyên dương.
export const roman = (value: number): string =>
  ROMAN.reduce((out, [unit, symbol]) => {
    while (value >= unit) {
      out += symbol;
      value -= unit;
    }
    return out;
  }, "");
