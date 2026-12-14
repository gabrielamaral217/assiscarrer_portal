-- Ajustes da revisão de "Projetos e fila" (14/12/2026).
-- 1. tasks.assignee_id: a FK era "on delete set null" numa coluna not null, então apagar
--    um usuário com demandas falhava com erro de coluna nula. Fica "restrict", de propósito:
--    quem sai do escritório é desativado (profiles.ativo); para apagar de vez, antes
--    reatribuir ou apagar as demandas dele.
-- 2. concluida_em também no insert: demanda criada já concluída ganha a data; nas outras,
--    o valor enviado é ignorado.
-- 3. tasks_update exige usuário ativo também para a responsável.
-- 4. project_updates: todos leem; cada um publica em nome próprio; só o autor ou o gestor
--    apaga/edita.

-- 1 -------------------------------------------------------------------------
alter table public.tasks drop constraint tasks_assignee_id_fkey;
alter table public.tasks
  add constraint tasks_assignee_id_fkey foreign key (assignee_id)
  references public.profiles(id) on delete restrict;

-- 2 -------------------------------------------------------------------------
create or replace function public.demanda_concluida_no_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.concluida_em := case when new.status = 'concluida' then now() end;
  return new;
end $$;

create trigger trg_tasks_concluida_no_insert
  before insert on public.tasks
  for each row execute function public.demanda_concluida_no_insert();

-- 3 -------------------------------------------------------------------------
drop policy tasks_update on public.tasks;
create policy tasks_update on public.tasks for update to authenticated
  using (public.has_role('{admin,marketing}')
         or (public.app_role() is not null and assignee_id = auth.uid()))
  with check (public.has_role('{admin,marketing}')
         or (public.app_role() is not null and assignee_id = auth.uid()));

-- 4 -------------------------------------------------------------------------
drop policy project_updates_all on public.project_updates;

create policy project_updates_select on public.project_updates for select to authenticated
  using (public.app_role() is not null);
create policy project_updates_insert on public.project_updates for insert to authenticated
  with check (public.app_role() is not null and autor_id = auth.uid());
create policy project_updates_update on public.project_updates for update to authenticated
  using (public.has_role('{admin,marketing}')
         or (public.app_role() is not null and autor_id = auth.uid()))
  with check (public.has_role('{admin,marketing}')
         or (public.app_role() is not null and autor_id = auth.uid()));
create policy project_updates_delete on public.project_updates for delete to authenticated
  using (public.has_role('{admin,marketing}')
         or (public.app_role() is not null and autor_id = auth.uid()));
