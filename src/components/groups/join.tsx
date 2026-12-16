"use client";

import { useState } from "react";
import { Check, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/client";
import { invalidateAll } from "@/lib/query-cache";
import { cn } from "@/lib/utils";
import { JOIN_ROLES, type JoinRole } from "@/lib/groups-shared";

export type OpenGroup = { id: string; name: string; members: number; leader_taken: boolean; secretary_taken: boolean; secretary2_taken: boolean };
export type OpenGrouping = {
  id: string;
  title: string;
  description: string | null;
  max_members: number;
  course_code: string;
  course_name: string;
  course_color: string | null;
  groups: OpenGroup[];
};

const taken = (g: OpenGroup, r: JoinRole) => (r === "leader" ? g.leader_taken : r === "secretary" ? g.secretary_taken : r === "secretary2" ? g.secretary2_taken : false);

/** Liste simple des groupes d'un groupement : nom, places, bouton « Rejoindre ». */
export function OpenGroupList({ grouping, onJoined, change }: { grouping: OpenGrouping; onJoined?: (groupId: string) => void; change?: boolean }) {
  const [target, setTarget] = useState<OpenGroup | null>(null);
  const full = (g: OpenGroup) => g.members >= grouping.max_members;
  return (
    <>
      <ul className="divide-y divide-line">
        {grouping.groups.map((g) => (
          <li key={g.id} className="flex items-center gap-3 py-2.5">
            <Users2 className="h-4 w-4 shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{g.name}</div>
              <div className="text-xs text-muted">
                {g.members} membre(s)
                {grouping.max_members < 500 ? ` sur ${grouping.max_members}` : ""}
                {!g.leader_taken && " · pas encore de chef"}
              </div>
            </div>
            <Button size="sm" variant={full(g) ? "ghost" : "primary"} disabled={full(g)} onClick={() => setTarget(g)}>
              {full(g) ? "Complet" : change ? "Aller ici" : "Rejoindre"}
            </Button>
          </li>
        ))}
      </ul>
      <JoinModal group={target} change={change} onClose={() => setTarget(null)} onJoined={(id) => (setTarget(null), onJoined?.(id))} />
    </>
  );
}

/** Choix du rôle au moment de rejoindre : chef de groupe, secrétaire 1, secrétaire 2 ou membre simple. */
function JoinModal({ group, change, onClose, onJoined }: { group: OpenGroup | null; change?: boolean; onClose: () => void; onJoined: (groupId: string) => void }) {
  const toast = useToast();
  const [role, setRole] = useState<JoinRole>("member");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  if ((group?.id ?? null) !== key) {
    setKey(group?.id ?? null);
    setRole("member");
  }

  const join = async () => {
    if (!group) return;
    setBusy(true);
    try {
      await api(`/api/groups/${group.id}/join`, { body: { role } });
      toast.success(`Vous êtes dans ${group.name}`);
      invalidateAll();
      onJoined(group.id);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={!!group}
      onClose={onClose}
      title={group ? `Rejoindre ${group.name}` : ""}
      description={change ? "Attention : vous ne pourrez changer de groupe qu'une seule fois." : "Choisissez votre rôle dans le groupe."}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button variant="primary" loading={busy} onClick={join} icon={<Check className="h-4 w-4" />}>
            {change ? "Changer de groupe" : "Rejoindre"}
          </Button>
        </>
      }
    >
      <div role="radiogroup" className="space-y-1.5">
        {JOIN_ROLES.map((r) => {
          const off = !!group && taken(group, r.value);
          const on = role === r.value;
          return (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={off}
              onClick={() => setRole(r.value)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50",
                on ? "bg-accent-soft font-medium" : "hover:bg-subtle"
              )}
            >
              <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", on ? "border-brand-600 bg-brand-600" : "border-line-strong")}>
                {on && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
              <span className="flex-1">{r.label}</span>
              {off && <span className="text-xs text-muted">déjà pris</span>}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
