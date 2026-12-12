import type { Contribution } from "../../../types";

// Số người hiển thị là cận dưới nếu bảng đủ 20 row nhưng điểm các row
// đang xem còn thấp hơn tổng điểm tương ứng trên đảo hơn 1%.
export function isAttackListTruncated(
  attackers: readonly Pick<Contribution, "faction" | "score">[],
  total: number,
  faction?: string | null
): boolean {
  if (attackers.length !== 20 || total <= 0) return false;
  const visibleSum = attackers.reduce(
    (sum, entry) =>
      !faction || entry.faction === faction ? sum + entry.score : sum,
    0
  );
  return (total - visibleSum) / total > 0.01;
}
