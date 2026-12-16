import { route, searchParams } from "@/lib/api";
import { sql } from "@/lib/db";

/**
 * GET /api/groups/open (étudiant) : groupements « libre choix » de mes cours où je n'ai pas encore de groupe.
 * Pour chaque groupe : nombre de membres et rôles déjà pris.
 */
export const GET = route(async (req, { user }) => {
  // ?grouping_id= : groupes où je peux aller (changement de groupe), sauf le mien
  const only = searchParams(req).get("grouping_id");
  const rows = await sql`
    select gp.id as grouping_id, gp.title, gp.description, gp.group_size as max_members,
      c.code as course_code, c.name as course_name, c.color as course_color,
      g.id, g.name, g.position,
      (g.leader_id is not null) as leader_taken, (g.secretary_id is not null) as secretary_taken, (g.secretary2_id is not null) as secretary2_taken,
      (select count(*)::int from work_group_members m where m.group_id = g.id) as members
    from work_groupings gp
    join courses c on c.id = gp.course_id
    join enrollments e on e.course_id = gp.course_id and e.student_id = ${user.id}
    join work_groups g on g.grouping_id = gp.id
    where gp.mode = 'self' and gp.is_published
      ${
        only
          ? sql`and gp.id = ${only} and not exists (select 1 from work_group_members m where m.group_id = g.id and m.student_id = ${user.id})`
          : sql`and not exists (select 1 from work_group_members m where m.grouping_id = gp.id and m.student_id = ${user.id})`
      }
    order by gp.created_at desc, g.position, g.name`;
  const out = new Map<string, { id: string; title: string; description: string | null; max_members: number; course_code: string; course_name: string; course_color: string | null; groups: unknown[] }>();
  for (const r of rows) {
    const k = r.grouping_id as string;
    if (!out.has(k))
      out.set(k, { id: k, title: r.title, description: r.description, max_members: r.max_members, course_code: r.course_code, course_name: r.course_name, course_color: r.course_color, groups: [] });
    out.get(k)!.groups.push({ id: r.id, name: r.name, members: r.members, leader_taken: r.leader_taken, secretary_taken: r.secretary_taken, secretary2_taken: r.secretary2_taken });
  }
  return [...out.values()];
}, ["student"]);
