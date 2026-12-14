-- Testes da migration 20261214020000_google_conexao.sql.
--   node scripts/sql-teste.mjs supabase/migrations/20261214020000_google_conexao.sql supabase/tests/google_conexao.sql
-- (depois de aplicada, basta o arquivo de testes)

-- G = admin de teste
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000002c1',
        'authenticated', 'authenticated', 'teste-gc@assiscarrer.test', '', now(),
        '{"provider":"email","providers":["email"]}'::jsonb, '{"nome":"Teste GC"}'::jsonb,
        now(), now(), '', '', '', '');
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000002c1';

-- G1: como postgres, grava conexão e estado.
insert into public.google_conexao (refresh_token, email, conectado_por)
values ('segredo-teste', 'escritorio@exemplo.com', '00000000-0000-4000-8000-0000000002c1');
insert into public.google_conexao_estado (estado, user_id, voltar)
values ('estado-teste', '00000000-0000-4000-8000-0000000002c1', 'https://exemplo.com/admin');

-- G1b: só existe a linha 'drive'.
do $$
declare recusou boolean := false;
begin
  begin
    insert into public.google_conexao (id, refresh_token) values ('outra', 'x');
  exception when check_violation or unique_violation then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU G1b: aceitou segunda conexão'; end if;
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000002c1","role":"authenticated"}';

-- G2: nem o admin lê pelo navegador.
do $$
declare n integer := 0; m integer := 0;
begin
  begin
    select count(*) into n from public.google_conexao;
  exception when insufficient_privilege then n := 0;
  end;
  begin
    select count(*) into m from public.google_conexao_estado;
  exception when insufficient_privilege then m := 0;
  end;
  if n <> 0 or m <> 0 then
    raise exception 'FALHOU G2: admin leu % conexão(ões) e % estado(s)', n, m;
  end if;
end $$;

-- G3: nem grava.
do $$
declare recusou boolean := false;
begin
  begin
    insert into public.google_conexao_estado (estado, user_id, voltar)
    values ('outro', '00000000-0000-4000-8000-0000000002c1', 'https://exemplo.com');
  exception when insufficient_privilege then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU G3: admin gravou estado'; end if;
end $$;

reset role;
