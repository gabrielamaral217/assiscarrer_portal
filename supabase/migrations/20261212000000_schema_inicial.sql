-- Portal Assis Carrer — schema inicial (recriado em 12/12/2026 a partir de
-- src/lib/types/database.ts; o projeto original ezmhrnbtbwtarvucdton não existe mais).

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.lead_status as enum ('novo','contatado','qualificado','proposta','ganho','perdido');
create type public.project_status as enum ('briefing','em_andamento','revisao','entregue','pausado');
create type public.proposal_status as enum ('rascunho','enviada','aceita','recusada');
create type public.task_status as enum ('a_fazer','fazendo','concluido');
create type public.user_role as enum ('admin','marketing','arquiteta');

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text not null default '',
  email       text,
  role        public.user_role not null default 'arquiteta',
  avatar_url  text,
  ativo       boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.leads (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  email           text,
  telefone        text,
  origem          text,
  tipo_projeto    text,
  valor_estimado  numeric,
  status          public.lead_status not null default 'novo',
  notas           text,
  owner_id        uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.proposals (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null,
  lead_id     uuid references public.leads(id) on delete set null,
  valor       numeric,
  status      public.proposal_status not null default 'rascunho',
  conteudo    jsonb,
  pdf_url     text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.projects (
  id                uuid primary key default gen_random_uuid(),
  nome              text not null,
  cliente           text,
  descricao         text,
  status            public.project_status not null default 'briefing',
  lead_id           uuid references public.leads(id) on delete set null,
  responsavel_id    uuid references public.profiles(id) on delete set null,
  data_entrega      date,
  capa_url          text,
  drive_folder_id   text,
  drive_folder_url  text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.project_updates (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  autor_id    uuid references public.profiles(id) on delete set null,
  texto       text,
  imagens     text[] not null default '{}',
  created_at  timestamptz not null default now()
);

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid references public.projects(id) on delete cascade,
  titulo       text not null,
  descricao    text,
  status       public.task_status not null default 'a_fazer',
  assignee_id  uuid references public.profiles(id) on delete set null,
  prazo        date,
  ordem        integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  titulo          text not null,
  tipo            text not null default 'marketing',
  periodo_inicio  date,
  periodo_fim     date,
  dados           jsonb,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now()
);

create table public.integrations (
  id          text primary key,
  ativo       boolean not null default false,
  config      jsonb not null default '{}',
  updated_at  timestamptz not null default now()
);

create index on public.leads (status);
create index on public.leads (owner_id);
create index on public.proposals (lead_id);
create index on public.projects (status);
create index on public.projects (responsavel_id);
create index on public.project_updates (project_id, created_at desc);
create index on public.tasks (project_id, status, ordem);
create index on public.tasks (assignee_id);

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger trg_profiles_updated_at     before update on public.profiles     for each row execute function public.set_updated_at();
create trigger trg_leads_updated_at        before update on public.leads        for each row execute function public.set_updated_at();
create trigger trg_proposals_updated_at    before update on public.proposals    for each row execute function public.set_updated_at();
create trigger trg_projects_updated_at     before update on public.projects     for each row execute function public.set_updated_at();
create trigger trg_tasks_updated_at        before update on public.tasks        for each row execute function public.set_updated_at();
create trigger trg_integrations_updated_at before update on public.integrations for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Papéis
-- ---------------------------------------------------------------------------
-- Papel do usuário logado; nulo se não logado ou inativo.
create or replace function public.app_role()
returns public.user_role language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = auth.uid() and p.ativo
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.app_role() = 'admin', false)
$$;

create or replace function public.has_role(roles public.user_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.app_role() = any(roles), false)
$$;

-- Não-admin não muda papel nem ativo. Contexto server-side (auth.uid() nulo) passa.
create or replace function public.prevent_role_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role or new.ativo is distinct from old.ativo then
    raise exception 'Somente administradores podem alterar papel ou status do usuário.';
  end if;
  return new;
end $$;

create trigger trg_profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- Cria o profile de todo usuário novo (sempre como arquiteta; o papel é do admin).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, nome)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'nome', ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usuários que já existam antes desta migration.
insert into public.profiles (id, email, nome)
select u.id, u.email, coalesce(nullif(u.raw_user_meta_data->>'nome', ''), split_part(u.email, '@', 1))
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Funções de administração de usuários
-- ---------------------------------------------------------------------------
create or replace function public.admin_create_user(
  p_email text, p_nome text, p_role public.user_role, p_senha text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id    uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if not public.is_admin() then
    raise exception 'Somente administradores podem criar usuários.';
  end if;
  if length(coalesce(p_senha, '')) < 6 then
    raise exception 'A senha precisa de ao menos 6 caracteres.';
  end if;
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'Já existe um usuário com o e-mail %.', v_email;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, extensions.crypt(p_senha, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nome', p_nome), now(), now(), '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id, v_id::text, 'email',
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    now(), now(), now()
  );

  update public.profiles set nome = p_nome, role = p_role where id = v_id;
  return v_id;
end $$;

create or replace function public.admin_set_password(p_user uuid, p_senha text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Somente administradores podem redefinir senhas.';
  end if;
  if length(coalesce(p_senha, '')) < 6 then
    raise exception 'A senha precisa de ao menos 6 caracteres.';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_user;
end $$;

revoke execute on function public.admin_create_user(text, text, public.user_role, text) from public, anon;
revoke execute on function public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_create_user(text, text, public.user_role, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.leads           enable row level security;
alter table public.proposals       enable row level security;
alter table public.projects        enable row level security;
alter table public.project_updates enable row level security;
alter table public.tasks           enable row level security;
alter table public.reports         enable row level security;
alter table public.integrations    enable row level security;

-- profiles: todos os ativos leem; cada um edita o próprio; admin gerencia.
create policy profiles_select on public.profiles for select to authenticated
  using (public.app_role() is not null);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy profiles_insert on public.profiles for insert to authenticated
  with check (public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin());

-- leads, proposals, reports: admin e marketing.
create policy leads_all on public.leads for all to authenticated
  using (public.has_role('{admin,marketing}')) with check (public.has_role('{admin,marketing}'));
create policy proposals_all on public.proposals for all to authenticated
  using (public.has_role('{admin,marketing}')) with check (public.has_role('{admin,marketing}'));
create policy reports_all on public.reports for all to authenticated
  using (public.has_role('{admin,marketing}')) with check (public.has_role('{admin,marketing}'));

-- projects: todos leem; admin e marketing escrevem.
create policy projects_select on public.projects for select to authenticated
  using (public.app_role() is not null);
create policy projects_insert on public.projects for insert to authenticated
  with check (public.has_role('{admin,marketing}'));
create policy projects_update on public.projects for update to authenticated
  using (public.has_role('{admin,marketing}')) with check (public.has_role('{admin,marketing}'));
create policy projects_delete on public.projects for delete to authenticated
  using (public.has_role('{admin,marketing}'));

-- project_updates, tasks: todos os papéis.
create policy project_updates_all on public.project_updates for all to authenticated
  using (public.app_role() is not null) with check (public.app_role() is not null);
create policy tasks_all on public.tasks for all to authenticated
  using (public.app_role() is not null) with check (public.app_role() is not null);

-- integrations: só admin.
create policy integrations_all on public.integrations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('project-images', 'project-images', true), ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy portal_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('project-images','avatars') and public.app_role() is not null);
create policy portal_storage_update on storage.objects for update to authenticated
  using (bucket_id in ('project-images','avatars') and public.app_role() is not null);
create policy portal_storage_delete on storage.objects for delete to authenticated
  using (bucket_id in ('project-images','avatars') and public.app_role() is not null);
