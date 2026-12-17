import type { ServerGuildRow } from "../../../data/sea-live/types";
import type { Contribution } from "../../../types";
import { NO_GUILD, scoreByPlayer } from "./guild";
import type { FactionBoardEntry } from "./types";

export interface FactionBoardBaseline {
  contributions: Contribution[];
  factionGuilds?: Record<string, ServerGuildRow[]>;
  fuel?: Record<string, number>;
  firstDay?: boolean;
}

// Chênh lệch so với ngày trước cho BXH Phe: điểm + nhiên liệu phe, điểm guild,
// điểm member. Ngày đầu đợt: chênh lệch = chính giá trị hiện tại. Không có
// baseline (đang tải / thiếu snapshot): để undefined, UI hiện "—".
export function factionChanges(
  factions: FactionBoardEntry[],
  previous?: FactionBoardBaseline
): FactionBoardEntry[] {
  if (!previous) return factions;
  const first = previous.firstDay === true;
  return factions.map((entry) => {
    const rows = previous.factionGuilds?.[entry.id];
    const guildScores = new Map(rows?.map((row) => [row.guildId, row.score]));
    const memberScores = scoreByPlayer(previous.contributions, entry.id);
    const previousFuel = previous.fuel?.[entry.id];
    return {
      ...entry,
      scoreDelta: first
        ? entry.score
        : rows
          ? entry.score - rows.reduce((total, row) => total + row.score, 0)
          : undefined,
      fuelDelta:
        entry.fuel == null
          ? undefined
          : first
            ? entry.fuel
            : previousFuel != null
              ? entry.fuel - previousFuel
              : undefined,
      guilds: entry.guilds.map((guild) => {
        const members = guild.members.map((member) => ({
          ...member,
          // Member chưa có đóng góp hôm trước = 0 điểm.
          scoreDelta: first
            ? member.score
            : member.score - (memberScores.get(member.id) ?? 0),
        }));
        const serverScore = guildScores.get(guild.id);
        // Có row server hôm trước: lấy theo điểm server. Guild server mới vào
        // BXH (phe có rows nhưng thiếu guild): hôm trước 0 điểm. "Không guild"
        // và path demo tự tính: cộng chênh lệch member.
        const scoreDelta = first
          ? guild.score
          : serverScore != null
            ? guild.score - serverScore
            : rows && guild.id !== NO_GUILD
              ? guild.score
              : members.reduce((total, member) => total + member.scoreDelta, 0);
        return { ...guild, members, scoreDelta };
      }),
    };
  });
}
