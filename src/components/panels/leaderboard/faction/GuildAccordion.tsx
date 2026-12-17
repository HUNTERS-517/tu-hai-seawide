import { ChevronRight, Users } from "lucide-react";
import { compact, formatDelta } from "../../../../utils/format";
import { PlayerIdentity } from "../../../shared/PlayerIdentity";
import {
  selectGuildMember,
  toggleGuildFilter,
} from "../../../../stores/commands";
import { usePanel } from "../../../../stores/panel";
import styles from "./GuildAccordion.module.css";
import shared from "../shared.module.css";
import type {
  FactionBoardEntry,
  GuildScore,
} from "../../../../domain/selectors/board/types";

// Danh sách guild: chỉ mở một guild, guild/member đang chọn lọc canvas.
export function GuildList({ faction }: { faction: FactionBoardEntry }) {
  const openGuild = usePanel((state) => state.openGuild);
  const selectedMember = usePanel((state) => state.selectedMember);
  return (
    <div className={`${shared.allocation} ${styles.allocationTall}`}>
      {faction.guilds.map((guild) => (
        <GuildAccordion
          key={guild.guild}
          guild={guild}
          faction={faction}
          open={guild.guild === openGuild}
          selectedMember={selectedMember}
        />
      ))}
    </div>
  );
}

// Guild row trong filter mode: bấm mở = filter canvas theo guild; member
// trong đó bấm = filter player (chọn lại = về guild cha).
function GuildAccordion({
  guild,
  faction,
  open,
  selectedMember,
}: {
  guild: GuildScore;
  faction: FactionBoardEntry;
  open: boolean;
  selectedMember: string | null;
}) {
  return (
    <div>
      <button
        className={`${styles.guildToggle} ${open ? styles.guildActive : ""}`}
        style={open ? { background: `${faction.color}14` } : undefined}
        onClick={() => toggleGuildFilter(guild.guild)}
      >
        <GuildLabel guild={guild} />
        <ScoreCell score={guild.score} delta={guild.scoreDelta} />
        <ChevronRight
          size={13}
          className={open ? styles.chevronOpen : undefined}
        />
      </button>
      {open && (
        <MemberList
          guild={guild}
          faction={faction}
          selectedMember={selectedMember}
        />
      )}
    </div>
  );
}

// 2 dòng: tên guild [LC] / số người đóng góp · số đảo.
function GuildLabel({ guild }: { guild: GuildScore }) {
  return (
    <span className={styles.guildLabel}>
      <Users size={11} />
      <span className={styles.guildLines}>
        <span>
          {guild.name}{" "}
          {/* Luôn hiện — "—" = guild brief rỗng và không member nào có brief power. */}
          <span className={styles.power}>
            [{guild.power ? compact(guild.power) : "—"}]
          </span>
        </span>
        <small>
          {guild.players} người · {guild.nodes} đảo
        </small>
      </span>
    </span>
  );
}

// Bấm member = filter player; chọn lại = về filter guild cha.
function MemberList({
  guild,
  faction,
  selectedMember,
}: {
  guild: GuildScore;
  faction: FactionBoardEntry;
  selectedMember: string | null;
}) {
  return (
    <div className={styles.memberList}>
      {guild.members.map((member) => (
        <button
          key={member.id}
          className={`${styles.memberRow} ${
            selectedMember === member.id ? styles.memberSelected : ""
          }`}
          style={
            selectedMember === member.id
              ? { background: `${faction.color}1f` }
              : undefined
          }
          onClick={() => selectGuildMember(guild.guild, member.id)}
        >
          <PlayerIdentity
            player={{ id: member.id, name: member.name, faction: faction.id }}
            faction={faction}
            nodeCount={member.nodes}
            power={member.power}
          />
          <ScoreCell score={member.score} delta={member.scoreDelta} />
        </button>
      ))}
    </div>
  );
}

// Điểm + dòng nhỏ điểm tăng so với ngày trước.
function ScoreCell({ score, delta }: { score: number; delta?: number }) {
  return (
    <span className={styles.score}>
      <b>{compact(score)}</b>
      <small title="Điểm tăng so với ngày trước">{formatDelta(delta)}</small>
    </span>
  );
}
