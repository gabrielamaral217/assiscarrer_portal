# Projetos e fila de demandas: desenho

Data: 14/12/2026. Fonte: reunião de Gabriel com a arquiteta que faz o 3D (transcrição) e as duas folhas desenhadas na reunião.

## Por que

Hoje o portal está voltado ao comercial: CRM, Propostas, Analytics, Relatórios e WhatsApp. A Área de trabalho tem projetos com status genérico e um kanban de tarefas, mas não segue o processo do escritório.

As arquitetas recebem demandas pelo WhatsApp ou pessoalmente, às vezes como lista e quase sempre "para ontem". Elas pedem uma fila que já diga o que fazer, com prioridade e prazo, para não depender das sócias ("as meninas") para saber o que vem depois. As meninas precisam ver em que ponto do ciclo cada projeto está.

Sucesso: a arquiteta abre o portal e sabe o que fazer hoje, em ordem. As meninas lançam a demanda uma vez, com prazo, e acompanham sem perguntar.

## O processo (como o escritório trabalha)

1. Medição no local, em papel, arquivada numa pasta física. Briefing da reunião com o cliente, escrito pelas meninas e guardado no Drive, na pasta do cliente.
2. Estudo 3D: a proposta inicial, que precisa conter tudo do briefing.
3. Revisão interna: as meninas sentam com a arquiteta e passam o 3D. Normalmente o projeto inteiro anda junto. Exceção: um ambiente aprovado pode seguir antes.
4. Render: opcional. Com pressa, pulam e usam print da tela.
5. Apresentação de projeto: PDF com imagens, mobiliário, acabamentos e planta. Quem fez o render faz a apresentação.
6. Com o cliente: as meninas enviam o PDF e às vezes apresentam pessoalmente. Se o cliente pede ajuste, chega um briefing de ajuste (no mesmo documento, "revisão de tal data") e o ciclo volta ao passo 2.
7. Executivo: cadernos técnicos (obra, revestimento etc.) feitos a partir do 3D aprovado.
8. Revisão do executivo: interna, normalmente da Flávia. Pode voltar para correção.
9. Entrega do material.

Arquivos 3D e executivo ficam na rede do escritório. Drive guarda briefing e atas.

## Metas

- Menu em dois grupos: **Comercial** e **Projetos**.
- Projeto com etapa do ciclo e número da rodada de ajuste.
- Demanda sempre atribuída a uma arquiteta específica, com tipo, prioridade, data para revisão interna e data para o cliente.
- Fila por pessoa: cada arquiteta vê as suas demandas em ordem; as meninas veem todas.

## Fora do escopo (agora)

- Biblioteca de materiais do render, lista de blocos do 3D virando slides com link da loja, IA para consultar a transcrição do briefing, leitura da medição em papel. Viram demandas próprias depois.
- Integração com WhatsApp para criar demanda.
- Notificações (e-mail, push). A fila é o canal.
- Controle de horas.

## Antimetas

- A arquiteta ter de preencher muita coisa. Ela só muda o status da própria demanda e escreve observações.
- Duas noções de "projeto" no portal.
- Etapas automáticas que se movem sozinhas e ficam erradas. Quem move a etapa são as meninas.

## Abordagens consideradas

- **A. Transformar a Área de trabalho em Projetos (escolhida por Gabriel).** As tabelas `projects` e `tasks` existem, estão vazias, já têm permissões e telas. O status do projeto vira etapa, a tarefa vira demanda. Menor mudança, sem duplicar conceitos.
- B. Criar Projetos do zero ao lado da Área de trabalho. Descartada: duas noções de projeto, sem ganho.
- C. Só a fila, sem etapas. Descartada: as meninas perdem a visão do ciclo e das rodadas.

## O que se constrói

### Menu

O menu lateral passa a ter títulos de grupo:

```
Dashboard
COMERCIAL
  CRM / Leads · Propostas · Analytics · Relatórios · WhatsApp
PROJETOS
  Minha fila (ou "Fila de demandas" para admin/marketing) · Projetos
Google Drive
Administração
```

Um grupo sem nenhum item visível para o papel não mostra o título (a arquiteta não vê "COMERCIAL").

### Projeto

O status genérico (`briefing, em_andamento, revisao, entregue, pausado`) é substituído por **etapa**, nesta ordem:

| etapa | rótulo |
|---|---|
| `medicao_briefing` | Medição e briefing |
| `estudo_3d` | Estudo 3D |
| `revisao_interna` | Revisão interna |
| `render` | Render |
| `apresentacao` | Apresentação |
| `com_cliente` | Com o cliente |
| `executivo` | Executivo |
| `revisao_executivo` | Revisão do executivo |
| `entregue` | Entregue |
| `pausado` | Pausado |

Campos novos no projeto: `rodada` (inteiro, começa em 1) e `caminho_rede` (texto livre, o caminho da pasta na rede do escritório; não é link). Ficam os campos atuais: nome, cliente, descrição, lead, responsável, data de entrega, capa, pasta do Drive.

Na página do projeto, admin/marketing têm um seletor de etapa e o botão **"Cliente pediu ajuste"**: volta a etapa para Estudo 3D, soma 1 na rodada e grava uma atualização automática no histórico ("Ajuste do cliente: início da rodada N"). A etapa aparece como uma trilha com as etapas do ciclo e a atual destacada; Pausado aparece como selo.

