import { z } from "zod";
import { route, body, bad, forbidden, notFound, HttpError } from "@/lib/api";
import { sql } from "@/lib/db";
import { emitGroups, notifyMany } from "@/lib/groups";
import { ROLE_LABEL } from "@/lib/groups-shared";

const ROLE_COL = { leader: "leader_id", secretary: "secretary_id", secretary2: "secretary2_id" } as const;

/**
 * POST /api/groups/:id/join (étudiant) — groupes en libre choix.
 * Rejoindre ce groupe avec un rôle : chef de groupe, secrétaire 1, secrétaire 2 ou membre simple.
 * Déjà dans un autre groupe du même groupement : changement permis une seule fois.
 */
export const POST = route(async (req, { user, params }) => {
  const { role } = await body(req, z.object({ role: z.enum(["leader", "secretary", "secretary2", "member"]) }));

  const result = await sql.begin(async (tx) => {
    // Verrou sur le groupe : deux étudiants ne peuvent pas prendre le même rôle en même temps
    const [g] = await tx`
      select g.*, gp.mode, gp.is_published, gp.group_size, gp.course_id, gp.title as grouping_title
      from work_groups g join work_groupings gp on gp.id = g.grouping_id
      where g.id = ${params.id} for update of g`;
    if (!g) throw notFound("Groupe introuvable");
    if (g.mode !== "self" || !g.is_published) throw forbidden("On ne peut pas s'inscrire soi-même à ce groupe");
    const enrolled = await tx`select 1 from enrollments where course_id = ${g.course_id} and student_id = ${user.id}`;
    if (!enrolled.length) throw forbidden("Vous n'êtes pas inscrit à ce cours");

    const [prev] = await tx`select group_id, changes from work_group_members where grouping_id = ${g.grouping_id} and student_id = ${user.id}`;
    if (prev?.group_id === g.id) throw bad("Vous êtes déjà dans ce groupe");
    if (prev && Number(prev.changes) >= 1) throw new HttpError(409, "Vous avez déjà changé de groupe une fois : demandez à votre enseignant.");

    const [{ n }] = await tx`select count(*)::int as n from work_group_members where group_id = ${g.id}`;
    if (n >= Number(g.group_size)) throw new HttpError(409, `Ce groupe est complet (${g.group_size} membres).`);
    if (role !== "member" && g[ROLE_COL[role]]) throw new HttpError(409, `Le rôle « ${ROLE_LABEL[role]} » est déjà pris dans ce groupe.`);

    if (prev) {
      // Quitte l'ancien groupe (et ses rôles)
      await tx`delete from work_group_members where grouping_id = ${g.grouping_id} and student_id = ${user.id}`;
      await tx`
        update work_groups set
          leader_id = nullif(leader_id, ${user.id}), secretary_id = nullif(secretary_id, ${user.id}), secretary2_id = nullif(secretary2_id, ${user.id})
        where id = ${prev.group_id}`;
    }
    await tx`
      insert into work_group_members (group_id, grouping_id, student_id, position, changes)
      values (${g.id}, ${g.grouping_id}, ${user.id}, (select coalesce(max(position), -1) + 1 from work_group_members where group_id = ${g.id}), ${prev ? Number(prev.changes) + 1 : 0})`;
    if (role !== "member") await tx`update work_groups set ${tx({ [ROLE_COL[role]]: user.id })} where id = ${g.id}`;
    return { g, prevGroup: (prev?.group_id as string | undefined) ?? null };
  });

  const { g, prevGroup } = result;
  // Le bureau du groupe est prévenu de l'arrivée
  const bureau = [g.leader_id, g.secretary_id, g.secretary2_id].filter((x): x is string => !!x && x !== user.id);
  await notifyMany(
    bureau.map((uid) => ({
      user_id: uid,
      title: `Nouveau membre dans ${g.name}`,
      body: `${user.full_name ?? "Un étudiant"}${role !== "member" ? ` · ${ROLE_LABEL[role]}` : ""}`,
      link: `/groups/${g.id}`,
    }))
  );
  await emitGroups({ grouping_id: g.grouping_id, group_ids: [g.id, prevGroup].filter(Boolean) as string[], course_id: g.course_id, user_ids: [user.id] });
  return { ok: true, group_id: g.id };
}, ["student"]);
