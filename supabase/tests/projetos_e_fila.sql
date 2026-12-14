-- Testes da migration 20261214000000_projetos_e_fila.sql.
-- Rodar depois da migration, na mesma transação, com rollback no fim:
--   node scripts/sql-teste.mjs supabase/migrations/20261214000000_projetos_e_fila.sql supabase/tests/projetos_e_fila.sql
-- Cada caso dá `raise exception 'FALHOU Tn: ...'` quando o resultado não é o esperado.

-- ---------------------------------------------------------------------------
-- Preparação (como postgres)
-- ---------------------------------------------------------------------------
-- A = 00000000-0000-4000-8000-0000000000a1 (arquiteta)
-- B = 00000000-0000-4000-8000-0000000000b1 (arquiteta)
-- G = 00000000-0000-4000-8000-0000000000c1 (admin)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
       u.email, '', now(), '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('nome', u.nome), now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-8000-0000000000a1'::uuid, 'teste-a@assiscarrer.test', 'Teste A'),
  ('00000000-0000-4000-8000-0000000000b1'::uuid, 'teste-b@assiscarrer.test', 'Teste B'),
  ('00000000-0000-4000-8000-0000000000c1'::uuid, 'teste-g@assiscarrer.test', 'Teste Gestor')
) as u(id, email, nome);

update public.profiles set role = 'arquiteta' where id = '00000000-0000-4000-8000-0000000000a1';
update public.profiles set role = 'arquiteta' where id = '00000000-0000-4000-8000-0000000000b1';
update public.profiles set role = 'admin'     where id = '00000000-0000-4000-8000-0000000000c1';

-- P1 com o cliente (recebe o ajuste), P2 em render, P3 entregue (T10).
insert into public.projects (id, nome, etapa) values
  ('00000000-0000-4000-8000-0000000000e1', 'Teste P1', 'com_cliente'),
  ('00000000-0000-4000-8000-0000000000e2', 'Teste P2', 'render'),
  ('00000000-0000-4000-8000-0000000000e3', 'Teste P3', 'entregue');

-- TA: da A, a fazer. TB: da B, a fazer. TC: da A, concluída.
insert into public.tasks (id, project_id, assignee_id, titulo, status, concluida_em) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000e2',
   '00000000-0000-4000-8000-0000000000a1', 'Teste TA', 'a_fazer', null),
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000e2',
   '00000000-0000-4000-8000-0000000000b1', 'Teste TB', 'a_fazer', null),
  ('00000000-0000-4000-8000-0000000000f3', '00000000-0000-4000-8000-0000000000e1',
   '00000000-0000-4000-8000-0000000000a1', 'Teste TC', 'concluida', now());

-- ---------------------------------------------------------------------------
-- Como a arquiteta A
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';

-- T1: A muda a própria demanda a_fazer -> fazendo.
do $$
declare n integer; s text;
begin
  update public.tasks set status = 'fazendo' where id = '00000000-0000-4000-8000-0000000000f1';
  get diagnostics n = row_count;
  select status::text into s from public.tasks where id = '00000000-0000-4000-8000-0000000000f1';
  if n <> 1 or s is distinct from 'fazendo' then
    raise exception 'FALHOU T1: esperado 1 linha e status fazendo, veio % linha(s) e status %', n, s;
  end if;
end $$;

-- T2: A muda a própria demanda fazendo -> concluida: recusado.
do $$
declare recusou boolean := false; s text;
begin
  begin
    update public.tasks set status = 'concluida' where id = '00000000-0000-4000-8000-0000000000f1';
  exception when others then recusou := true;
  end;
  select status::text into s from public.tasks where id = '00000000-0000-4000-8000-0000000000f1';
  if not recusou or s <> 'fazendo' then
    raise exception 'FALHOU T2: arquiteta concluiu a própria demanda (status %)', s;
  end if;
end $$;

-- T3: A muda prioridade, data_cliente ou assignee_id da própria demanda: recusado.
do $$
declare recusou boolean;
begin
  recusou := false;
  begin
    update public.tasks set prioridade = 'urgente' where id = '00000000-0000-4000-8000-0000000000f1';
  exception when others then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU T3: arquiteta mudou a prioridade'; end if;

  recusou := false;
  begin
    update public.tasks set data_cliente = date '2027-01-10' where id = '00000000-0000-4000-8000-0000000000f1';
  exception when others then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU T3: arquiteta mudou a data do cliente'; end if;

  recusou := false;
  begin
    update public.tasks set assignee_id = '00000000-0000-4000-8000-0000000000b1'
     where id = '00000000-0000-4000-8000-0000000000f1';
  exception when others then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU T3: arquiteta mudou o responsável'; end if;
end $$;

