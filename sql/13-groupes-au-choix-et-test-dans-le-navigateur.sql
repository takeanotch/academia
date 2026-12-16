-- Facultatif : l'application applique ce script toute seule au démarrage (schéma v13).
-- À exécuter à la main seulement si vous voulez préparer la base avant le déploiement.

-- ═══════════════════════ v13 : groupes en libre choix, test gardé dans le navigateur ═══════════════════════
-- Groupements « self » : l'enseignant crée des groupes vides, les étudiants s'inscrivent eux-mêmes
alter table work_groupings add column if not exists mode text not null default 'auto';
do $$ begin
  alter table work_groupings add constraint work_groupings_mode_chk check (mode in ('auto','self'));
exception when duplicate_object then null; end $$;
-- Rôles : chef, secrétaire 1 (secretary_id), secrétaire 2 (le sous-chef devient secrétaire 2)
alter table work_groups add column if not exists secretary2_id uuid references users(id) on delete set null;
do $$ begin
  if exists (select 1 from information_schema.columns where table_name = 'work_groups' and column_name = 'deputy_id') then
    update work_groups set secretary2_id = deputy_id where secretary2_id is null and deputy_id is not null;
    alter table work_groups drop column deputy_id;
  end if;
end $$;
-- Un étudiant peut changer de groupe une seule fois
alter table work_group_members add column if not exists changes int not null default 0;
-- Présences des rencontres : supprimées
drop table if exists work_group_attendance;
-- Documents partagés dans un groupe
alter table documents add column if not exists group_id uuid references work_groups(id) on delete cascade;
create index if not exists documents_group_idx on documents (group_id);
-- Le test reste dans le navigateur jusqu'au dépôt : plus de copies de secours périodiques
alter table exam_attempts drop column if exists last_sync_at;
-- Correction visible par défaut (bonne réponse en vert, explications)
alter table exams alter column show_correct_answers set default true;

update app_meta set value = '13' where key = 'schema_version';