A lista de projetos mostra etapa, rodada (quando > 1), cliente e data de entrega, com filtro por etapa.

### Demanda

A tarefa vira demanda. Campos:

- projeto (obrigatório)
- tipo: `estudo_3d`, `render`, `apresentacao`, `executivo`, `ajuste`, `outro`
- título e descrição (o que fazer; pode colar a lista que veio no WhatsApp)
- arquiteta responsável (obrigatória; qualquer perfil ativo, normalmente papel arquiteta)
- prioridade: `urgente`, `alta`, `normal`
- data para revisão interna (opcional)
- data para o cliente (opcional)
- status: `a_fazer`, `fazendo`, `em_revisao`, `concluida`
- observação da arquiteta (texto)

Quem faz o quê:

- **Admin e marketing** criam, editam, reatribuem e excluem demandas.
- **A arquiteta responsável** só muda o status da própria demanda (`a_fazer → fazendo → em_revisao`) e escreve a observação. Ela não cria demanda nem mexe em prazo ou prioridade.
- **Revisão:** com a demanda em `em_revisao`, admin/marketing dão **OK** (vai para `concluida`) ou **devolvem** (volta para `fazendo`, com um motivo que fica na observação).

### Fila

Rota própria. Para a arquiteta abre na própria fila; para admin/marketing abre com todas e um filtro por arquiteta. A arquiteta também pode trocar para ver a fila da colega, só leitura.

Ordem: demandas abertas primeiro (`fazendo`, `a_fazer`, `em_revisao`), por prioridade (urgente, alta, normal) e depois pela data mais próxima entre revisão interna e cliente; sem data vai para o fim. Concluídas ficam numa seção recolhida, últimas 30 dias.

Cada linha mostra: projeto, tipo, título, prioridade, as duas datas (vermelho se passou e não está concluída), status e um botão para o próximo passo de status. O formato segue o rascunho da folha:

```
Projeto           Tipo     O quê                  Rev. interna   Cliente   Status
Apto Silva        Render   Sala + quartos          16/12          18/12     Fazendo   [Enviar p/ revisão]
Casa Moura        Ajuste   Rodada 2: cozinha       17/12          —         A fazer   [Começar]
```

Na página do projeto aparece a lista de demandas daquele projeto, no lugar do kanban atual.

### Dashboard

"Projetos ativos" passa a contar projetos fora de Entregue e Pausado. A arquiteta passa a ver um cartão "Minhas demandas abertas" com a contagem e as atrasadas.

## Restrições

- Mesmo molde do portal: SPA TanStack Start no GitHub Pages, Supabase com RLS, migração nova em `supabase/migrations/` (não editar a inicial). Sem Edge Function nova.
- As tabelas estão vazias em produção, então a migração pode trocar tipos sem conversão de dados. Mesmo assim ela deve funcionar se houver linhas (mapear `briefing → medicao_briefing`, `em_andamento → estudo_3d`, `revisao → revisao_interna`, `entregue → entregue`, `pausado → pausado`; tarefas existentes viram tipo `outro`, prioridade `normal`, e `concluido → concluida`).
- A regra "arquiteta só mexe no status e na observação da própria demanda" é imposta no banco (RLS e/ou trigger), não só na tela.
- Arquivos `.sql` em UTF-8.
- Textos da tela em português, como o resto do portal.

## Botão "Cliente pediu ajuste" (decisão de Gabriel)

Habilitado nas etapas `com_cliente`, `executivo`, `revisao_executivo` e `entregue`. Desabilitado nas anteriores e em `pausado`. A regra vale também no banco: a função que faz o ajuste (troca de etapa + rodada + atualização no histórico, numa só operação) recusa as outras etapas.

## Decisões tomadas na revisão do desenho (chamadas minhas, Gabriel pode corrigir)

- **Ordem da fila:** uma só lista de abertas (`a_fazer` e `fazendo` juntas), ordenada por prioridade e depois pela data mais cedo entre revisão interna e cliente. Data vencida é mais cedo, então sobe sozinha. Sem data vai para o fim da sua prioridade. `em_revisao` fica numa seção própria, "Aguardando revisão", logo abaixo. Concluídas recolhidas, pelos últimos 30 dias da data de conclusão (campo `concluida_em`, gravado ao concluir).
- **Status pela arquiteta:** ela avança (`a_fazer → fazendo → em_revisao`) e pode voltar um passo (`fazendo → a_fazer`, `em_revisao → fazendo` enquanto ninguém revisou). Não conclui. A observação pode ser editada em qualquer status menos `concluida`.
- **Admin e marketing:** fazem tudo, inclusive concluir uma demanda que esteja no nome deles. Sem regra de quem revisa quem.
- **Migração com linhas existentes:** tarefas sem projeto ou sem responsável são apagadas (as tabelas estão vazias em produção); `prazo` vira data para o cliente. Depois disso projeto e responsável passam a ser obrigatórios.

## O que fica para quem constrói

- Nomes de rotas e arquivos (sugestão: `/projetos`, `/projetos/$id`, `/fila`), ícones, cores das etapas e prioridades.
- Manter o nome `tasks` na tabela ou renomear para `demandas`, desde que o código fique coerente.
- Se o histórico de atualizações com imagens continua na página do projeto (deve continuar; só o kanban sai).
- Testes: ordenação da fila, matriz de acesso com o grupo de menu, mapa de próxima ação de status, regra do botão de ajuste.