-- T4: A atualiza a demanda de B: 0 linhas afetadas.
do $$
declare n integer;
begin
  update public.tasks set status = 'fazendo' where id = '00000000-0000-4000-8000-0000000000f2';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FALHOU T4: arquiteta alterou % demanda(s) da colega', n;
  end if;
end $$;

-- T5: A insere demanda: recusado.
do $$
declare recusou boolean := false;
begin
  begin
    insert into public.tasks (project_id, assignee_id, titulo)
    values ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-0000000000a1', 'Teste T5');
  exception when others then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU T5: arquiteta criou demanda'; end if;
end $$;

-- T7: A edita a observação da própria demanda concluída: recusado.
do $$
declare recusou boolean := false;
begin
  begin
    update public.tasks set observacao = 'nova observação' where id = '00000000-0000-4000-8000-0000000000f3';
  exception when others then recusou := true;
  end;
  if not recusou then raise exception 'FALHOU T7: arquiteta editou observação de demanda concluída'; end if;
end $$;

-- T7b: A tenta reescrever concluida_em da própria demanda concluída: valor não muda (ou recusado).
do $$
declare antes timestamptz; depois timestamptz;
begin
  select concluida_em into antes from public.tasks where id = '00000000-0000-4000-8000-0000000000f3';
  begin
    update public.tasks set concluida_em = timestamptz '2020-01-01 00:00:00+00'
     where id = '00000000-0000-4000-8000-0000000000f3';
  exception when others then null;
  end;
  select concluida_em into depois from public.tasks where id = '00000000-0000-4000-8000-0000000000f3';
  if depois is distinct from antes then
    raise exception 'FALHOU T7b: arquiteta reescreveu concluida_em (% -> %)', antes, depois;
  end if;
end $$;

-- T10: A chama registrar_ajuste_cliente: recusado (P3 está entregue, então só o papel barra).
do $$
declare recusou boolean := false; r integer;
begin
  begin
    perform public.registrar_ajuste_cliente('00000000-0000-4000-8000-0000000000e3');
  exception when others then recusou := true;
  end;
  select rodada into r from public.projects where id = '00000000-0000-4000-8000-0000000000e3';
  if not recusou or r <> 1 then
    raise exception 'FALHOU T10: arquiteta registrou ajuste (rodada %)', r;
  end if;
end $$;

-- T11: A lê todas as demandas, inclusive as da colega.
do $$
declare n integer;
begin
  select count(*) into n from public.tasks
   where id in ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000f2');
  if n <> 2 then
    raise exception 'FALHOU T11: arquiteta viu % de 2 demandas', n;
  end if;
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- Como o admin G
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000c1","role":"authenticated"}';

-- T6: admin conclui a demanda (concluida_em preenchido) e volta para fazendo (concluida_em nulo).
do $$
declare c timestamptz;
begin
  update public.tasks set status = 'concluida' where id = '00000000-0000-4000-8000-0000000000f1';
  select concluida_em into c from public.tasks where id = '00000000-0000-4000-8000-0000000000f1';
  if c is null then raise exception 'FALHOU T6: concluida_em vazio após concluir'; end if;

  update public.tasks set status = 'fazendo' where id = '00000000-0000-4000-8000-0000000000f1';
  select concluida_em into c from public.tasks where id = '00000000-0000-4000-8000-0000000000f1';
  if c is not null then raise exception 'FALHOU T6: concluida_em ficou % após reabrir', c; end if;
end $$;

-- T8: admin registra ajuste no projeto com o cliente.
do $$
declare r integer; e text; rod integer; n integer;
begin
  r := public.registrar_ajuste_cliente('00000000-0000-4000-8000-0000000000e1');
  select etapa::text, rodada into e, rod from public.projects where id = '00000000-0000-4000-8000-0000000000e1';
  select count(*) into n from public.project_updates
   where project_id = '00000000-0000-4000-8000-0000000000e1'
     and texto = 'Ajuste do cliente: início da rodada 2';
  if r <> 2 or e <> 'estudo_3d' or rod <> 2 or n <> 1 then
    raise exception 'FALHOU T8: retorno %, etapa %, rodada %, % registro(s) no histórico', r, e, rod, n;
  end if;
end $$;

-- T9: segunda chamada no mesmo projeto (agora em estudo_3d): recusada, rodada continua 2.
do $$
declare recusou boolean := false; rod integer;
begin
  begin
    perform public.registrar_ajuste_cliente('00000000-0000-4000-8000-0000000000e1');
  exception when others then recusou := true;
  end;
  select rodada into rod from public.projects where id = '00000000-0000-4000-8000-0000000000e1';
  if not recusou or rod <> 2 then
    raise exception 'FALHOU T9: segunda chamada aceita ou rodada mudou (rodada %)', rod;
  end if;
end $$;

reset role;
