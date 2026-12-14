-- Conexão do Google Drive feita pelo portal (Administração → Conectar).
-- As duas tabelas têm RLS ligado e nenhuma policy: só o service role (Edge Functions)
-- lê e grava. O refresh token nunca chega ao navegador, nem do admin.

create table public.google_conexao (
  id               text primary key default 'drive' check (id = 'drive'),
  refresh_token    text not null,
  email            text,
  conectado_por    uuid references public.profiles(id) on delete set null,
  conectado_em     timestamptz not null default now(),
  pasta_raiz_id    text,
  pasta_raiz_nome  text
);

-- Estado do fluxo OAuth (anti-CSRF): vale 10 minutos e é apagado ao ser usado.
create table public.google_conexao_estado (
  estado     text primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  voltar     text not null,
  expira_em  timestamptz not null default now() + interval '10 minutes'
);

alter table public.google_conexao enable row level security;
alter table public.google_conexao_estado enable row level security;

revoke all on public.google_conexao from anon, authenticated;
revoke all on public.google_conexao_estado from anon, authenticated;
