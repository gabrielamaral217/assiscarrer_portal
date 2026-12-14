-- Testes da migration 20261214010000_ajustes_fila.sql.
-- Rodar depois da migration, na mesma transação, com rollback no fim:
--   node scripts/sql-teste.mjs supabase/migrations/20261214010000_ajustes_fila.sql supabase/tests/ajustes_fila.sql
-- (depois de aplicada, basta o arquivo de testes)
-- Cada caso dá `raise exception 'FALHOU Un: ...'` quando o resultado não é o esperado.

-- ---------------------------------------------------------------------------
-- Preparação (como postgres)
-- ---------------------------------------------------------------------------
-- A = arquiteta ativa, D = arquiteta desativada, G = admin
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
       u.email, '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('nome', u.nome), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-8000-0000000001a1'::uuid, 'teste-ua@assiscarrer.test', 'Teste UA'),
  ('00000000-0000-4000-8000-0000000001d1'::uuid, 'teste-ud@assiscarrer.test', 'Teste UD'),
  ('00000000-0000-4000-8000-0000000001c1'::uuid, 'teste-ug@assiscarrer.test', 'Teste UG')
) as u(id, email, nome);

update public.profiles set role = 'arquiteta' where id = '00000000-0000-4000-8000-0000000001a1';
update public.profiles set role = 'arquiteta', ativo = false where id = '00000000-0000-4000-8000-0000000001d1';
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000001c1';

insert into public.projects (id, nome, etapa) values
  ('00000000-0000-4000-8000-0000000001e1', 'Teste UP', 'estudo_3d');

-- TD: demanda da arquiteta desativada.
insert into public.tasks (id, project_id, assignee_id, titulo, status) values
  ('00000000-0000-4000-8000-0000000001f4', '00000000-0000-4000-8000-0000000001e1',
   '00000000-0000-4000-8000-0000000001d1', 'Teste TD', 'a_fazer');

-- Atualizações: uma de A, uma de G.
insert into public.project_updates (id, project_id, autor_id, texto) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000001e1',
   '00000000-0000-4000-8000-0000000001a1', 'da A'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-0000000001e1',
   '00000000-0000-4000-8000-0000000001c1', 'do G'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-0000000001e1',
   '00000000-0000-4000-8000-0000000001a1', 'da A, para o G apagar');

-- U1: insert já concluída ganha concluida_em; insert aberta ignora o valor enviado.
do $$
declare c1 timestamptz; c2 timestamptz;
begin
  insert into public.tasks (id, project_id, assignee_id, titulo, status) values
    ('00000000-0000-4000-8000-0000000001f1', '00000000-0000-4000-8000-0000000001e1',
     '00000000-0000-4000-8000-0000000001a1', 'Teste U1 concluída', 'concluida');
  insert into public.tasks (id, project_id, assignee_id, titulo, status, concluida_em) values
    ('00000000-0000-4000-8000-0000000001f2', '00000000-0000-4000-8000-0000000001e1',
     '00000000-0000-4000-8000-0000000001a1', 'Teste U1 aberta', 'a_fazer', now());
  select concluida_em into c1 from public.tasks where id = '00000000-0000-4000-8000-0000000001f1';
  select concluida_em into c2 from public.tasks where id = '00000000-0000-4000-8000-0000000001f2';
  if c1 is null or c2 is not null then
    raise exception 'FALHOU U1: concluída com data %, aberta com data %', c1, c2;
  end if;
end $$;

-- U2: apagar usuário com demanda é recusado pela FK (restrict), e a demanda fica.
do $$
declare recusou boolean := false; n integer;
begin
  begin
    delete from auth.users where id = '00000000-0000-4000-8000-0000000001d1';
  exception when foreign_key_violation then recusou := true;
  end;
  select count(*) into n from public.tasks where id = '00000000-0000-4000-8000-0000000001f4';
  if not recusou or n <> 1 then
    raise exception 'FALHOU U2: recusou %, demanda ainda existe: %', recusou, n;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Como a arquiteta desativada D
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000001d1","role":"authenticated"}';

-- U3: D não atualiza a própria demanda.
do $$
declare n integer;
begin
  update public.tasks set status = 'fazendo' where id = '00000000-0000-4000-8000-0000000001f4';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FALHOU U3: desativada atualizou % linha(s)', n;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Como a arquiteta A
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000001a1","role":"authenticated"}';

-- U4: A não apaga a atualização do G, apaga a própria e não publica em nome do G.
do $$
declare n_g integer; n_a integer; recusou boolean := false;
begin
  delete from public.project_updates where id = '00000000-0000-4000-8000-000000000102';
  get diagnostics n_g = row_count;
  delete from public.project_updates where id = '00000000-0000-4000-8000-000000000101';
  get diagnostics n_a = row_count;
  begin
    insert into public.project_updates (project_id, autor_id, texto)
    values ('00000000-0000-4000-8000-0000000001e1', '00000000-0000-4000-8000-0000000001c1', 'falsa');
  exception when insufficient_privilege then recusou := true;
  end;
  if n_g <> 0 or n_a <> 1 or not recusou then
    raise exception 'FALHOU U4: apagou do G %, apagou a própria %, publicou como G recusado %', n_g, n_a, recusou;
  end if;
end $$;

-- U5: A ainda lê as atualizações e publica em nome próprio.
do $$
declare n integer;
begin
  insert into public.project_updates (project_id, autor_id, texto)
  values ('00000000-0000-4000-8000-0000000001e1', '00000000-0000-4000-8000-0000000001a1', 'nova da A');
  select count(*) into n from public.project_updates where project_id = '00000000-0000-4000-8000-0000000001e1';
  if n <> 3 then
    raise exception 'FALHOU U5: esperava 3 atualizações visíveis, veio %', n;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Como o admin G
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000001c1","role":"authenticated"}';

-- U6: gestor apaga a atualização de outra pessoa.
do $$
declare n integer;
begin
  delete from public.project_updates where id = '00000000-0000-4000-8000-000000000103';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'FALHOU U6: gestor apagou % linha(s)', n;
  end if;
end $$;

reset role;
