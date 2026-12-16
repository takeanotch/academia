import { route, bad, forbidden, notFound, searchParams, uuid } from "@/lib/api";
import { readForm } from "@/lib/upload-server";
import { sql, logActivity } from "@/lib/db";
import { emitGroups, groupAccess } from "@/lib/groups";
import { BUCKET_PRIVATE, removeFiles, safeFileName, uploadFile } from "@/lib/storage";

/** Documents partagés dans le groupe (membres et enseignant). */
export const GET = route(async (_req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  return sql`
    select d.id, d.title, d.file_name, d.mime_type, d.size_bytes, d.created_at, d.owner_id, u.full_name as owner_name
    from documents d left join users u on u.id = d.owner_id
    where d.group_id = ${a.group.id} order by d.created_at desc`;
});

/** Tout membre du groupe (et l'enseignant) peut déposer un document. */
export const POST = route(async (req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  if (!a.role && !a.manager) throw forbidden();
  const form = await readForm(req, user);
  const file = form.get("file");
  if (!(file instanceof File)) throw bad("Aucun fichier");
  if (file.size > 50 * 1024 * 1024) throw bad("Fichier trop volumineux (max. 50 Mo)");
  const g = a.group;
  const path = `groups/${g.id}/${Date.now()}-${safeFileName(file.name)}`;
  await uploadFile(BUCKET_PRIVATE, path, file, file.type || "application/octet-stream");
  const title = String(form.get("title") || "").trim() || file.name;
  const [d] = await sql`
    insert into documents (title, file_path, file_name, mime_type, size_bytes, group_id, visibility, owner_id)
    values (${title.slice(0, 200)}, ${path}, ${file.name}, ${file.type || null}, ${file.size}, ${g.id}, 'private', ${user.id})
    returning id`;
  await logActivity(user.id, "group_document_upload", "document", d.id, { group_id: g.id });
  await emitGroups({ group_ids: [g.id], grouping_id: g.grouping_id });
  return { id: d.id };
});

/** Suppression : l'auteur du document, le chef de groupe ou l'enseignant. */
export const DELETE = route(async (req, { user, params }) => {
  const a = await groupAccess(user, params.id);
  const docId = uuid.parse(searchParams(req).get("doc_id"));
  const [d] = await sql`select id, owner_id, file_path from documents where id = ${docId} and group_id = ${a.group.id}`;
  if (!d) throw notFound("Document introuvable");
  if (!(a.manager || a.role === "leader" || d.owner_id === user.id)) throw forbidden("Seul l'auteur, le chef de groupe ou l'enseignant peut supprimer ce document");
  await sql`delete from documents where id = ${d.id}`;
  await removeFiles(BUCKET_PRIVATE, [d.file_path as string]).catch(() => {});
  await emitGroups({ group_ids: [a.group.id], grouping_id: a.group.grouping_id });
  return { ok: true };
});

/** Envoi de fichiers : délai étendu. */
export const maxDuration = 60;
