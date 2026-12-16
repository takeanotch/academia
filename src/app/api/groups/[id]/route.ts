import { z } from "zod";
import { route, body, bad, forbidden, uuid } from "@/lib/api";
import { sql } from "@/lib/db";
import { publicUrl } from "@/lib/storage";
import { emitGroups, groupAccess, membersOf, notifyMany } from "@/lib/groups";
import { ROLE_LABEL } from "@/lib/groups-shared";

/** Espace du groupe : membres, rôles, mots du bureau, rencontres. */
export const GET = route(async (_req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  const g = a.group;
  const members = await membersOf([g.id as string]);
  const messages = await sql`
    select ms.id, ms.body, ms.created_at, ms.author_id, u.full_name as author_name, u.role as author_role, u.avatar_path,
      case when ms.author_id = ${g.leader_id} then 'leader' when ms.author_id = ${g.secretary_id} then 'secretary'
           when ms.author_id = ${g.secretary2_id} then 'secretary2' when u.role <> 'student' then 'teacher' else null end as author_badge
    from work_group_messages ms left join users u on u.id = ms.author_id
    where ms.group_id = ${g.id} order by ms.created_at desc limit 100`;
  const meetings = await sql`
    select mt.id, mt.title, mt.starts_at, mt.duration_minutes, mt.location, mt.note, mt.status, mt.created_at,
      (select full_name from users where id = mt.created_by) as author_name
    from work_group_meetings mt where mt.group_id = ${g.id}
    order by (mt.status = 'planned' and mt.starts_at > now() - interval '3 hours') desc, mt.starts_at desc limit 50`;
  const others = a.manager
    ? await sql`select id, name from work_groups where grouping_id = ${g.grouping_id} and id <> ${g.id} order by position`
    : [];
  const documents = await sql`
    select d.id, d.title, d.file_name, d.mime_type, d.size_bytes, d.created_at, d.owner_id, u.full_name as owner_name
    from documents d left join users u on u.id = d.owner_id
    where d.group_id = ${g.id} order by d.created_at desc`;
  // Groupes en libre choix : un seul changement de groupe permis
  const [mine] = a.role ? await sql`select changes from work_group_members where group_id = ${g.id} and student_id = ${user.id}` : [];
  return {
    group: {
      id: g.id,
      name: g.name,
      grouping_id: g.grouping_id,
      grouping_title: g.grouping_title,
      course_id: g.course_id,
      course_code: g.course_code,
      course_name: g.course_name,
      course_color: g.course_color,
      leader_id: g.leader_id,
      secretary_id: g.secretary_id,
      secretary2_id: g.secretary2_id,
      mode: g.grouping_mode,
      max_members: g.grouping_mode === "self" ? g.group_size : null,
    },
    me: {
      id: user.id,
      role: a.role,
      manager: a.manager,
      can_post: a.canPost,
      can_meet: a.canMeet,
      can_change_group: g.grouping_mode === "self" && !!a.role && !a.manager && Number(mine?.changes ?? 0) < 1,
    },
    documents,
    members,
    messages: messages.map(({ avatar_path, ...m }) => ({ ...m, author_avatar: publicUrl(avatar_path as string | null) })),
    meetings,
    other_groups: others,
  };
});

/** Nom du groupe (enseignant) et rôles : enseignant pour tout, chef pour les secrétaires 1 et 2. */
export const PATCH = route(async (req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  const d = await body(
    req,
    z.object({
      name: z.string().trim().min(1).max(120).optional(),
      leader_id: uuid.optional(),
      secretary2_id: uuid.nullable().optional(),
      secretary_id: uuid.nullable().optional(),
    })
  );
  if (!a.manager) {
    if (a.role !== "leader") throw forbidden("Seul le chef de groupe ou l'enseignant peut modifier les rôles");
    if (d.name !== undefined || d.leader_id !== undefined) throw forbidden("Seul l'enseignant peut changer le nom ou le chef du groupe");
  }
  const g = a.group;
  const ids = new Set<string>((await sql`select student_id from work_group_members where group_id = ${g.id}`).map((r) => r.student_id as string));
  for (const k of ["leader_id", "secretary2_id", "secretary_id"] as const) {
    const v = d[k];
    if (v && !ids.has(v)) throw bad("Cette personne ne fait pas partie du groupe");
  }
  const next = {
    leader_id: (d.leader_id ?? g.leader_id) as string | null,
    secretary2_id: (d.secretary2_id === undefined ? g.secretary2_id : d.secretary2_id) as string | null,
    secretary_id: (d.secretary_id === undefined ? g.secretary_id : d.secretary_id) as string | null,
  };
  if (!next.leader_id && g.grouping_mode !== "self") throw bad("Le chef de groupe est obligatoire");
  // Une personne = un seul rôle : le nouveau rôle remplace l'ancien
  if (d.leader_id) {
    if (next.secretary2_id === d.leader_id) next.secretary2_id = null;
    if (next.secretary_id === d.leader_id) next.secretary_id = null;
  }
  if (d.secretary2_id) {
    if (next.secretary_id === d.secretary2_id) next.secretary_id = null;
    if (next.leader_id === d.secretary2_id) throw bad("Le chef ne peut pas être aussi secrétaire 2");
  }
  if (d.secretary_id) {
    if (next.secretary2_id === d.secretary_id) next.secretary2_id = null;
    if (next.leader_id === d.secretary_id) throw bad("Le chef ne peut pas être aussi secrétaire");
  }
  await sql`
    update work_groups set name = coalesce(${d.name ?? null}, name),
      leader_id = ${next.leader_id}, secretary2_id = ${next.secretary2_id}, secretary_id = ${next.secretary_id}
    where id = ${g.id}`;

  const changed = (["leader_id", "secretary_id", "secretary2_id"] as const)
    .filter((k) => next[k] && next[k] !== g[k])
    .map((k) => ({ id: next[k] as string, role: ROLE_LABEL[k.replace("_id", "") as keyof typeof ROLE_LABEL] }));
  await notifyMany(
    changed.filter((c) => c.id !== user.id).map((c) => ({
      user_id: c.id,
      title: `Vous êtes ${c.role.toLowerCase()} de ${d.name ?? g.name}`,
      body: `${g.grouping_title} · ${g.course_name}`,
      link: `/groups/${g.id}`,
    }))
  );
  await emitGroups({ grouping_id: g.grouping_id, group_ids: [g.id], course_id: g.course_id, user_ids: [...ids] });
  return { ok: true };
});
