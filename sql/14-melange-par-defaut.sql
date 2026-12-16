-- Facultatif : appliqué tout seul au démarrage (schéma v14).
alter table exams alter column shuffle_questions set default true;
alter table exams alter column shuffle_options set default true;
update app_meta set value = '14' where key = 'schema_version';
