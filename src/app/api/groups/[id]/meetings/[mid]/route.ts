import { z } from "zod";
import { route, body, bad, forbidden, notFound } from "@/lib/api";
import { sql } from "@/lib/db";
import { emitGroups, groupAccess, notifyMany } from "@/lib/groups";

const patchSchema = z.object({
  // Modification (bureau du groupe ou enseignant)
  title: z.string().trim().min(1).max(160).optional(),
  starts_at: z.string().min(1).optional(),
  duration_minutes: z.number().int().min(5).max(1440).optional(),
  location: z.string().trim().max(300).nullable().optional(),
  note: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(["planned", "done", "cancelled"]).optional(),
  tz: z.string().max(64).optional(),
});

function localDate(d: Date, tz?: string) {
  try {
    return d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: tz || "Africa/Lubumbashi" });
  } catch {
    return d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  }
}

export const PATCH = route(async (req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  const g = a.group;
  const [mt] = await sql`select * from work_group_meetings where id = ${params.mid} and group_id = ${g.id}`;
  if (!mt) throw notFound("Rencontre introuvable");
  const d = await body(req, patchSchema);

  const edits = d.title !== undefined || d.starts_at !== undefined || d.duration_minutes !== undefined || d.location !== undefined || d.note !== undefined || d.status !== undefined;
  if (edits) {
    if (!a.canMeet) throw forbidden("Seuls le chef et les secrétaires du groupe peuvent modifier le rendez-vous");
    const at = d.starts_at ? new Date(d.starts_at) : null;
    if (at && Number.isNaN(+at)) throw bad("Date invalide");
    await sql`
      update work_group_meetings set
        title = coalesce(${d.title ?? null}, title),
        starts_at = coalesce(${at}, starts_at),
        duration_minutes = coalesce(${d.duration_minutes ?? null}, duration_minutes),
        location = ${d.location === undefined ? sql`location` : d.location || null},
        note = ${d.note === undefined ? sql`note` : d.note || null},
        status = coalesce(${d.status ?? null}, status),
        updated_at = now()
      where id = ${mt.id}`;
    const moved = at && +at !== +new Date(mt.starts_at as string);
    if (d.status === "cancelled" || moved) {
      const members = await sql`select student_id from work_group_members where group_id = ${g.id} and student_id <> ${user.id}`;
      await notifyMany(
        members.map((x) => ({
          user_id: x.student_id as string,
          type: "meeting",
          title: d.status === "cancelled" ? `Rendez-vous annulé · ${g.name}` : `Rendez-vous déplacé · ${g.name}`,
          body: d.status === "cancelled" ? (d.title ?? mt.title) : `${d.title ?? mt.title} — ${localDate(at!, d.tz)}`,
          link: `/groups/${g.id}`,
        }))
      );
    }
  }

  await emitGroups({ group_ids: [g.id], grouping_id: g.grouping_id });
  return { ok: true };
});

export const DELETE = route(async (_req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  if (!a.canMeet) throw forbidden();
  await sql`delete from work_group_meetings where id = ${params.mid} and group_id = ${a.group.id}`;
  await emitGroups({ group_ids: [a.group.id], grouping_id: a.group.grouping_id });
  return { ok: true };
});
