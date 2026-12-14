-- Portal Assis Carrer — projetos por etapa (com rodada de ajuste) e fila de demandas.
-- Spec: docs/superpowers/specs/2026-12-14-projetos-e-fila-design.md

-- ---------------------------------------------------------------------------
-- Enums novos
-- ---------------------------------------------------------------------------
create type public.projeto_etapa as enum (
  'medicao_briefing','estudo_3d','revisao_interna','render','apresentacao',
  'com_cliente','executivo','revisao_executivo','entregue','pausado'
);
create type public.demanda_tipo as enum ('estudo_3d','render','apresentacao','executivo','ajuste','outro');
create type public.demanda_prioridade as enum ('urgente','alta','normal');
create type public.demanda_status as enum ('a_fazer','fazendo','em_revisao','concluida');

-- ---------------------------------------------------------------------------
-- projects: status -> etapa, rodada, caminho na rede
-- ---------------------------------------------------------------------------
alter table public.projects
  add column etapa        public.projeto_etapa not null default 'medicao_briefing',
  add column rodada       integer not null default 1 check (rodada >= 1),
  add column caminho_rede text;

-- A conversão não conta como edição do projeto: updated_at fica como estava.
alter table public.projects disable trigger trg_projects_updated_at;
update public.projects
   set etapa = case status
                 when 'briefing'     then 'medicao_briefing'
                 when 'em_andamento' then 'estudo_3d'
                 when 'revisao'      then 'revisao_interna'
                 when 'entregue'     then 'entregue'
                 when 'pausado'      then 'pausado'
               end::public.projeto_etapa;
alter table public.projects enable trigger trg_projects_updated_at;

alter table public.projects drop column status;
create index on public.projects (etapa);

-- ---------------------------------------------------------------------------
-- tasks: vira demanda
-- ---------------------------------------------------------------------------
-- Demanda sem projeto ou sem responsável não entra na fila.
delete from public.tasks where project_id is null or assignee_id is null;

alter table public.tasks
  add column tipo         public.demanda_tipo not null default 'outro',
  add column prioridade   public.demanda_prioridade not null default 'normal',
  add column data_revisao date,
  add column data_cliente date,
  add column observacao   text,
  add column concluida_em timestamptz;

alter table public.tasks disable trigger trg_tasks_updated_at;
update public.tasks
   set data_cliente = prazo,
       concluida_em = case when status = 'concluido' then updated_at end;
alter table public.tasks enable trigger trg_tasks_updated_at;

alter table public.tasks alter column status drop default;
alter table public.tasks
  alter column status type public.demanda_status
  using (case status::text when 'concluido' then 'concluida' else status::text end)::public.demanda_status;
alter table public.tasks alter column status set default 'a_fazer';

alter table public.tasks drop column prazo;
alter table public.tasks
  alter column project_id  set not null,
  alter column assignee_id set not null;

drop type public.project_status, public.task_status;

-- ---------------------------------------------------------------------------
-- Guarda da demanda
-- ---------------------------------------------------------------------------
-- Sempre: concluida_em acompanha o status e só o trigger a define.
-- Arquiteta (logada e não gestora): só status e observação; só as quatro transições
-- da fila; observação travada depois de concluída. Contexto server-side passa.
create or replace function public.guarda_demanda()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_livres text[] := array['status','observacao','updated_at','concluida_em'];
begin
  if new.status = 'concluida' and old.status <> 'concluida' then
    new.concluida_em := now();
  elsif new.status <> 'concluida' then
    new.concluida_em := null;
  else
    -- concluída -> concluída: a data é do trigger, ninguém reescreve.
    new.concluida_em := old.concluida_em;
  end if;

  if auth.uid() is null or public.has_role('{admin,marketing}') then
    return new;
  end if;

  if (to_jsonb(new) - v_livres) <> (to_jsonb(old) - v_livres) then
    raise exception 'Você só pode alterar o status e a observação da demanda.';
  end if;

  if new.status <> old.status and (old.status::text, new.status::text) not in (
       ('a_fazer','fazendo'), ('fazendo','em_revisao'), ('fazendo','a_fazer'), ('em_revisao','fazendo')
     ) then
    raise exception 'Mudança de status não permitida: de % para %.', old.status, new.status;
  end if;

  if old.status = 'concluida' and new.observacao is distinct from old.observacao then
    raise exception 'A demanda já foi concluída; a observação não pode mais ser alterada.';
  end if;

  return new;
end $$;

create trigger trg_tasks_guarda_demanda
  before update on public.tasks
  for each row execute function public.guarda_demanda();

-- ---------------------------------------------------------------------------
-- RLS de tasks
-- ---------------------------------------------------------------------------
drop policy tasks_all on public.tasks;

create policy tasks_select on public.tasks for select to authenticated
  using (public.app_role() is not null);
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.has_role('{admin,marketing}'));
create policy tasks_update on public.tasks for update to authenticated
  using (public.has_role('{admin,marketing}') or assignee_id = auth.uid())
  with check (public.has_role('{admin,marketing}') or assignee_id = auth.uid());
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.has_role('{admin,marketing}'));

-- ---------------------------------------------------------------------------
-- Ajuste do cliente: volta para Estudo 3D e abre nova rodada
-- ---------------------------------------------------------------------------
create or replace function public.registrar_ajuste_cliente(p_projeto uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_etapa  public.projeto_etapa;
  v_rodada integer;
begin
  if not public.has_role('{admin,marketing}') then
    raise exception 'Somente gestores podem registrar ajuste do cliente.';
  end if;

  select p.etapa into v_etapa from public.projects p where p.id = p_projeto for update;
  if not found then
    raise exception 'Projeto não encontrado.';
  end if;
  if v_etapa not in ('com_cliente','executivo','revisao_executivo','entregue') then
    raise exception 'Ajuste do cliente só pode ser registrado com o projeto em Com o cliente, Executivo, Revisão do executivo ou Entregue.';
  end if;

  update public.projects
     set etapa = 'estudo_3d', rodada = rodada + 1
   where id = p_projeto
  returning rodada into v_rodada;

  insert into public.project_updates (project_id, autor_id, texto)
  values (p_projeto, auth.uid(), format('Ajuste do cliente: início da rodada %s', v_rodada));

  return v_rodada;
end $$;

revoke execute on function public.registrar_ajuste_cliente(uuid) from public, anon;
grant execute on function public.registrar_ajuste_cliente(uuid) to authenticated;
