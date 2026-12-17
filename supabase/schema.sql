-- ============================================================
-- Área restrita (usuários e permissões, Controle de ART, financeiro, demandas, finanças das empresas e
-- finanças pessoais) – estrutura do banco (Supabase)
-- Cole tudo no SQL Editor do Supabase e clique em "Run". Pode rodar de novo depois de
-- atualizações: o script só cria ou ajusta o que falta e não apaga dados.
-- ============================================================

-- ARTs cadastradas
create table if not exists public.arts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid default auth.uid() references auth.users (id) on delete set null,
  numero          text not null,
  crea            text not null default 'MG' check (crea in ('MG', 'RJ', 'SP', 'Outro')),
  tipo            text,
  forma           text,
  contratante     text,
  contratante_doc text,
  proprietario    text,
  local           text,
  endereco        text,
  contrato        text,
  valor           numeric(14, 2),
  taxa            numeric(10, 2),
  celebrado       date,
  inicio          date,
  fim             date,
  registrada      date,
  atividades      jsonb not null default '[]'::jsonb,
  tos             text[] not null default '{}',
  observacao      text,
  chave           text,
  tipo_servico    text check (tipo_servico in ('pontual', 'continuo')),
  baixa_data      date,
  baixa_motivo    text check (baixa_motivo in ('conclusao', 'interrupcao')),
  anterior_id     uuid references public.arts (id) on delete set null,
  pdf_path        text,
  notas           text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index if not exists arts_fim_idx on public.arts (user_id, fim) where baixa_data is null;

-- Alertas: um registro por ART e marco (30 dias, 7 dias, no dia, semanas de atraso)
create table if not exists public.alertas (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid default auth.uid() references auth.users (id) on delete set null,
  art_id           uuid not null references public.arts (id) on delete cascade,
  marco            text not null,
  mensagem         text not null,
  criado_em        timestamptz not null default now(),
  lido_em          timestamptz,
  email_enviado_em timestamptz,
  unique (art_id, marco)
);

-- Demandas: solicitações de clientes, propostas e andamento dos serviços
create table if not exists public.demandas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid default auth.uid() references auth.users (id) on delete set null,
  titulo        text not null,
  cliente       text,
  contato       text,
  email         text,
  telefone      text,
  cidade        text,
  uf            text,
  servico       text,
  origem        text not null default 'site' check (origem in ('site', 'whatsapp', 'email', 'telefone', 'indicacao', 'outro')),
  etapa         text not null default 'recebida' check (etapa in ('recebida', 'proposta', 'aprovada', 'execucao', 'concluida', 'perdida')),
  valor         numeric(14, 2),
  recebida_em   date not null default current_date,
  proposta_em   date,
  aprovada_em   date,
  concluida_em  date,
  prazo         date,
  art_id        uuid references public.arts (id) on delete set null,
  observacao    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists demandas_etapa_idx on public.demandas (user_id, etapa);

-- Lançamentos financeiros: receitas e despesas
create table if not exists public.lancamentos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid default auth.uid() references auth.users (id) on delete set null,
  tipo          text not null check (tipo in ('receita', 'despesa')),
  descricao     text not null,
  categoria     text,
  cliente       text,
  valor         numeric(14, 2) not null check (valor >= 0),
  competencia   date not null default current_date,
  vencimento    date,
  pago_em       date,
  forma         text,
  art_id        uuid references public.arts (id) on delete set null,
  demanda_id    uuid references public.demandas (id) on delete set null,
  observacao    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists lancamentos_data_idx on public.lancamentos (user_id, tipo, pago_em);

-- Os dados de engenharia são compartilhados por quem tem permissão no módulo. O user_id indica só quem
-- criou o registro; apagar a conta de alguém não apaga o que essa pessoa lançou.
-- (Ajusta bancos criados com a versão anterior deste arquivo, em que cada usuário tinha os próprios dados.)
do $$
declare
  t text;
begin
  foreach t in array array['arts', 'alertas', 'demandas', 'lancamentos'] loop
    execute format('alter table public.%I alter column user_id drop not null', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_user_id_fkey');
    execute format('alter table public.%I add constraint %I foreign key (user_id) references auth.users (id) on delete set null', t, t || '_user_id_fkey');
  end loop;
end $$;

-- Cada ART aparece uma vez só, qualquer que seja o usuário que a importou
alter table public.arts drop constraint if exists arts_user_id_numero_key;
create unique index if not exists arts_numero_key on public.arts (numero);

-- Ação planejada para a ART vencida ou perto de vencer: dar baixa, emitir ART substituta, complementar ou nova, ou
-- arquivar (encerrada aqui sem outra ART que a continue; arquivada_em guarda o dia)
alter table public.arts add column if not exists acao text;
alter table public.arts drop constraint if exists arts_acao_check;
alter table public.arts add constraint arts_acao_check check (acao is null or acao in ('baixa', 'substituta', 'complementar', 'nova', 'arquivada'));
alter table public.arts add column if not exists arquivada_em date;
-- Taxa da ART já paga (pela empresa, pelo caixa das empresas ou por você): sem reembolso pendente
alter table public.arts add column if not exists taxa_paga boolean default false;
-- Baixa por substituição: a ART foi substituída por outra, que fica vinculada a ela (anterior_id)
alter table public.arts drop constraint if exists arts_baixa_motivo_check;
alter table public.arts add constraint arts_baixa_motivo_check check (baixa_motivo in ('conclusao', 'interrupcao', 'substituicao'));

-- ------------------------------------------------------------
-- Usuários: perfil de acesso e histórico
-- ------------------------------------------------------------
-- Um perfil por pessoa. O administrador cadastra pelo site (nome, e-mail, perfil e módulos) e cria
-- o acesso (e-mail e senha) no Supabase; no primeiro login, o perfil se liga à conta pelo e-mail.
--   papel:    adm (acesso total) · pessoal (família e pessoas próximas) · cliente
--   modulos:  módulos liberados para pessoal e cliente (o administrador acessa todos)
--   situacao: ativo · inativo (bloqueado) · pendente (conta criada sem cadastro, aguardando liberação)
create table if not exists public.perfis (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid unique references auth.users (id) on delete set null,
  email           text not null,
  nome            text,
  papel           text not null default 'cliente' check (papel in ('adm', 'pessoal', 'cliente')),
  modulos         text[] not null default '{}',
  situacao        text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'pendente')),
  link_financas   text check (link_financas is null or link_financas ~ '^https://'),
  observacao      text,
  primeiro_acesso timestamptz,
  ultimo_acesso   timestamptz,
  visita_anterior timestamptz,
  acessos         integer not null default 0,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create unique index if not exists perfis_email_key on public.perfis (email);

-- Finanças em casal: as duas pessoas veem e alteram as finanças pessoais uma da outra. O vínculo vale nos dois
-- sentidos (perfis_casal) e o administrador liga e desliga em Usuários e permissões.
alter table public.perfis add column if not exists casal_com uuid references public.perfis (id) on delete set null;
alter table public.perfis drop constraint if exists perfis_casal_check;
alter table public.perfis add constraint perfis_casal_check check (casal_com is null or casal_com <> id);

-- Módulos que podem ser liberados (refeito a cada versão, para incluir os módulos novos)
alter table public.perfis drop constraint if exists perfis_modulos_check;
alter table public.perfis add constraint perfis_modulos_check
  check (modulos <@ array['art', 'financeiro', 'demandas', 'financas', 'empresas', 'pedidos', 'arquivos', 'veiculos', 'projetos']::text[]);

-- Tarefas pendentes que a pessoa recebe (janela ao entrar e avisos que abrem sozinhos nas páginas), escolhidas em
-- Usuários e permissões → Tarefas pendentes. Vazio (null): todas as dos módulos liberados.
alter table public.perfis add column if not exists tarefas text[];
alter table public.perfis drop constraint if exists perfis_tarefas_check;
alter table public.perfis add constraint perfis_tarefas_check
  check (tarefas is null or tarefas <@ array['classificar', 'apagar', 'arts', 'demandas', 'caixa', 'caixinhas', 'veiculos']::text[]);

-- Histórico de acessos: página aberta, data e hora e tipo de aparelho (guarda 180 dias)
create table if not exists public.acessos (
  id          bigint generated always as identity primary key,
  perfil_id   uuid not null references public.perfis (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,
  pagina      text,
  dispositivo text,
  em          timestamptz not null default now()
);

create index if not exists acessos_perfil_em_idx on public.acessos (perfil_id, em desc);
create index if not exists acessos_em_idx on public.acessos (em desc);

-- Finanças pessoais: o painel do projeto Financeiro de cada pessoa (gastos, cartão e faturas,
-- investimentos), importado do arquivo do painel. Separado do controle financeiro da engenharia.
--   modo: completo (todas as abas) · faturas (só o cartão e as faturas da pessoa)
create table if not exists public.financas (
  id             uuid primary key default gen_random_uuid(),
  perfil_id      uuid not null unique references public.perfis (id) on delete cascade,
  modo           text not null default 'completo' check (modo in ('completo', 'faturas')),
  dados          jsonb not null,
  investimentos  jsonb,
  arquivo        text,
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id) on delete set null
);

-- Gastos lançados pelo site em Finanças pessoais. Somam com os do projeto Financeiro no painel;
-- os de cartão entram na fatura (parcelados, uma parcela por fatura).
create table if not exists public.financas_gastos (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null references public.perfis (id) on delete cascade,
  data        date not null default current_date,
  descricao   text not null check (length(trim(descricao)) > 0),
  valor       numeric(12, 2) not null check (valor > 0),
  forma       text not null check (forma in ('cartao', 'pix', 'debito', 'dinheiro', 'outro')),
  parcelas    integer not null default 1 check (parcelas between 1 and 48),
  categoria   text,
  essencial   boolean,
  observacao  text,
  criado_em   timestamptz not null default now(),
  criado_por  uuid default auth.uid() references auth.users (id) on delete set null
);

create index if not exists financas_gastos_perfil_data_idx on public.financas_gastos (perfil_id, data);

-- Subcategoria e conta do gasto. Conta (de quem é o dinheiro): pessoal de quem é o painel (padrão), "casal"
-- (compartilhado do casal), engenharia (trabalho autônomo), uma empresa ("empresa:" e o id), a outra pessoa do
-- casal ("pessoa:" e o id do perfil) ou empresas unidas numa conta só ("grupo:" e o id, nas preferências)
alter table public.financas_gastos add column if not exists subcategoria text;
alter table public.financas_gastos add column if not exists conta text
  check (conta is null or conta ~ '^(pessoal|casal|engenharia|(empresa|pessoa|grupo):[0-9a-f-]{36})$');

-- Pagamento recorrente que este gasto paga (id do recorrente nas preferências ou "p:" e o nome do fixo do projeto)
alter table public.financas_gastos add column if not exists recorrente text check (recorrente is null or length(recorrente) between 1 and 120);

-- Entradas lançadas pelo site em Finanças pessoais: o salário (holerite, com o bruto e os descontos) e outros
-- recebimentos. Somam com as receitas do projeto Financeiro no mês em que entraram (data).
create table if not exists public.financas_entradas (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null references public.perfis (id) on delete cascade,
  data        date not null default current_date,
  tipo        text not null check (tipo in ('salario', 'outro')),
  descricao   text not null check (length(trim(descricao)) > 0),
  bruto       numeric(12, 2) check (bruto is null or bruto >= 0),
  -- [{ "nome": "INSS", "valor": 988.07 }, ...]
  descontos   jsonb not null default '[]'::jsonb check (jsonb_typeof(descontos) = 'array'),
  liquido     numeric(12, 2) not null check (liquido > 0),
  conta       text check (conta is null or conta ~ '^(pessoal|casal|engenharia|(empresa|pessoa|grupo):[0-9a-f-]{36})$'),
  observacao  text,
  criado_em   timestamptz not null default now(),
  criado_por  uuid default auth.uid() references auth.users (id) on delete set null
);

create index if not exists financas_entradas_perfil_data_idx on public.financas_entradas (perfil_id, data);

-- Como é o recebimento (para o fluxo de caixa e a previsão):
--   depois: trabalha o mês e recebe depois (ex.: salário até o dia 10 do mês seguinte)
--   antes: recebe no começo e usa no mês (ex.: ticket alimentação)
--   avulso: recebimento sem mês de trabalho
-- referencia: mês de trabalho a que a entrada se refere (AAAA-MM). repete: entra na previsão dos meses seguintes.
alter table public.financas_entradas add column if not exists recebimento text check (recebimento in ('depois', 'antes', 'avulso'));
alter table public.financas_entradas add column if not exists referencia text check (referencia ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');
alter table public.financas_entradas add column if not exists repete boolean not null default false;

-- Empresas com que há movimento financeiro: onde você trabalha ou que pagam as ARTs que você tira.
-- Os nomes ficam só aqui no banco (o código do site é público).
create table if not exists public.empresas (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (length(trim(nome)) > 0),
  observacao text,
  ordem      integer not null default 0,
  criado_em  timestamptz not null default now(),
  criado_por uuid default auth.uid() references auth.users (id) on delete set null
);

create unique index if not exists empresas_nome_key on public.empresas (lower(trim(nome)));

-- ART tirada para uma empresa (que paga a taxa) ou para um cliente particular
alter table public.arts add column if not exists vinculo text check (vinculo in ('empresa', 'particular'));
alter table public.arts add column if not exists empresa_id uuid references public.empresas (id) on delete set null;

-- Lançamento com empresa fica na página da empresa; sem empresa, é da engenharia (Controle financeiro).
-- Empresa com lançamentos não pode ser apagada (os lançamentos passariam para a engenharia).
alter table public.lancamentos add column if not exists empresa_id uuid references public.empresas (id) on delete restrict;
create index if not exists lancamentos_empresa_idx on public.lancamentos (empresa_id);

-- Preferências de cada pessoa nas finanças: lista de categorias e subcategorias (com o padrão essencial
-- ou não) e o plano da lista de desejos (quanto guardar por mês)
create table if not exists public.financas_preferencias (
  perfil_id     uuid primary key references public.perfis (id) on delete cascade,
  categorias    jsonb not null default '{}'::jsonb,
  plano         jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

-- Contas do painel (Cadastros): empresas unidas numa conta só ({ "grupos": [{ "id", "nome", "empresas": [ids] }] })
-- e as contas escondidas nos formulários ({ "ocultas": [ids] })
alter table public.financas_preferencias add column if not exists contas jsonb not null default '{}'::jsonb;

-- Fluxo de caixa: saldo da conta informado no início de um mês ({ "saldos": { "2026-10": 1234.56 } }); os meses
-- seguintes continuam a partir dele. Também guarda (sem mudar a tabela) os gastos do site ainda a pagar
-- ("aPagar": [id]), os fixos do projeto tirados ou trocados por um recorrente do site ("fixosOcultos": ["p:<nome>"])
-- e as previsões do mês ("metas": { "investimento_mensal", "investimento_nome", "cartao_mensal" }).
alter table public.financas_preferencias add column if not exists caixa jsonb not null default '{}'::jsonb;

-- Pagamentos recorrentes lançados no site: [{ "id", "nome", "valor", "dia", "forma", "categoria", "subcategoria",
-- "conta", "inicio": "AAAA-MM", "ativo" }]. Cada mês ficam pendentes até o pagamento ser marcado (vira um gasto
-- lançado com o id do recorrente em financas_gastos.recorrente)
alter table public.financas_preferencias add column if not exists recorrentes jsonb not null default '[]'::jsonb
  check (jsonb_typeof(recorrentes) = 'array');

-- Investimentos individuais de cada pessoa (aba Investimentos): [{ "id", "nome", "tipo", "instituicao", "indexador",
-- "taxa", "vencimento", "conta", "meses": { "AAAA-MM": { "data", "saldo", "aplicado", "resgatado", "rendeu" } } }].
-- O saldo de cada mês vem da atualização dos saldos; o rendimento do mês é o informado ou a diferença dos saldos
alter table public.financas_preferencias add column if not exists investimentos jsonb not null default '[]'::jsonb
  check (jsonb_typeof(investimentos) = 'array');

-- Classificação feita no site para os lançamentos que vêm do projeto Financeiro (gastos do dia a dia e
-- lançamentos das faturas): categoria, subcategoria, essencial, conta e um complemento de texto.
-- A chave identifica o lançamento (data, valor e descrição) e continua valendo depois de cada importação.
create table if not exists public.financas_ajustes (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  chave         text not null check (length(chave) between 3 and 400),
  categoria     text,
  subcategoria  text,
  essencial     boolean,
  complemento   text,
  conta         text check (conta is null or conta ~ '^(pessoal|casal|engenharia|(empresa|pessoa|grupo):[0-9a-f-]{36})$'),
  atualizado_em timestamptz not null default now(),
  unique (perfil_id, chave)
);

-- Bancos criados antes das contas do casal e das empresas unidas: a regra da conta passa a aceitar os valores novos
do $$
declare t text;
begin
  foreach t in array array['financas_gastos', 'financas_entradas', 'financas_ajustes'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_conta_check');
    execute format('alter table public.%I add constraint %I check (conta is null or conta ~ %L)', t, t || '_conta_check',
      '^(pessoal|casal|engenharia|(empresa|pessoa|grupo):[0-9a-f-]{36})$');
  end loop;
end $$;

-- Lista de desejos de compra.
--   quem: eu (quem cadastrou compra) · outra (a pessoa de outra_id compra) · conjunto (os dois; parte = % de quem cadastrou)
--   O item aparece também para a pessoa de outra_id.
create table if not exists public.financas_desejos (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  nome          text not null check (length(trim(nome)) > 0),
  valor         numeric(12, 2) not null check (valor > 0),
  prioridade    smallint not null default 3 check (prioridade between 1 and 5),
  quem          text not null default 'eu' check (quem in ('eu', 'outra', 'conjunto')),
  outra_id      uuid references public.perfis (id) on delete set null,
  parte         numeric(5, 2) not null default 50 check (parte between 0 and 100),
  forma         text not null default 'avista' check (forma in ('avista', 'parcelado')),
  parcelas      integer not null default 1 check (parcelas between 1 and 48),
  quando        date,
  guardado      numeric(12, 2) not null default 0 check (guardado >= 0),
  categoria     text,
  link          text check (link is null or link ~ '^https://'),
  observacao    text,
  situacao      text not null default 'desejo' check (situacao in ('desejo', 'comprado', 'desistiu')),
  comprado_em   date,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  criado_por    uuid default auth.uid() references auth.users (id) on delete set null
);

create index if not exists financas_desejos_perfil_idx on public.financas_desejos (perfil_id);
create index if not exists financas_desejos_outra_idx on public.financas_desejos (outra_id);

-- ------------------------------------------------------------
-- Funções e gatilhos
-- ------------------------------------------------------------
-- Atualiza "atualizado_em" a cada alteração
create or replace function public.tocar_atualizado_em() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists arts_atualizado_em on public.arts;
create trigger arts_atualizado_em before update on public.arts
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists demandas_atualizado_em on public.demandas;
create trigger demandas_atualizado_em before update on public.demandas
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists lancamentos_atualizado_em on public.lancamentos;
create trigger lancamentos_atualizado_em before update on public.lancamentos
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists perfis_atualizado_em on public.perfis;
create trigger perfis_atualizado_em before update on public.perfis
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists financas_atualizado_em on public.financas;
create trigger financas_atualizado_em before update on public.financas
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists financas_preferencias_atualizado_em on public.financas_preferencias;
create trigger financas_preferencias_atualizado_em before update on public.financas_preferencias
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists financas_ajustes_atualizado_em on public.financas_ajustes;
create trigger financas_ajustes_atualizado_em before update on public.financas_ajustes
  for each row execute function public.tocar_atualizado_em();

drop trigger if exists financas_desejos_atualizado_em on public.financas_desejos;
create trigger financas_desejos_atualizado_em before update on public.financas_desejos
  for each row execute function public.tocar_atualizado_em();

-- E-mail sempre em minúsculas; cliente nunca fica com módulo profissional
create or replace function public.perfis_normalizar() returns trigger
language plpgsql as $$
begin
  new.email := lower(trim(new.email));
  new.nome := nullif(trim(new.nome), '');
  new.link_financas := nullif(trim(new.link_financas), '');
  if new.papel = 'cliente' then
    new.modulos := array(select m from unnest(new.modulos) as m where m not in ('art', 'financeiro', 'demandas', 'empresas'));
  end if;
  return new;
end $$;

drop trigger if exists perfis_normalizar on public.perfis;
create trigger perfis_normalizar before insert or update on public.perfis
  for each row execute function public.perfis_normalizar();

-- Sempre sobra pelo menos um administrador ativo
create or replace function public.proteger_ultimo_adm() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.papel = 'adm' and old.situacao = 'ativo'
     and (tg_op = 'DELETE' or new.papel <> 'adm' or new.situacao <> 'ativo')
     and not exists (select 1 from public.perfis where papel = 'adm' and situacao = 'ativo' and id <> old.id) then
    raise exception 'É preciso manter pelo menos um administrador ativo.';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists perfis_ultimo_adm on public.perfis;
create trigger perfis_ultimo_adm before update or delete on public.perfis
  for each row execute function public.proteger_ultimo_adm();

-- Quem está logado é administrador ativo?
create or replace function public.eh_adm() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis
    where user_id = auth.uid() and papel = 'adm' and situacao = 'ativo'
  );
$$;

-- Permissão de módulo: o administrador acessa tudo; pessoal e cliente, os módulos liberados no cadastro.
-- Os módulos profissionais (ART, financeiro, demandas e finanças das empresas) nunca ficam abertos para clientes.
create or replace function public.pode(p_modulo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis
    where user_id = auth.uid() and situacao = 'ativo'
      and (papel = 'adm'
        or (p_modulo = any (modulos)
          and not (papel = 'cliente' and p_modulo in ('art', 'financeiro', 'demandas', 'empresas', 'projetos'))))
  );
$$;

-- Pessoas que usam as finanças pessoais (para dividir desejos de compra): só o primeiro nome,
-- e só para quem também usa as finanças (administrador ou perfil pessoal)
create or replace function public.pessoas_financas() returns table (id uuid, nome text)
language sql stable security definer set search_path = '' as $$
  select p.id, coalesce(nullif(split_part(p.nome, ' ', 1), ''), split_part(p.email, '@', 1))
  from public.perfis p
  where p.situacao = 'ativo'
    and (p.papel = 'adm' or (p.papel = 'pessoal' and 'financas' = any (p.modulos)))
    and exists (
      select 1 from public.perfis eu
      where eu.user_id = auth.uid() and eu.situacao = 'ativo'
        and (eu.papel = 'adm' or (eu.papel = 'pessoal' and 'financas' = any (eu.modulos)))
    )
  order by 2;
$$;

-- Mantém o casal nos dois sentidos: ao formar um par, a outra pessoa aponta de volta (e desfaz o par anterior
-- de cada um); ao desfazer, a outra pessoa também deixa de apontar
create or replace function public.perfis_casal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;
  if tg_op = 'UPDATE' and old.casal_com is not null and old.casal_com is distinct from new.casal_com then
    update public.perfis set casal_com = null where id = old.casal_com and casal_com = new.id;
  end if;
  if new.casal_com is not null then
    update public.perfis set casal_com = null where casal_com = new.casal_com and id <> new.id;
    update public.perfis set casal_com = new.id where id = new.casal_com and casal_com is distinct from new.id;
  end if;
  return null;
end $$;

drop trigger if exists perfis_casal on public.perfis;
create trigger perfis_casal after insert or update of casal_com on public.perfis
  for each row execute function public.perfis_casal();

-- Quem pode ver e alterar as finanças pessoais de um perfil: o administrador, a própria pessoa (com o módulo)
-- e quem forma casal com ela nas finanças (as duas ativas, o vínculo nos dois sentidos)
create or replace function public.financas_acesso(alvo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_adm() or (public.pode('financas') and exists (
    select 1 from public.perfis eu
    where eu.user_id = auth.uid() and eu.situacao = 'ativo'
      and (eu.id = alvo
        or (eu.papel = 'pessoal' and eu.casal_com = alvo
          and exists (select 1 from public.perfis par where par.id = alvo and par.casal_com = eu.id and par.situacao = 'ativo')))
  ));
$$;

-- O mesmo para a pasta dos PDFs das finanças (o nome da pasta é o id do perfil)
create or replace function public.financas_acesso_pasta(pasta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when pasta ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then public.financas_acesso(pasta::uuid) else false end;
$$;

-- Chamada a cada página aberta: liga a conta ao cadastro, registra o acesso e devolve o perfil.
-- Na primeira vez (banco sem administrador), quem entra vira o administrador.
create or replace function public.registrar_acesso(p_pagina text default null, p_dispositivo text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_email  text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_perfil public.perfis%rowtype;
  v_tem_adm boolean;
begin
  if v_uid is null then
    return null;
  end if;

  select * into v_perfil from public.perfis where user_id = v_uid;

  -- Cadastro feito antes no site: liga pelo e-mail no primeiro acesso
  if v_perfil.id is null and v_email <> '' then
    update public.perfis set user_id = v_uid
    where email = v_email and user_id is null
    returning * into v_perfil;
  end if;

  -- Cliente que aceitou o convite enviado depois do formulário do site (ou pelo botão da demanda): o e-mail dele
  -- está num pedido do site ou numa demanda, então o acesso já nasce liberado, só com o acompanhamento e os arquivos
  if v_perfil.id is null and v_email <> '' and exists (select 1 from public.perfis where papel = 'adm' and situacao = 'ativo')
     and (exists (select 1 from public.demandas where lower(email) = v_email)
          or exists (select 1 from public.contatos where email = v_email)
          or exists (select 1 from public.clientes where v_email = any (emails))) then
    insert into public.perfis (user_id, email, nome, papel, modulos, situacao, observacao)
    values (v_uid, v_email,
      coalesce(nullif(auth.jwt() -> 'user_metadata' ->> 'nome', ''),
               (select nome from public.contatos where email = v_email order by criado_em desc limit 1),
               (select nome from public.clientes where v_email = any (emails) limit 1)),
      'cliente', array['pedidos', 'arquivos'], 'ativo', 'Conta criada pelo convite do acompanhamento de pedidos.')
    on conflict do nothing
    returning * into v_perfil;
  end if;

  -- Conta criada no Supabase sem cadastro no site
  if v_perfil.id is null then
    v_tem_adm := exists (select 1 from public.perfis where papel = 'adm' and situacao = 'ativo');
    insert into public.perfis (user_id, email, papel, situacao, observacao)
    values (
      v_uid, v_email,
      case when v_tem_adm then 'cliente' else 'adm' end,
      case when v_tem_adm then 'pendente' else 'ativo' end,
      case when v_tem_adm then 'Conta criada sem cadastro no site: defina o perfil e libere o acesso.' end
    )
    on conflict do nothing
    returning * into v_perfil;
    if v_perfil.id is null then
      select * into v_perfil from public.perfis where user_id = v_uid; -- criado agora por outra aba
    end if;
  end if;

  if v_perfil.id is null then
    return null;
  end if;

  if v_perfil.situacao = 'ativo' then
    -- Nova visita depois de 30 minutos parado: conta um acesso e guarda o fim da visita anterior
    update public.perfis
       set acessos = acessos + case when ultimo_acesso is null or ultimo_acesso < now() - interval '30 minutes' then 1 else 0 end,
           visita_anterior = case when ultimo_acesso is null or ultimo_acesso < now() - interval '30 minutes' then ultimo_acesso else visita_anterior end,
           primeiro_acesso = coalesce(primeiro_acesso, now()),
           ultimo_acesso = now()
     where id = v_perfil.id
    returning * into v_perfil;

    -- Histórico: a mesma página reaberta em menos de 5 minutos não repete
    if not exists (
      select 1 from public.acessos
      where perfil_id = v_perfil.id and pagina is not distinct from left(p_pagina, 60) and em > now() - interval '5 minutes'
    ) then
      insert into public.acessos (perfil_id, user_id, pagina, dispositivo)
      values (v_perfil.id, v_uid, left(p_pagina, 60), left(p_dispositivo, 60));
    end if;
    delete from public.acessos where perfil_id = v_perfil.id and em < now() - interval '180 days';
  end if;

  return to_jsonb(v_perfil);
end $$;

-- O próprio usuário só altera o nome (perfil, módulos e situação ficam com o administrador)
create or replace function public.atualizar_meu_nome(p_nome text) returns void
language sql security definer set search_path = '' as $$
  update public.perfis set nome = left(p_nome, 80) where user_id = auth.uid();
$$;

revoke all on function public.eh_adm() from public, anon;
revoke all on function public.pode(text) from public, anon;
revoke all on function public.registrar_acesso(text, text) from public, anon;
revoke all on function public.atualizar_meu_nome(text) from public, anon;
revoke all on function public.pessoas_financas() from public, anon;
revoke all on function public.financas_acesso(uuid), public.financas_acesso_pasta(text) from public, anon;
grant execute on function public.eh_adm(), public.pode(text), public.registrar_acesso(text, text),
  public.atualizar_meu_nome(text), public.pessoas_financas(), public.financas_acesso(uuid), public.financas_acesso_pasta(text)
  to authenticated, service_role;

-- ------------------------------------------------------------
-- Segurança: só entra quem tem perfil ativo, e cada módulo só abre para quem tem permissão
-- ------------------------------------------------------------
alter table public.arts enable row level security;
alter table public.alertas enable row level security;
alter table public.demandas enable row level security;
alter table public.lancamentos enable row level security;
alter table public.perfis enable row level security;
alter table public.acessos enable row level security;
alter table public.financas enable row level security;
alter table public.financas_gastos enable row level security;
alter table public.financas_entradas enable row level security;
alter table public.empresas enable row level security;
alter table public.financas_preferencias enable row level security;
alter table public.financas_ajustes enable row level security;
alter table public.financas_desejos enable row level security;

-- Acesso pela API, mesmo em projetos criados sem expor tabelas novas
-- automaticamente. As políticas abaixo continuam decidindo quais linhas cada um vê.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete
  on public.arts, public.alertas, public.demandas, public.lancamentos, public.perfis, public.financas, public.financas_gastos,
     public.financas_entradas, public.empresas, public.financas_preferencias, public.financas_ajustes, public.financas_desejos
  to authenticated, service_role;
grant select on public.acessos to authenticated;
grant select, insert, update, delete on public.acessos to service_role;

-- Políticas da versão anterior (cada usuário com os próprios dados)
drop policy if exists "arts do proprio usuario" on public.arts;
drop policy if exists "alertas do proprio usuario" on public.alertas;
drop policy if exists "demandas do proprio usuario" on public.demandas;
drop policy if exists "lancamentos do proprio usuario" on public.lancamentos;

drop policy if exists "arts com permissao" on public.arts;
create policy "arts com permissao" on public.arts
  for all to authenticated
  using ((select public.pode('art')))
  with check ((select public.pode('art')));

drop policy if exists "alertas com permissao" on public.alertas;
create policy "alertas com permissao" on public.alertas
  for all to authenticated
  using ((select public.pode('art')))
  with check ((select public.pode('art')));

drop policy if exists "demandas com permissao" on public.demandas;
create policy "demandas com permissao" on public.demandas
  for all to authenticated
  using ((select public.pode('demandas')))
  with check ((select public.pode('demandas')));

-- Lançamentos da engenharia (sem empresa) com o módulo financeiro; os de uma empresa, com o módulo das empresas
drop policy if exists "lancamentos com permissao" on public.lancamentos;
create policy "lancamentos com permissao" on public.lancamentos
  for all to authenticated
  using (case when empresa_id is null then (select public.pode('financeiro')) else (select public.pode('empresas')) end)
  with check (case when empresa_id is null then (select public.pode('financeiro')) else (select public.pode('empresas')) end);

-- Empresas: quem cuida das finanças das empresas cadastra; ART e financeiro leem os nomes para classificar
drop policy if exists "empresas - ler" on public.empresas;
create policy "empresas - ler" on public.empresas
  for select to authenticated
  using ((select public.pode('empresas')) or (select public.pode('art')) or (select public.pode('financeiro')));

drop policy if exists "empresas - alterar" on public.empresas;
create policy "empresas - alterar" on public.empresas
  for all to authenticated
  using ((select public.pode('empresas')))
  with check ((select public.pode('empresas')));

-- Perfis: cada um lê o próprio; o administrador lê e altera todos
drop policy if exists "perfis - ler" on public.perfis;
create policy "perfis - ler" on public.perfis
  for select to authenticated
  using (user_id = auth.uid() or (select public.eh_adm()));

drop policy if exists "perfis - cadastrar" on public.perfis;
create policy "perfis - cadastrar" on public.perfis
  for insert to authenticated
  with check ((select public.eh_adm()));

drop policy if exists "perfis - alterar" on public.perfis;
create policy "perfis - alterar" on public.perfis
  for update to authenticated
  using ((select public.eh_adm()))
  with check ((select public.eh_adm()));

drop policy if exists "perfis - excluir" on public.perfis;
create policy "perfis - excluir" on public.perfis
  for delete to authenticated
  using ((select public.eh_adm()));

-- Finanças pessoais: cada pessoa vê e atualiza o próprio painel (com a permissão do módulo);
-- o administrador atualiza o painel de quem ele cuida (ex.: as faturas de alguém da família) e quem forma casal nas
-- finanças vê e altera o painel do outro. O mesmo vale para gastos, entradas, preferências e classificação.
drop policy if exists "financas do proprio perfil" on public.financas;
create policy "financas do proprio perfil" on public.financas
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

drop policy if exists "gastos do proprio perfil" on public.financas_gastos;
create policy "gastos do proprio perfil" on public.financas_gastos
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

drop policy if exists "entradas do proprio perfil" on public.financas_entradas;
create policy "entradas do proprio perfil" on public.financas_entradas
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

drop policy if exists "preferencias do proprio perfil" on public.financas_preferencias;
create policy "preferencias do proprio perfil" on public.financas_preferencias
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

drop policy if exists "ajustes do proprio perfil" on public.financas_ajustes;
create policy "ajustes do proprio perfil" on public.financas_ajustes
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

-- Desejos: de quem cadastrou (e de quem forma casal com ela) e da outra pessoa do item (compra dela ou em conjunto)
drop policy if exists "desejos do proprio perfil ou compartilhados" on public.financas_desejos;
create policy "desejos do proprio perfil ou compartilhados" on public.financas_desejos
  for all to authenticated
  using (public.financas_acesso(perfil_id)
    or ((select public.pode('financas')) and outra_id in (select id from public.perfis where user_id = auth.uid())))
  with check (public.financas_acesso(perfil_id)
    or ((select public.pode('financas')) and outra_id in (select id from public.perfis where user_id = auth.uid())));

-- Histórico: cada um vê o próprio; o administrador vê todos. Só a função registrar_acesso grava.
drop policy if exists "acessos - ler" on public.acessos;
create policy "acessos - ler" on public.acessos
  for select to authenticated
  using (user_id = auth.uid() or (select public.eh_adm()));

-- ------------------------------------------------------------
-- Arquivos: só PDF, até 20 MB, em espaços privados
--   arts:     PDFs das ARTs, abertos a quem tem o módulo de ART
--   financas: faturas, relatórios e outros PDFs das finanças pessoais, uma pasta por pessoa
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('arts', 'arts', false, 20971520, '{application/pdf}'),
       ('financas', 'financas', false, 20971520, '{application/pdf}')
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "pdfs do proprio usuario - ler" on storage.objects;
drop policy if exists "pdfs do proprio usuario - enviar" on storage.objects;
drop policy if exists "pdfs do proprio usuario - atualizar" on storage.objects;
drop policy if exists "pdfs do proprio usuario - apagar" on storage.objects;

drop policy if exists "pdfs das arts - ler" on storage.objects;
create policy "pdfs das arts - ler" on storage.objects
  for select to authenticated
  using (bucket_id = 'arts' and (select public.pode('art')));

drop policy if exists "pdfs das arts - enviar" on storage.objects;
create policy "pdfs das arts - enviar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'arts' and (select public.pode('art')));

drop policy if exists "pdfs das arts - atualizar" on storage.objects;
create policy "pdfs das arts - atualizar" on storage.objects
  for update to authenticated
  using (bucket_id = 'arts' and (select public.pode('art')));

drop policy if exists "pdfs das arts - apagar" on storage.objects;
create policy "pdfs das arts - apagar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'arts' and (select public.pode('art')));

-- PDFs das finanças: cada pessoa na própria pasta (nome da pasta = id do perfil); o administrador em todas e quem
-- forma casal nas finanças também na pasta do outro
drop policy if exists "pdfs das financas - ler" on storage.objects;
create policy "pdfs das financas - ler" on storage.objects
  for select to authenticated
  using (bucket_id = 'financas' and public.financas_acesso_pasta((storage.foldername(name))[1]));

drop policy if exists "pdfs das financas - enviar" on storage.objects;
create policy "pdfs das financas - enviar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'financas' and public.financas_acesso_pasta((storage.foldername(name))[1]));

drop policy if exists "pdfs das financas - atualizar" on storage.objects;
create policy "pdfs das financas - atualizar" on storage.objects
  for update to authenticated
  using (bucket_id = 'financas' and public.financas_acesso_pasta((storage.foldername(name))[1]));

drop policy if exists "pdfs das financas - apagar" on storage.objects;
create policy "pdfs das financas - apagar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'financas' and public.financas_acesso_pasta((storage.foldername(name))[1]));

-- ------------------------------------------------------------
-- Caixa das empresas: o dinheiro que as empresas adiantam (um caixa só para as empresas escolhidas, mesmo que cada
-- despesa seja de uma delas). Saldo inicial, saldo informado da conta separada do caixa e os movimentos:
--   entrada:      dinheiro que uma empresa manda para o caixa (adiantamento, reposição)
--   despesa:      gasto pago com o caixa (RDV ou ficha de custo de uma empresa); só conta depois de aprovado
--   adiantamento: dinheiro entregue a um colaborador (sai do caixa e fica com ele até prestar contas)
--   devolucao:    colaborador devolve dinheiro ao caixa
-- A despesa com colaborador é a prestação de contas dele: abate o que ele tem do caixa, sem mexer no caixa.
-- Os nomes das empresas e dos colaboradores ficam só aqui no banco.
-- ------------------------------------------------------------
create table if not exists public.caixa_config (
  id            smallint primary key default 1 check (id = 1),
  empresas      uuid[] not null default '{}',
  saldo_inicial numeric(12, 2) not null default 0,
  data_inicial  date,
  saldo_conta   numeric(12, 2),
  data_conta    date,
  atualizado_em timestamptz not null default now()
);

-- Acerto com o financeiro das empresas (lembrete dos dias 17 a 20 e resumo do período):
-- { "ultimo_acerto": "2026-11-20", "meses": { "2026-11": { "estado": "realizado" | "descartado", "adiar_ate": "2026-11-21" } },
--   "historico": [{ "inicio", "fim", "total", "em" }] }
alter table public.caixa_config add column if not exists acerto jsonb not null default '{}'::jsonb;

create table if not exists public.caixa_movimentos (
  id             uuid primary key default gen_random_uuid(),
  data           date not null,
  tipo           text not null check (tipo in ('entrada', 'despesa', 'adiantamento', 'devolucao')),
  classificacao  text check (classificacao is null or classificacao in ('rdv', 'fc', 'outro')),
  empresa_id     uuid references public.empresas (id) on delete restrict,
  valor          numeric(12, 2) not null check (valor > 0),
  descricao      text check (descricao is null or length(descricao) <= 200),
  colaborador    text check (colaborador is null or length(colaborador) between 1 and 80),
  aprovado       boolean not null default true,
  documento      text check (documento is null or length(documento) <= 300),
  documento_nome text check (documento_nome is null or length(documento_nome) <= 200),
  detalhes       jsonb not null default '{}'::jsonb,
  observacao     text check (observacao is null or length(observacao) <= 500),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  criado_por     uuid default auth.uid() references auth.users (id) on delete set null
);
create index if not exists caixa_movimentos_data_idx on public.caixa_movimentos (data);

drop trigger if exists caixa_config_atualizado_em on public.caixa_config;
create trigger caixa_config_atualizado_em before update on public.caixa_config
  for each row execute function public.tocar_atualizado_em();
drop trigger if exists caixa_movimentos_atualizado_em on public.caixa_movimentos;
create trigger caixa_movimentos_atualizado_em before update on public.caixa_movimentos
  for each row execute function public.tocar_atualizado_em();

alter table public.caixa_config enable row level security;
alter table public.caixa_movimentos enable row level security;
grant select, insert, update, delete on public.caixa_config, public.caixa_movimentos to authenticated, service_role;

drop policy if exists "caixa - config" on public.caixa_config;
create policy "caixa - config" on public.caixa_config
  for all to authenticated
  using ((select public.pode('empresas')))
  with check ((select public.pode('empresas')));

drop policy if exists "caixa - movimentos" on public.caixa_movimentos;
create policy "caixa - movimentos" on public.caixa_movimentos
  for all to authenticated
  using ((select public.pode('empresas')))
  with check ((select public.pode('empresas')));

-- RDV e fichas de custo anexados aos movimentos (planilha, PDF ou foto), até 20 MB, só para o módulo das empresas
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('caixa', 'caixa', false, 20971520, '{application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/pdf,image/jpeg,image/png}')
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "documentos do caixa - ler" on storage.objects;
create policy "documentos do caixa - ler" on storage.objects
  for select to authenticated
  using (bucket_id = 'caixa' and (select public.pode('empresas')));

drop policy if exists "documentos do caixa - enviar" on storage.objects;
create policy "documentos do caixa - enviar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'caixa' and (select public.pode('empresas')));

drop policy if exists "documentos do caixa - apagar" on storage.objects;
create policy "documentos do caixa - apagar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'caixa' and (select public.pode('empresas')));

-- ================================================================ contatos do site (pedidos de orçamento)
-- O formulário de contato do site grava aqui, sem login (chave pública): o site só consegue enviar; ler, mudar a
-- situação e apagar é só do administrador. O e-mail "ALERTA DE CONTATO NA PLATAFORMA" sai do próprio site (Web3Forms).
-- A extensão pg_net é a que o banco usa para mandar o informativo diário (mais abaixo). A chave do Resend fica no Vault
-- do Supabase, com o nome resend_api_key (rodar uma vez no SQL Editor, com a chave no lugar de re_…):
--   select vault.create_secret('re_…', 'resend_api_key', 'Chave do Resend para o informativo diário');
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_net') then
    begin
      create extension pg_net with schema extensions;
    exception when others then
      begin
        create extension pg_net;
      exception when others then
        raise notice 'pg_net indisponível (%): os contatos ficam guardados, sem o e-mail.', sqlerrm;
      end;
    end;
  end if;
end $$;

create table if not exists public.contatos (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome text not null check (length(nome) between 2 and 120),
  email text not null check (length(email) between 5 and 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp text not null check (length(whatsapp) between 8 and 30),
  empresa text check (empresa is null or length(empresa) <= 120),
  cidade text not null check (length(cidade) between 2 and 80),
  uf text not null check (uf ~ '^[A-Z]{2}$'),
  documento text check (documento is null or length(documento) <= 30),
  quantidade text check (quantidade is null or length(quantidade) <= 30),
  servico text not null check (length(servico) between 2 and 200),
  codigo_tos text check (codigo_tos is null or length(codigo_tos) <= 1000),
  equipamento text check (equipamento is null or length(equipamento) <= 200),
  mensagem text check (mensagem is null or length(mensagem) <= 4000),
  pagina text check (pagina is null or length(pagina) <= 120),
  situacao text not null default 'novo' check (situacao in ('novo', 'respondido', 'proposta', 'fechado', 'descartado'))
);
create index if not exists contatos_criado_em_idx on public.contatos (criado_em desc);

alter table public.contatos enable row level security;
grant usage on schema public to anon;
grant insert on public.contatos to anon;
revoke select, update, delete, truncate on public.contatos from anon;
grant select, insert, update, delete on public.contatos to authenticated, service_role;

drop policy if exists "contatos - o site envia" on public.contatos;
create policy "contatos - o site envia" on public.contatos
  for insert to anon, authenticated
  with check (true);

drop policy if exists "contatos - administrador" on public.contatos;
create policy "contatos - administrador" on public.contatos
  for all to authenticated
  using ((select public.eh_adm()))
  with check ((select public.eh_adm()));

-- Antes de gravar: data, situação e id são do banco (não do site), e um limite contra robôs
create or replace function public.contato_preparar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.id := gen_random_uuid();
  new.criado_em := now();
  new.situacao := 'novo';
  new.nome := btrim(new.nome);
  new.email := lower(btrim(new.email));
  new.uf := upper(btrim(new.uf));
  if (select count(*) from public.contatos where criado_em > now() - interval '1 hour') >= 30
     or (select count(*) from public.contatos where email = new.email and criado_em > now() - interval '1 hour') >= 5 then
    raise exception 'Muitos pedidos em pouco tempo. Tente mais tarde ou fale pelo WhatsApp.';
  end if;
  return new;
end $$;

drop trigger if exists contatos_preparar on public.contatos;
create trigger contatos_preparar before insert on public.contatos
  for each row execute function public.contato_preparar();

create or replace function public.html_esc(t text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
$$;

-- O e-mail de alerta de cada contato sai do próprio site (Web3Forms, em main.js); o banco não manda outro, para não chegar
-- em dobro. (Versões anteriores deste arquivo tinham o envio pelo banco: contato_avisar.)
drop trigger if exists contatos_avisar on public.contatos;
drop function if exists public.contato_avisar();
revoke all on function public.contato_preparar() from public, anon, authenticated;

-- ================================================================ demandas automáticas e resumo diário
-- Cada pedido do formulário do site vira uma demanda (etapa "Recebida", com prazo de resposta no próximo dia útil),
-- ligada ao contato. Todo dia às 7h (Brasília, antes do horário comercial) o banco manda o "INFORMATIVO DIÁRIO" com as
-- demandas em andamento (recebida, proposta enviada, aprovada, em execução: dias corridos, etapa, prazo e próximo
-- passo, desde a chegada até ficar concluída ou não aprovada) e as ARTs que pedem baixa ou ação. O envio usa o Resend
-- (chave resend_api_key no Vault, em HTML com banner) ou, sem ela, o Web3Forms (chave web3forms_key no Vault, em texto).
-- O próximo passo de cada etapa é o mesmo do alerta em tela (area/regras-gestao.js, proximoPasso).
alter table public.demandas add column if not exists contato_id uuid references public.contatos (id) on delete set null;

-- Opção do formulário do site → tipo de serviço das demandas e do financeiro (o mesmo de area/demandas.js)
create or replace function public.servico_da_demanda(p text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p ~* 'nr-?12' then 'Laudo NR-12'
    when p ~* 'nr-?13' then 'Laudo NR-13'
    when p ~* 'pmoc|climatiza|ar-condicionado' then 'PMOC e climatização'
    when p ~* 'eletrifica' then 'Eletrificação de frota'
    when p ~* 'treinamento' then 'Treinamentos técnicos'
    when p ~* 'insumo' then 'Indicação de serviços técnicos'
    when p ~* 'industri' then 'Manutenção industrial'
    when p ~* 'frota' then 'Consultoria em gestão de frotas e ativos'
    when p ~* 'laudo' then 'Laudos mecânicos e eletromecânicos'
    else 'Outros'
  end;
$$;

create or replace function public.contato_para_demanda() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dia date := (new.criado_em at time zone 'America/Sao_Paulo')::date;
begin
  insert into public.demandas (titulo, servico, cliente, contato, email, telefone, cidade, uf, origem, etapa, recebida_em, prazo,
                               observacao, contato_id, user_id)
  values (left(new.servico, 200), public.servico_da_demanda(new.servico), coalesce(nullif(new.empresa, ''), new.nome), new.nome,
          new.email, new.whatsapp, new.cidade, new.uf, 'site', 'recebida', dia,
          -- responder até o próximo dia útil
          dia + case extract(isodow from dia)::int when 5 then 3 when 6 then 2 else 1 end,
          concat_ws(E'\n',
            'Pedido pelo formulário do site em ' || to_char(new.criado_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI')
              || coalesce(' (' || nullif(new.pagina, '') || ')', '') || '.',
            'Equipamento: ' || nullif(new.equipamento, ''),
            'Nº de equipamentos: ' || nullif(new.quantidade, ''),
            'CPF/CNPJ: ' || nullif(new.documento, ''),
            'Código TOS: ' || nullif(new.codigo_tos, ''),
            'Mensagem: ' || nullif(new.mensagem, '')),
          new.id, null);
  return new;
exception when others then
  raise warning 'Contato guardado, mas a demanda não foi criada: %', sqlerrm;
  return new;
end $$;

drop trigger if exists contatos_demanda on public.contatos;
create trigger contatos_demanda after insert on public.contatos
  for each row execute function public.contato_para_demanda();

-- E-mail para mvszanette@gmail.com: Resend (com HTML e anexos) ou Web3Forms (só texto), conforme a chave guardada no Vault
drop function if exists public.enviar_aviso(text, text, text, text);
create or replace function public.enviar_aviso(p_assunto text, p_texto text, p_html text default null, p_responder text default null,
                                               p_anexos jsonb default null)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  resend text;
  web3 text;
  req bigint;
begin
  select decrypted_secret into resend from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  select decrypted_secret into web3 from vault.decrypted_secrets where name = 'web3forms_key' limit 1;
  if coalesce(resend, '') <> '' then
    select net.http_post(
      url := 'https://api.resend.com/emails',
      body := jsonb_strip_nulls(jsonb_build_object('from', 'Plataforma Marcos Zanette <onboarding@resend.dev>',
        'to', jsonb_build_array('mvszanette@gmail.com'), 'reply_to', p_responder, 'subject', p_assunto, 'text', p_texto,
        'html', p_html, 'attachments', p_anexos)),
      headers := jsonb_build_object('Authorization', 'Bearer ' || resend, 'Content-Type', 'application/json'),
      timeout_milliseconds := 20000) into req;
  elsif coalesce(web3, '') <> '' then
    select net.http_post(
      url := 'https://api.web3forms.com/submit',
      body := jsonb_strip_nulls(jsonb_build_object('access_key', web3, 'subject', p_assunto, 'from_name', 'Plataforma Marcos Zanette',
        'replyto', p_responder, 'message', p_texto)),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json'),
      timeout_milliseconds := 15000) into req;
  end if;
  return req;
end $$;

-- Valor em reais no formato do Brasil (R$ 1.234,56), para os e-mails
create or replace function public.texto_brl(v numeric) returns text
language sql immutable set search_path = '' as $$
  select case when v < 0 then '−' else '' end || 'R$ ' || translate(to_char(abs(coalesce(v, 0)), 'FM999G999G990D00'), ',.', '.,')
$$;

create or replace function public.texto_dias(n int) returns text
language sql immutable set search_path = '' as $$
  select n || case when abs(n) = 1 then ' dia' else ' dias' end;
$$;

-- Informativo diário (7h): as demandas em andamento e as ARTs que pedem ação, com um banner do site (uma foto por dia).
-- Pelo Resend vai em HTML, com o banner no alto e também anexado; pelo Web3Forms, em texto. Só é enviado quando há
-- alguma coisa a acompanhar. Devolve o texto (ou o motivo de não enviar), para conferir no SQL Editor:
--   select public.informativo_diario(false);
drop function if exists public.demandas_resumo_diario(boolean);
create or replace function public.informativo_diario(p_enviar boolean default true) returns text
language plpgsql security definer set search_path = '' as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  site text := 'https://mvzanette.github.io';
  banner text := 'https://mvzanette.github.io/img/informativo/banner-' || (extract(doy from (now() at time zone 'America/Sao_Paulo'))::int % 7 + 1) || '.jpg';
  nd int; nd_venc int; dem_txt text; dem_html text; dem_cont text;
  na int; na_sem int; na_venc int; na_30 int; art_txt text; art_html text; alertas_txt text; alertas_html text;
  q_rec int; q_prop int; q_aprov int; q_exec int;
  assunto text; texto text; html text;
  -- acerto de caixa (dias 17 a 20, enquanto não for marcado realizado ou descartado no caixa)
  cx public.caixa_config; cx_mes jsonb; cx_inicio date; cx_nomes text; cx_txt text; cx_html text;
  -- manutenções (situação gravada pela rotina diária do módulo em veiculos_resumo)
  mn_alertas jsonb; mn_em timestamptz; mn_n int := 0; mn_venc int := 0; mn_ocultas int := 0; mn_txt text; mn_html text;
  td text := 'padding:8px 10px;border-bottom:1px solid #e6e6e6;vertical-align:top;font-size:13px;line-height:1.4';
  th text := 'padding:7px 10px;background:#111214;color:#ffffff;font-size:11px;letter-spacing:1px;text-transform:uppercase;text-align:left';
  cinza text := 'color:#6b6e73;font-size:12px';
begin
  -- ---------------- demandas em andamento (o próximo passo é o mesmo de area/regras-gestao.js, proximoPasso)
  with abertas as (
    select d.*,
      hoje - d.recebida_em as dias_aberta,
      hoje - coalesce(case d.etapa when 'proposta' then d.proposta_em when 'aprovada' then d.aprovada_em
                                   when 'execucao' then d.aprovada_em end, d.recebida_em) as dias_etapa,
      d.prazo - hoje as dias_prazo,
      case d.etapa when 'recebida' then 'Recebida' when 'proposta' then 'Proposta enviada'
                   when 'aprovada' then 'Aprovada' else 'Em execução' end as rotulo,
      case d.etapa
        when 'recebida' then 'Responder o cliente e levantar os dados para a proposta.'
        when 'proposta' then 'Cobrar o retorno do cliente sobre a proposta.'
        when 'aprovada' then case when d.art_id is null then 'Emitir a ART e agendar a execução do serviço.'
                                  else 'Agendar a execução do serviço.' end
        else case when d.art_id is null then 'Emitir a ART, concluir o serviço e entregar o laudo.'
                  else 'Concluir o serviço, entregar o laudo e lançar a receita.' end
      end as passo
    from public.demandas d
    where d.etapa in ('recebida', 'proposta', 'aprovada', 'execucao')
  ), o as (
    select a.*,
      row_number() over (order by coalesce(a.dias_prazo, 100000), a.dias_aberta desc, a.titulo) as ordem,
      coalesce(nullif(a.cliente, ''), a.contato, 'cliente não informado')
        || coalesce(' · ' || nullif(a.cidade, '') || coalesce('/' || a.uf, ''), '') as quem,
      case when a.dias_prazo is null then null
           when a.dias_prazo < 0 then 'atrasado há ' || public.texto_dias(-a.dias_prazo)
           when a.dias_prazo = 0 then 'vence hoje' when a.dias_prazo = 1 then 'vence amanhã'
           else 'em ' || public.texto_dias(a.dias_prazo) end as prazo_txt,
      case when a.dias_aberta <= 0 then 'hoje' else public.texto_dias(a.dias_aberta) end as aberta_txt
    from abertas a
  )
  select count(*), count(*) filter (where dias_prazo < 0),
    count(*) filter (where etapa = 'recebida'), count(*) filter (where etapa = 'proposta'),
    count(*) filter (where etapa = 'aprovada'), count(*) filter (where etapa = 'execucao'),
    string_agg(ordem || '. ' || titulo || ' · ' || quem || E'\n'
        || '   Etapa: ' || rotulo || case when etapa <> 'recebida' then ' há ' || public.texto_dias(dias_etapa) else '' end
        || ' · aberta ' || case when dias_aberta <= 0 then 'hoje' else 'há ' || aberta_txt end || ' (desde ' || to_char(recebida_em, 'DD/MM') || ')' || E'\n'
        || coalesce('   Prazo: ' || prazo_txt || ' (' || to_char(prazo, 'DD/MM') || ')' || E'\n', '')
        || '   Próximo passo: ' || passo, E'\n\n' order by ordem),
    string_agg('<tr><td style="' || td || '"><b>' || public.html_esc(titulo) || '</b><br><span style="' || cinza || '">' || public.html_esc(quem) || '</span></td>'
        || '<td style="' || td || '">' || rotulo || case when etapa <> 'recebida' then '<br><span style="' || cinza || '">há ' || public.texto_dias(dias_etapa) || '</span>' else '' end || '</td>'
        || '<td style="' || td || ';white-space:nowrap">' || aberta_txt || '<br><span style="' || cinza || '">desde ' || to_char(recebida_em, 'DD/MM') || '</span></td>'
        || '<td style="' || td || ';white-space:nowrap">' || case when prazo is null then '<span style="' || cinza || '">sem prazo</span>'
             else '<span style="display:inline-block;padding:2px 6px;font-weight:bold;' || case when dias_prazo < 0 then 'background:#fbe5e3;color:#b3261e'
                  when dias_prazo <= 1 then 'background:#fff6d6;color:#5c4500' else 'background:#f3f4f5;color:#1b1d21' end || '">'
                  || to_char(prazo, 'DD/MM') || '</span><br><span style="' || cinza || '">' || prazo_txt || '</span>' end || '</td>'
        || '<td style="' || td || '">' || public.html_esc(passo) || '</td></tr>', '' order by ordem)
    into nd, nd_venc, q_rec, q_prop, q_aprov, q_exec, dem_txt, dem_html
    from o;
  dem_cont := 'Recebidas: ' || q_rec || ' · Propostas enviadas: ' || q_prop || ' · Aprovadas: ' || q_aprov || ' · Em execução: ' || q_exec;

  -- ---------------- ARTs que pedem baixa ou ação (as mesmas regras de area/regras.js, precisaAcao)
  with a as (
    select x.*, x.fim - hoje as dias,
      case x.acao when 'baixa' then 'Dar baixa' when 'substituta' then 'Emitir ART substituta'
                  when 'complementar' then 'Emitir ART complementar' when 'nova' then 'Emitir nova ART' else 'Sem ação definida' end as rotulo_acao,
      case x.acao
        when 'baixa' then 'Concluir a obra ou o serviço, dar baixa no portal do CREA e depois clicar em Registrar baixa no Controle de ART.'
        when 'substituta' then 'Emitir a ART substituta no portal do CREA e importar aqui como ART vinculada.'
        when 'complementar' then 'Emitir a ART complementar no portal do CREA e importar aqui como ART vinculada.'
        when 'nova' then 'Emitir a nova ART no portal do CREA e importar aqui como ART vinculada.'
        else 'Definir a ação no Controle de ART: dar baixa, emitir ART substituta, complementar ou nova, ou arquivar.'
      end as passo
    from public.arts x
    where x.baixa_data is null and coalesce(x.acao, '') <> 'arquivada'
      and ((x.fim is not null and x.fim <= hoje + 30) or x.acao in ('baixa', 'substituta', 'complementar', 'nova'))
  ), o as (
    select a.*, row_number() over (order by a.fim nulls last, a.numero) as ordem,
      coalesce(nullif(a.contratante, ''), 'cliente não informado') as cli,
      case when a.fim is null then 'sem data de término'
           when a.dias < 0 then 'venceu há ' || public.texto_dias(-a.dias)
           when a.dias = 0 then 'vence hoje' else 'vence em ' || public.texto_dias(a.dias) end as fim_txt
    from a
  )
  select count(*), count(*) filter (where acao is null), count(*) filter (where dias < 0), count(*) filter (where dias between 0 and 30),
    string_agg(ordem || '. ART nº ' || numero || ' · ' || cli || E'\n'
        || '   Fim: ' || fim_txt || coalesce(' (' || to_char(fim, 'DD/MM/YYYY') || ')', '') || ' · Ação: ' || rotulo_acao || E'\n'
        || '   Próximo passo: ' || passo, E'\n\n' order by ordem),
    string_agg('<tr><td style="' || td || ';white-space:nowrap"><b>' || public.html_esc(numero) || '</b><br><span style="' || cinza || '">CREA-' || coalesce(public.html_esc(crea), '') || '</span></td>'
        || '<td style="' || td || '">' || public.html_esc(cli) || '</td>'
        || '<td style="' || td || ';white-space:nowrap"><span style="display:inline-block;padding:2px 6px;font-weight:bold;'
             || case when dias < 0 then 'background:#fbe5e3;color:#b3261e' when dias <= 30 then 'background:#fff6d6;color:#5c4500' else 'background:#f3f4f5;color:#1b1d21' end
             || '">' || coalesce(to_char(fim, 'DD/MM/YY'), '—') || '</span><br><span style="' || cinza || '">' || fim_txt || '</span></td>'
        || '<td style="' || td || '"><b>' || rotulo_acao || '</b><br><span style="' || cinza || '">' || public.html_esc(passo) || '</span></td></tr>', '' order by ordem),
    -- alertas do dia: 30 e 7 dias antes, no dia e uma vez por semana depois de vencida (como os alertas da plataforma)
    string_agg(case when dias in (30, 7) then 'Daqui a ' || dias || ' dias a ART nº ' || numero || ' do cliente ' || cli || ' vencerá (fim previsto em ' || to_char(fim, 'DD/MM/YYYY') || ').'
                    when dias = 0 then 'A ART nº ' || numero || ' do cliente ' || cli || ' vence hoje (' || to_char(fim, 'DD/MM/YYYY') || ').'
                    when dias < 0 and (-dias) % 7 = 0 then 'A ART nº ' || numero || ' do cliente ' || cli || ' venceu em ' || to_char(fim, 'DD/MM/YYYY') || ' e ainda não tem baixa registrada.'
               end, E'\n' order by ordem)
    into na, na_sem, na_venc, na_30, art_txt, art_html, alertas_txt
    from o;

  -- ---------------- lembrete do acerto de caixa com o financeiro das empresas (até o dia 20)
  select * into cx from public.caixa_config where id = 1;
  cx_mes := coalesce(cx.acerto -> 'meses' -> to_char(hoje, 'YYYY-MM'), '{}'::jsonb);
  if extract(day from hoje) between 17 and 20 and coalesce(array_length(cx.empresas, 1), 0) > 0
     and coalesce(cx_mes ->> 'estado', '') not in ('realizado', 'descartado')
     and coalesce((cx_mes ->> 'adiar_ate')::date, hoje) <= hoje then
    cx_inicio := greatest(coalesce(cx.data_inicial, hoje), coalesce((cx.acerto ->> 'ultimo_acerto')::date + 1, cx.data_inicial, hoje));
    select string_agg(e.nome, ' e ' order by e.ordem, e.nome) into cx_nomes from public.empresas e where e.id = any(cx.empresas);
    with emp as (
      select e.id, e.nome, e.ordem,
        coalesce(sum(m.valor) filter (where m.classificacao = 'rdv'), 0) as rdv,
        coalesce(sum(m.valor) filter (where m.classificacao = 'fc'), 0) as fc,
        coalesce(sum(m.valor) filter (where coalesce(m.classificacao, 'outro') = 'outro'), 0) as outro
      from public.empresas e
      left join public.caixa_movimentos m on m.empresa_id = e.id and m.tipo = 'despesa' and m.aprovado and m.data between cx_inicio and hoje
      where e.id = any(cx.empresas) group by e.id, e.nome, e.ordem
    ), col as (
      select colaborador as nome, sum(case when tipo = 'adiantamento' then valor else -valor end) as saldo
      from public.caixa_movimentos
      where colaborador is not null and data >= coalesce(cx.data_inicial, '1900-01-01') and (tipo <> 'despesa' or aprovado)
      group by colaborador having sum(case when tipo = 'adiantamento' then valor else -valor end) > 0.005
    )
    select
      'Período: ' || to_char(cx_inicio, 'DD/MM') || ' a ' || to_char(hoje, 'DD/MM/YYYY') || E'\n'
        || (select string_agg(nome || ': RDV ' || public.texto_brl(rdv) || ' · Ficha de custo ' || public.texto_brl(fc)
              || case when outro > 0 then ' · outras ' || public.texto_brl(outro) else '' end, E'\n' order by ordem, nome) from emp)
        || coalesce(E'\nPendente de acerto (com colaboradores): ' || (select string_agg(nome || ' ' || public.texto_brl(saldo), ' · ' order by nome) from col), '')
        || E'\nPara gerar o resumo (com as opções lembrar amanhã, acerto realizado ou descartar): ' || site || '/area/caixa.html#fechamento',
      '<tr><td style="padding:14px 22px 6px"><div style="background:#fff6d6;border-left:5px solid #f5b800;padding:12px 14px">'
        || '<div style="font-size:17px;font-weight:bold;margin-bottom:4px">Acerto de caixa – financeiro ' || public.html_esc(cx_nomes) || '</div>'
        || '<div style="' || cinza || ';margin-bottom:8px">' || case when extract(day from hoje) = 20 then 'Hoje é o dia do acerto' else 'Até o dia 20' end
        || ' · período de ' || to_char(cx_inicio, 'DD/MM') || ' a ' || to_char(hoje, 'DD/MM') || '</div>'
        || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">'
        || '<tr><th style="' || th || '">Empresa</th><th style="' || th || ';text-align:right">RDV</th><th style="' || th || ';text-align:right">Ficha de custo</th></tr>'
        || (select string_agg('<tr><td style="' || td || '"><b>' || public.html_esc(nome) || '</b></td><td style="' || td || ';text-align:right">' || public.texto_brl(rdv)
              || '</td><td style="' || td || ';text-align:right">' || public.texto_brl(fc) || '</td></tr>', '' order by ordem, nome) from emp)
        || '</table>'
        || coalesce('<div style="font-size:13px;margin-top:8px"><b>Pendente de acerto:</b> ' || (select string_agg(public.html_esc(nome) || ' ' || public.texto_brl(saldo), ' · ' order by nome) from col) || '</div>', '')
        || '<a href="' || site || '/area/caixa.html#fechamento" style="display:inline-block;margin-top:10px;background:#111214;color:#ffffff;text-decoration:none;font-weight:bold;padding:9px 14px">Gerar o resumo do acerto</a>'
        || '</div></td></tr>'
    into cx_txt, cx_html;
  end if;

  -- ---------------- manutenções (módulo Manutenções): a rotina diária do GitHub (ferramentas/alertas-veiculos.mjs) grava
  -- os avisos em aberto de cada pessoa em veiculos_resumo. Aqui: as próximas todo dia; as vencidas no dia em que vencem e
  -- depois uma vez por semana, no mesmo dia da semana (vencida sem data, como só por km: às segundas-feiras).
  if to_regclass('public.veiculos_resumo') is not null then
    execute 'select r.alertas, r.gerado_em from public.veiculos_resumo r join public.perfis p on p.id = r.perfil_id
             where lower(p.email) = ''mvszanette@gmail.com'' order by r.gerado_em desc limit 1' into mn_alertas, mn_em;
  end if;
  with a as (
    select e.j ->> 'gravidade' as grav, e.j ->> 'titulo' as a_titulo, e.j ->> 'texto' as a_texto, (e.j ->> 'vence')::date as vence, e.ord
    from jsonb_array_elements(coalesce(mn_alertas, '[]'::jsonb)) with ordinality as e(j, ord)
  ), b as (
    select *, grav = 'proxima' or case when vence is not null and vence <= hoje then (hoje - vence) % 7 = 0
                                       else extract(isodow from hoje) = 1 end as mostrar
    from a
  )
  select count(*) filter (where mostrar), count(*) filter (where mostrar and grav = 'vencida'), count(*) filter (where not mostrar),
    string_agg('• ' || case when grav = 'vencida' then '[VENCIDA] ' else '' end || a_titulo || '. ' || a_texto, E'\n' order by grav desc, ord) filter (where mostrar),
    string_agg('<tr><td style="' || td || ';white-space:nowrap"><span style="display:inline-block;padding:2px 6px;font-weight:bold;'
        || case when grav = 'vencida' then 'background:#fbe5e3;color:#b3261e">Vencida' else 'background:#fff6d6;color:#5c4500">Próxima' end
        || '</span>' || coalesce('<br><span style="' || cinza || '">' || to_char(vence, 'DD/MM/YY') || '</span>', '') || '</td>'
        || '<td style="' || td || '"><b>' || public.html_esc(a_titulo) || '</b><br><span style="' || cinza || '">' || public.html_esc(a_texto) || '</span></td></tr>',
      '' order by grav desc, ord) filter (where mostrar)
    into mn_n, mn_venc, mn_ocultas, mn_txt, mn_html
    from b;

  if nd = 0 and na = 0 and cx_txt is null and mn_n = 0 then
    return 'Nenhuma demanda em andamento, nenhuma ART pedindo ação, nenhum acerto de caixa a lembrar e nenhuma manutenção a avisar: o informativo não foi enviado.';
  end if;
  select string_agg('<li style="margin-bottom:4px">' || public.html_esc(l) || '</li>', '') into alertas_html
    from unnest(string_to_array(alertas_txt, E'\n')) as l;

  assunto := case when cx_txt is not null then 'ACERTO DE CAIXA – financeiro ' || cx_nomes || ' · ' else '' end
    || 'INFORMATIVO DIÁRIO (' || to_char(hoje, 'DD/MM') || ') – '
    || case nd when 0 then 'nenhuma demanda em andamento' when 1 then '1 demanda em andamento' else nd || ' demandas em andamento' end
    || ' · ' || case na when 0 then 'nenhuma ART pede ação' when 1 then '1 ART pede ação' else na || ' ARTs pedem ação' end
    || case when mn_n > 0 then ' · ' || mn_n || case when mn_n = 1 then ' manutenção' else ' manutenções' end
            || case when mn_venc > 0 then ' (' || mn_venc || case when mn_venc = 1 then ' vencida)' else ' vencidas)' end else '' end else '' end;

  texto := 'INFORMATIVO DIÁRIO – ' || to_char(hoje, 'DD/MM/YYYY') || E'\n' || 'Marcos Zanette · Engenharia Mecânica' || E'\n\n'
    || coalesce('ACERTO DE CAIXA – FINANCEIRO ' || upper(cx_nomes) || E'\n' || cx_txt || E'\n\n', '')
    || 'DEMANDAS EM ANDAMENTO (' || nd || ')' || E'\n'
    || case when nd = 0 then 'Nenhuma demanda em andamento.'
            else dem_cont || case when nd_venc > 0 then E'\nCom prazo vencido: ' || nd_venc else '' end || E'\n\n' || dem_txt end || E'\n\n'
    || 'ARTs QUE PEDEM BAIXA OU AÇÃO (' || na || ')' || E'\n'
    || case when na = 0 then 'Nenhuma ART pedindo ação.'
            else 'Sem ação definida: ' || na_sem || ' · Vencidas sem baixa: ' || na_venc || ' · Vencem em até 30 dias: ' || na_30
              || coalesce(E'\n\nAlertas de hoje:\n' || (select string_agg('• ' || l, E'\n') from unnest(string_to_array(alertas_txt, E'\n')) as l), '')
              || E'\n\n' || art_txt end || E'\n\n'
    || 'MANUTENÇÕES (' || mn_n || ')' || E'\n'
    || case when mn_n = 0 then 'Nada a avisar hoje.' else mn_txt end
    || case when mn_ocultas > 0 then E'\n' || mn_ocultas || case when mn_ocultas = 1 then ' vencida já lembrada nesta semana (volta 1x por semana).' else ' vencidas já lembradas nesta semana (voltam 1x por semana).' end else '' end
    || coalesce(E'\nSituação de ' || to_char(mn_em at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24:MI') || '.', '') || E'\n\n'
    || 'Demandas: ' || site || '/area/demandas.html#acompanhamento' || E'\n'
    || 'Controle de ART: ' || site || '/area/art.html' || E'\n'
    || 'Manutenções: ' || site || '/area/veiculos.html' || E'\n'
    || 'Informativo automático da área restrita, todo dia às 7h, enquanto houver demanda em andamento, ART pedindo ação, acerto de caixa a lembrar (dias 17 a 20) ou manutenção a avisar.';

  html := '<div style="background:#f3f4f5;padding:16px 0"><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" '
    || 'style="width:600px;max-width:100%;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#1b1d21;border-collapse:collapse">'
    || '<tr><td><img src="' || banner || '" width="600" alt="Informativo diário · Demandas e ARTs" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>'
    || '<tr><td style="padding:16px 22px 4px;font-size:13px;color:#6b6e73">' || to_char(hoje, 'DD/MM/YYYY') || ' · '
    || case nd when 1 then '1 demanda em andamento' else nd || ' demandas em andamento' end || ' · '
    || case na when 1 then '1 ART pedindo ação' else na || ' ARTs pedindo ação' end || '</td></tr>'
    || coalesce(cx_html, '')
    -- demandas
    || '<tr><td style="padding:14px 22px 6px"><h2 style="margin:0;font-size:18px;border-left:5px solid #f5b800;padding-left:10px">Demandas em andamento</h2></td></tr>'
    || '<tr><td style="padding:6px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="6" style="border-collapse:separate"><tr>'
    || (select string_agg('<td width="25%" style="background:#f3f4f5;border-top:4px solid ' || c || ';padding:10px"><div style="font-size:24px;font-weight:bold">' || n
          || '</div><div style="font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#6b6e73">' || r || '</div></td>', '' order by ord)
        from (values (1, q_rec, 'Recebidas', '#c9ccd1'), (2, q_prop, 'Propostas enviadas', '#f5b800'), (3, q_aprov, 'Aprovadas', '#2f6fbf'), (4, q_exec, 'Em execução', '#111214')) v(ord, n, r, c))
    || '</tr></table></td></tr>'
    || case when nd = 0 then '<tr><td style="padding:4px 22px 10px;font-size:14px">Nenhuma demanda em andamento.</td></tr>'
            else case when nd_venc > 0 then '<tr><td style="padding:4px 22px"><div style="background:#fbe5e3;border-left:3px solid #b3261e;padding:8px 10px;font-size:13px"><b>'
                   || nd_venc || case when nd_venc = 1 then ' demanda está' else ' demandas estão' end || ' com o prazo vencido.</b></div></td></tr>' else '' end
              || '<tr><td style="padding:6px 22px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">'
              || '<tr><th style="' || th || '">Demanda</th><th style="' || th || '">Etapa</th><th style="' || th || '">Aberta há</th><th style="' || th || '">Prazo</th><th style="' || th || '">Próximo passo</th></tr>'
              || dem_html || '</table></td></tr>' end
    -- ARTs
    || '<tr><td style="padding:18px 22px 6px"><h2 style="margin:0;font-size:18px;border-left:5px solid #f5b800;padding-left:10px">ARTs que pedem baixa ou ação</h2></td></tr>'
    || '<tr><td style="padding:6px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="6" style="border-collapse:separate"><tr>'
    || (select string_agg('<td width="25%" style="background:#f3f4f5;border-top:4px solid ' || c || ';padding:10px"><div style="font-size:24px;font-weight:bold">' || n
          || '</div><div style="font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#6b6e73">' || r || '</div></td>', '' order by ord)
        from (values (1, na, 'Pedem ação', '#111214'), (2, na_sem, 'Sem ação definida', '#b3261e'), (3, na_venc, 'Vencidas sem baixa', '#b3261e'), (4, na_30, 'Vencem em 30 dias', '#f5b800')) v(ord, n, r, c))
    || '</tr></table></td></tr>'
    || case when na = 0 then '<tr><td style="padding:4px 22px 10px;font-size:14px">Nenhuma ART pedindo ação.</td></tr>'
            else coalesce('<tr><td style="padding:4px 22px"><div style="background:#fff6d6;border-left:3px solid #f5b800;padding:8px 10px;font-size:13px"><b>Alertas de hoje</b><ul style="margin:6px 0 0;padding-left:18px">'
                   || alertas_html || '</ul></div></td></tr>', '')
              || '<tr><td style="padding:6px 22px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">'
              || '<tr><th style="' || th || '">ART</th><th style="' || th || '">Cliente</th><th style="' || th || '">Fim</th><th style="' || th || '">Ação e próximo passo</th></tr>'
              || art_html || '</table></td></tr>' end
    -- manutenções
    || '<tr><td style="padding:18px 22px 6px"><h2 style="margin:0;font-size:18px;border-left:5px solid #f5b800;padding-left:10px">Manutenções</h2></td></tr>'
    || case when mn_n = 0 then '<tr><td style="padding:4px 22px 6px;font-size:14px">Nada a avisar hoje.</td></tr>'
            else '<tr><td style="padding:6px 22px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">'
              || '<tr><th style="' || th || '">Situação</th><th style="' || th || '">O que fazer</th></tr>' || mn_html || '</table></td></tr>' end
    || '<tr><td style="padding:0 22px 10px;' || cinza || '">'
    || case when mn_ocultas > 0 then mn_ocultas || case when mn_ocultas = 1 then ' vencida já lembrada nesta semana (volta 1x por semana). ' else ' vencidas já lembradas nesta semana (voltam 1x por semana). ' end else '' end
    || 'Próximas: todo dia. Vencidas: no dia e depois 1x por semana.'
    || coalesce(' Situação de ' || to_char(mn_em at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24:MI') || '.', '') || '</td></tr>'
    -- botões e rodapé
    || '<tr><td style="padding:16px 22px 20px">'
    || '<a href="' || site || '/area/demandas.html#acompanhamento" style="display:inline-block;background:#f5b800;color:#111214;text-decoration:none;font-weight:bold;padding:10px 16px;margin:0 8px 8px 0">Abrir as demandas</a>'
    || '<a href="' || site || '/area/art.html" style="display:inline-block;background:#111214;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 16px;margin:0 8px 8px 0">Abrir o Controle de ART</a>'
    || '<a href="' || site || '/area/veiculos.html" style="display:inline-block;background:#111214;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 16px;margin:0 8px 8px 0">Abrir as manutenções</a>'
    || '</td></tr>'
    || '<tr><td style="padding:12px 22px 18px;border-top:1px solid #e6e6e6;font-size:11px;color:#8a8d92">Informativo automático da área restrita, todo dia às 7h, enquanto houver demanda em andamento, ART pedindo ação, acerto de caixa a lembrar (dias 17 a 20) ou manutenção a avisar. O banner do dia vai também em anexo.</td></tr>'
    || '</table></div>';

  if p_enviar then
    perform public.enviar_aviso(assunto, texto, html, null,
      jsonb_build_array(jsonb_build_object('path', banner, 'filename', 'informativo-' || to_char(hoje, 'YYYY-MM-DD') || '.jpg')));
  end if;
  return assunto || E'\n\n' || texto;
end $$;

revoke all on function public.contato_para_demanda(), public.enviar_aviso(text, text, text, text, jsonb),
  public.informativo_diario(boolean) from public, anon, authenticated;

-- Agenda do informativo: 10h UTC = 7h em Brasília (substitui o antigo resumo só das demandas)
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      create extension pg_cron;
    exception when others then
      raise notice 'pg_cron indisponível (%): sem o informativo diário automático.', sqlerrm;
    end;
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'resumo-diario-demandas') then
      perform cron.unschedule('resumo-diario-demandas');
    end if;
    perform cron.schedule('informativo-diario', '0 10 * * *', 'select public.informativo_diario()');
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Lançamento dividido em mais de uma categoria (ex.: uma compra no Mercado Livre com um item da casa e um pessoal):
-- [{ "valor": 120.00, "categoria": "Casa", "subcategoria": "Móveis e utensílios", "conta": "casal" }, ...]
-- No ajuste (lançamentos do projeto e das faturas) e no próprio gasto lançado pelo site. As somas por categoria, por
-- essencial e por conta usam as partes, na proporção do valor de cada uma.
alter table public.financas_ajustes add column if not exists partes jsonb;
alter table public.financas_gastos add column if not exists partes jsonb;
do $$
declare t text;
begin
  foreach t in array array['financas_ajustes', 'financas_gastos'] loop
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_partes_check');
    execute format('alter table public.%I add constraint %I check (partes is null or (jsonb_typeof(partes) = ''array'' and jsonb_array_length(partes) between 2 and 8))', t, t || '_partes_check');
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Permissões que o Supabase dá por padrão e o site não usa: TRUNCATE (apaga a tabela inteira e não passa pelo RLS),
-- TRIGGER e REFERENCES. Ficam só com o service_role; o RLS continua decidindo o que cada pessoa lê e grava.
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t);
  end loop;
end $$;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Plano de aportes com datas: quanto cada pessoa (perfil_id) aporta por mês em cada destino, a partir de um mês.
-- O valor de um mês é, em cada destino, o do degrau com a maior data "a partir de" até aquele mês; os destinos somam.
-- Valor zero a partir de um mês pausa os aportes naquele destino.
create table if not exists public.planos_aporte (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  destino       text not null check (length(trim(destino)) between 1 and 80),
  valor         numeric(12, 2) not null check (valor >= 0),
  vigente_desde date not null check (extract(day from vigente_desde) = 1),
  criado_em     timestamptz not null default now(),
  criado_por    uuid default auth.uid() references auth.users (id) on delete set null
);
create unique index if not exists planos_aporte_degrau_key on public.planos_aporte (perfil_id, lower(trim(destino)), vigente_desde);

-- Caixinhas de provisão para gastos futuros (IPTU, IPVA, seguro, viagem, casa...).
--   dono: pessoal (de quem cadastrou, perfil_id) ou casal (dos dois; aparece nos dois painéis)
--   tipo: recorrente (repete todo ano; "Paguei" zera o saldo e leva a data alvo um ano à frente) ou meta (única)
--   saldo e saldo_em: o saldo informado e a data; o site soma os depósitos e tira os gastos pagos com a caixinha
--     lançados depois dessa data. inicio: começo do período (para saber se está em dia ou atrasada)
--   divisao (só casal): 50/50, renda (proporcional às entradas do mês de cada um) ou fixo (parte = % de quem cadastrou)
create table if not exists public.caixinhas (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 1 and 80),
  dono          text not null default 'pessoal' check (dono in ('pessoal', 'casal')),
  tipo          text not null default 'meta' check (tipo in ('recorrente', 'meta')),
  meta          numeric(12, 2) not null check (meta > 0),
  data_alvo     date not null,
  inicio        date not null default current_date,
  saldo         numeric(12, 2) not null default 0 check (saldo >= 0),
  saldo_em      date,
  divisao       text not null default 'renda' check (divisao in ('50/50', 'renda', 'fixo')),
  parte         numeric(5, 2) check (parte is null or parte between 0 and 100),
  ativa         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  criado_por    uuid default auth.uid() references auth.users (id) on delete set null
);
create index if not exists caixinhas_perfil_idx on public.caixinhas (perfil_id);
-- Momento em que o saldo foi informado: um depósito ou gasto do mesmo dia lançado depois dele soma (ou tira) do saldo
alter table public.caixinhas add column if not exists saldo_atualizado timestamptz;
-- Aporte mensal fixo (opcional): quanto guardar todo mês, no lugar de dividir o que falta pelos meses até a data
alter table public.caixinhas add column if not exists aporte_mensal numeric(12, 2) check (aporte_mensal is null or aporte_mensal > 0);
-- Aporte inicial de cada pessoa nas do casal ({ perfil_id: valor }): o que cada um já tinha posto antes de lançar no site
alter table public.caixinhas add column if not exists aportes_iniciais jsonb not null default '{}'::jsonb
  check (jsonb_typeof(aportes_iniciais) = 'object');

drop trigger if exists caixinhas_atualizado_em on public.caixinhas;
create trigger caixinhas_atualizado_em before update on public.caixinhas
  for each row execute function public.tocar_atualizado_em();

-- Gasto ligado a uma caixinha. Na categoria "Caixinhas" é um depósito nela (sai do caixa na linha própria, não é gasto);
-- em outra categoria foi pago com o dinheiro dela (não entra nos gastos nem no caixa do mês, só tira do saldo).
alter table public.financas_gastos add column if not exists caixinha_id uuid references public.caixinhas (id) on delete set null;
-- Desejo ligado a uma caixinha: o "já guardado" vem do saldo dela
alter table public.financas_desejos add column if not exists caixinha_id uuid references public.caixinhas (id) on delete set null;
-- Aba Investimentos (onde investir): premissas (Selic, IPCA), ofertas, comparador e divisão do aporte
alter table public.financas_preferencias add column if not exists investir jsonb not null default '{}'::jsonb
  check (jsonb_typeof(investir) = 'object');

-- Mesmo acesso das finanças: a pessoa, quem forma casal com ela e o administrador
alter table public.planos_aporte enable row level security;
alter table public.caixinhas enable row level security;
revoke all on public.planos_aporte, public.caixinhas from anon;
grant select, insert, update, delete on public.planos_aporte, public.caixinhas to authenticated, service_role;
revoke truncate, trigger, references on public.planos_aporte, public.caixinhas from authenticated;

drop policy if exists "planos de aporte do proprio perfil" on public.planos_aporte;
create policy "planos de aporte do proprio perfil" on public.planos_aporte
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

drop policy if exists "caixinhas do proprio perfil" on public.caixinhas;
create policy "caixinhas do proprio perfil" on public.caixinhas
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

-- ================================================================ base de clientes e portal do cliente
-- Base de clientes: cada empresa ou pessoa atendida, com os e-mails de quem acompanha pelo site. As demandas, as ARTs
-- acompanhadas e os arquivos se ligam ao cliente; o portal mostra a cada cliente o que é dele.
--
-- Depois do formulário do site, o banco manda ao cliente o convite do Supabase ("Invite user", com o texto de
-- supabase/emails/convite-cliente.html) para criar a senha e acompanhar pela área restrita. Quem aceita entra como
-- Cliente, com dois módulos: Meus pedidos (etapas de cada demanda e o recado do engenheiro) e Arquivos e ARTs (os
-- arquivos disponibilizados para ele e as ARTs que ele acompanha, com o vencimento e o PDF).
-- O convite precisa de: servidor de e-mail próprio no Supabase (Authentication → Emails → SMTP Settings, com o Gmail) e,
-- no Vault, o endereço do projeto e a chave secreta (rodar uma vez no SQL Editor, com os valores no lugar):
--   select vault.create_secret('https://….supabase.co', 'supabase_url', 'Endereço do projeto, para os convites');
--   select vault.create_secret('sb_secret_…', 'service_role_key', 'Chave secreta, para os convites de clientes');
-- Sem essas duas chaves nenhum convite sai (o resto funciona normalmente).

create table if not exists public.clientes (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null check (length(nome) between 1 and 160),
  documento     text check (documento is null or length(documento) <= 30),
  emails        text[] not null default '{}',
  telefone      text check (telefone is null or length(telefone) <= 40),
  cidade        text check (cidade is null or length(cidade) <= 80),
  uf            text check (uf is null or uf ~ '^[A-Z]{2}$'),
  observacao    text check (observacao is null or length(observacao) <= 2000),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists clientes_emails_idx on public.clientes using gin (emails);

create or replace function public.clientes_normalizar() returns trigger
language plpgsql as $$
begin
  new.nome := btrim(new.nome);
  new.documento := nullif(btrim(new.documento), '');
  new.uf := nullif(upper(btrim(new.uf)), '');
  new.emails := coalesce(array(select distinct lower(btrim(e)) from unnest(new.emails) as e
                               where btrim(e) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), '{}');
  return new;
end $$;
drop trigger if exists clientes_normalizar on public.clientes;
create trigger clientes_normalizar before insert or update on public.clientes
  for each row execute function public.clientes_normalizar();
drop trigger if exists clientes_atualizado_em on public.clientes;
create trigger clientes_atualizado_em before update on public.clientes
  for each row execute function public.tocar_atualizado_em();

alter table public.clientes enable row level security;
revoke all on public.clientes from anon;
grant select, insert, update, delete on public.clientes to authenticated, service_role;
revoke truncate, trigger, references on public.clientes from authenticated;
drop policy if exists "clientes - equipe" on public.clientes;
create policy "clientes - equipe" on public.clientes
  for all to authenticated
  using ((select public.pode('demandas')) or (select public.pode('art')))
  with check ((select public.pode('demandas')) or (select public.pode('art')));

-- Clientes da base ligados ao e-mail de quem está logado
create or replace function public.meus_clientes() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select c.id from public.clientes c
   where coalesce(auth.jwt() ->> 'email', '') <> '' and lower(auth.jwt() ->> 'email') = any (c.emails);
$$;
revoke all on function public.meus_clientes() from public, anon;
grant execute on function public.meus_clientes() to authenticated, service_role;

-- Demandas: cliente da base, recado que o cliente vê no acompanhamento e a data do último convite
alter table public.demandas add column if not exists cliente_id uuid references public.clientes (id) on delete set null;
alter table public.demandas add column if not exists nota_cliente text;
alter table public.demandas drop constraint if exists demandas_nota_cliente_check;
alter table public.demandas add constraint demandas_nota_cliente_check check (nota_cliente is null or length(nota_cliente) <= 2000);
alter table public.demandas add column if not exists convidado_em timestamptz;
create index if not exists demandas_email_idx on public.demandas (lower(email));

-- Demanda nova (inclusive a do formulário do site) com o e-mail de um cliente da base: liga sozinha a ele
create or replace function public.demanda_ligar_cliente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.cliente_id is null and coalesce(btrim(new.email), '') <> '' then
    select id into new.cliente_id from public.clientes where lower(btrim(new.email)) = any (emails) order by criado_em limit 1;
  end if;
  return new;
end $$;
drop trigger if exists demandas_ligar_cliente on public.demandas;
create trigger demandas_ligar_cliente before insert on public.demandas
  for each row execute function public.demanda_ligar_cliente();

-- ARTs acompanhadas por um cliente: aparecem no portal dele (com o PDF) e, se marcado, ele recebe um e-mail
-- aviso_dias antes do fim previsto (rotina diária do GitHub, ferramentas/avisos-clientes.mjs, pelo Gmail)
alter table public.arts add column if not exists cliente_id uuid references public.clientes (id) on delete set null;
alter table public.arts add column if not exists acompanhada boolean not null default false;
alter table public.arts add column if not exists aviso_cliente boolean not null default false;
alter table public.arts add column if not exists aviso_dias integer not null default 30;
alter table public.arts drop constraint if exists arts_aviso_dias_check;
alter table public.arts add constraint arts_aviso_dias_check check (aviso_dias between 1 and 365);
alter table public.arts add column if not exists aviso_emails text[] not null default '{}';
alter table public.arts add column if not exists aviso_enviado_em timestamptz;
create index if not exists arts_cliente_idx on public.arts (cliente_id) where acompanhada;

-- Mudou o fim previsto (prorrogação) ou o prazo do aviso: o aviso ao cliente volta a valer para a data nova
create or replace function public.arts_rearmar_aviso() returns trigger
language plpgsql as $$
begin
  if new.fim is distinct from old.fim or new.aviso_dias is distinct from old.aviso_dias
     or (new.aviso_cliente and not old.aviso_cliente) then
    new.aviso_enviado_em := null;
  end if;
  return new;
end $$;
drop trigger if exists arts_rearmar_aviso on public.arts;
create trigger arts_rearmar_aviso before update on public.arts
  for each row execute function public.arts_rearmar_aviso();

-- Arquivos disponibilizados para cada cliente (pelo e-mail ou pelo cliente da base), ligados ou não a uma demanda
create table if not exists public.arquivos_cliente (
  id          uuid primary key default gen_random_uuid(),
  email       text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  cliente_id  uuid references public.clientes (id) on delete cascade,
  demanda_id  uuid references public.demandas (id) on delete set null,
  nome        text not null check (length(nome) between 1 and 200),
  descricao   text check (descricao is null or length(descricao) <= 500),
  caminho     text not null unique,
  tamanho     bigint,
  tipo        text,
  criado_em   timestamptz not null default now(),
  baixado_em  timestamptz,
  downloads   integer not null default 0,
  check (email is not null or cliente_id is not null)
);
create index if not exists arquivos_cliente_email_idx on public.arquivos_cliente (email);
create index if not exists arquivos_cliente_cliente_idx on public.arquivos_cliente (cliente_id);
create index if not exists arquivos_cliente_demanda_idx on public.arquivos_cliente (demanda_id);

create or replace function public.arquivos_cliente_normalizar() returns trigger
language plpgsql as $$
begin
  new.email := nullif(lower(btrim(new.email)), '');
  new.nome := btrim(new.nome);
  new.descricao := nullif(btrim(new.descricao), '');
  return new;
end $$;
drop trigger if exists arquivos_cliente_normalizar on public.arquivos_cliente;
create trigger arquivos_cliente_normalizar before insert or update on public.arquivos_cliente
  for each row execute function public.arquivos_cliente_normalizar();

alter table public.arquivos_cliente enable row level security;
revoke all on public.arquivos_cliente from anon;
grant select, insert, update, delete on public.arquivos_cliente to authenticated, service_role;
revoke truncate, trigger, references on public.arquivos_cliente from authenticated;

-- O arquivo é do cliente logado? (pelo e-mail dele ou pelo cliente da base em que o e-mail dele está)
create or replace function public.arquivo_e_meu(p_email text, p_cliente uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'email', '') <> ''
     and (p_email = lower(auth.jwt() ->> 'email') or p_cliente in (select public.meus_clientes()));
$$;
revoke all on function public.arquivo_e_meu(text, uuid) from public, anon;
grant execute on function public.arquivo_e_meu(text, uuid) to authenticated, service_role;

-- Quem tem o Controle de demandas envia e apaga; o cliente só vê os dele
drop policy if exists "arquivos do cliente - equipe" on public.arquivos_cliente;
create policy "arquivos do cliente - equipe" on public.arquivos_cliente
  for all to authenticated
  using ((select public.pode('demandas')))
  with check ((select public.pode('demandas')));

drop policy if exists "arquivos do cliente - o proprio cliente" on public.arquivos_cliente;
create policy "arquivos do cliente - o proprio cliente" on public.arquivos_cliente
  for select to authenticated
  using ((select public.pode('arquivos')) and public.arquivo_e_meu(email, cliente_id));

-- Armazenamento privado dos arquivos (até 50 MB cada, qualquer tipo)
insert into storage.buckets (id, name, public, file_size_limit)
values ('clientes', 'clientes', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "arquivos dos clientes - equipe" on storage.objects;
create policy "arquivos dos clientes - equipe" on storage.objects
  for all to authenticated
  using (bucket_id = 'clientes' and (select public.pode('demandas')))
  with check (bucket_id = 'clientes' and (select public.pode('demandas')));

drop policy if exists "arquivos dos clientes - o cliente baixa" on storage.objects;
create policy "arquivos dos clientes - o cliente baixa" on storage.objects
  for select to authenticated
  using (bucket_id = 'clientes' and (select public.pode('arquivos'))
    and exists (select 1 from public.arquivos_cliente a where a.caminho = name and public.arquivo_e_meu(a.email, a.cliente_id)));

-- O cliente baixa o PDF das ARTs que acompanha (a função lê as ARTs por cima das regras de acesso, que ele não tem)
create or replace function public.pdf_de_art_minha(p_caminho text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.arts a
                  where a.pdf_path = p_caminho and a.acompanhada and a.baixa_data is null and coalesce(a.acao, '') <> 'arquivada'
                    and a.cliente_id in (select public.meus_clientes()));
$$;
revoke all on function public.pdf_de_art_minha(text) from public, anon;
grant execute on function public.pdf_de_art_minha(text) to authenticated, service_role;

drop policy if exists "pdfs das arts - o cliente baixa" on storage.objects;
create policy "pdfs das arts - o cliente baixa" on storage.objects
  for select to authenticated
  using (bucket_id = 'arts' and (select public.pode('arquivos')) and public.pdf_de_art_minha(name));

-- Pedidos do cliente logado: só as colunas que ele pode ver (sem observações nem prazos internos)
drop function if exists public.meus_pedidos();
create or replace function public.meus_pedidos()
returns table (id uuid, titulo text, servico text, etapa text, valor numeric, recebida_em date, proposta_em date,
               aprovada_em date, concluida_em date, nota_cliente text, atualizado_em timestamptz, art_numero text)
language sql stable security definer set search_path = '' as $$
  select d.id, d.titulo, d.servico, d.etapa, case when d.etapa <> 'recebida' then d.valor end, d.recebida_em, d.proposta_em,
         d.aprovada_em, d.concluida_em, d.nota_cliente, d.atualizado_em, a.numero
    from public.demandas d
    left join public.arts a on a.id = d.art_id
   where (select public.pode('pedidos'))
     and coalesce(auth.jwt() ->> 'email', '') <> ''
     and (lower(d.email) = lower(auth.jwt() ->> 'email') or d.cliente_id in (select public.meus_clientes()))
   order by d.recebida_em desc, d.criado_em desc;
$$;

-- ARTs que o cliente logado acompanha (sem as baixadas e as arquivadas)
drop function if exists public.minhas_arts();
create or replace function public.minhas_arts()
returns table (id uuid, numero text, crea text, local text, endereco text, observacao text, inicio date, fim date,
               pdf_path text, aviso_cliente boolean, aviso_dias integer)
language sql stable security definer set search_path = '' as $$
  select a.id, a.numero, a.crea, a.local, a.endereco, a.observacao, a.inicio, a.fim, a.pdf_path, a.aviso_cliente, a.aviso_dias
    from public.arts a
   where (select public.pode('arquivos'))
     and a.acompanhada and a.baixa_data is null and coalesce(a.acao, '') <> 'arquivada'
     and a.cliente_id in (select public.meus_clientes())
   order by a.fim nulls last, a.numero;
$$;

-- O cliente baixou um arquivo: guarda quando e quantas vezes (o download do administrador não conta)
create or replace function public.registrar_download(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.arquivos_cliente
     set downloads = downloads + 1, baixado_em = now()
   where id = p_id and public.arquivo_e_meu(email, cliente_id) and not public.pode('demandas');
$$;

-- Convite para o cliente criar a senha (e-mail "Invite user" do Supabase). Devolve: enviado, ja_tem_conta,
-- sem_configuracao ou email_invalido. Chamado sozinho depois de cada pedido do site e pelos botões das demandas e clientes.
create or replace function public.convidar_cliente(p_email text, p_nome text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_url   text;
  v_chave text;
  v_site  text;
begin
  -- Pelo site (sem login) só o gatilho do formulário chama; logado, só quem tem o Controle de demandas ou de ART
  if auth.uid() is not null and not (public.pode('demandas') or public.pode('art')) then
    raise exception 'Sem permissão para convidar clientes.';
  end if;
  -- Sem login, só o gatilho do formulário do site convida (nunca uma chamada direta pela internet)
  if auth.uid() is null and coalesce(auth.role(), '') = 'anon' and pg_trigger_depth() = 0 then
    raise exception 'Sem permissão para convidar clientes.';
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return 'email_invalido';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    return 'ja_tem_conta';
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'supabase_url' limit 1;
  select decrypted_secret into v_chave from vault.decrypted_secrets where name = 'service_role_key' limit 1;
  select decrypted_secret into v_site from vault.decrypted_secrets where name = 'site_url' limit 1;
  if coalesce(v_url, '') = '' or coalesce(v_chave, '') = '' then
    return 'sem_configuracao';
  end if;
  v_site := rtrim(coalesce(nullif(v_site, ''), 'https://mvzanette.github.io'), '/');
  perform net.http_post(
    url := rtrim(v_url, '/') || '/auth/v1/invite',
    body := jsonb_build_object('email', v_email,
      'data', jsonb_strip_nulls(jsonb_build_object('nome', nullif(btrim(coalesce(p_nome, '')), ''), 'convite', 'cliente'))),
    params := jsonb_build_object('redirect_to', v_site || '/area-restrita.html'),
    -- A chave nova (sb_secret_…) vai só no apikey; a antiga (service_role, JWT) também no Authorization
    headers := jsonb_build_object('apikey', v_chave, 'Content-Type', 'application/json')
      || case when v_chave like 'sb\_%' then '{}'::jsonb else jsonb_build_object('Authorization', 'Bearer ' || v_chave) end,
    timeout_milliseconds := 15000);
  update public.demandas set convidado_em = now() where lower(email) = v_email;
  return 'enviado';
end $$;

-- Quem da lista de e-mails já tem conta no site (para os botões de convite)
create or replace function public.emails_com_conta(p_emails text[]) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(lower(u.email)), '{}') from auth.users u
   where (public.pode('demandas') or public.pode('art')) and lower(u.email) = any (p_emails);
$$;

revoke all on function public.convidar_cliente(text, text) from public, anon;
revoke all on function public.meus_pedidos() from public, anon;
revoke all on function public.minhas_arts() from public, anon;
revoke all on function public.registrar_download(uuid) from public, anon;
revoke all on function public.emails_com_conta(text[]) from public, anon;
grant execute on function public.convidar_cliente(text, text), public.meus_pedidos(), public.minhas_arts(),
  public.registrar_download(uuid), public.emails_com_conta(text[]) to authenticated, service_role;

-- Cada pedido do site convida o cliente (depois de virar demanda: os gatilhos rodam em ordem alfabética, por isso o nome)
create or replace function public.contato_convidar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.convidar_cliente(new.email, new.nome);
  return new;
exception when others then
  raise warning 'Contato guardado, mas o convite não saiu: %', sqlerrm;
  return new;
end $$;
revoke all on function public.contato_convidar() from public, anon, authenticated;

drop trigger if exists contatos_por_ultimo_convite on public.contatos;
create trigger contatos_por_ultimo_convite after insert on public.contatos
  for each row execute function public.contato_convidar();

-- ================================================================ manutenções (antes "veículos pessoais")
-- Controle dos itens de cada pessoa que pedem manutenção periódica (carro, moto, trator, bike, filtro de água,
-- ar-condicionado, casa...; as tabelas continuam com o nome veiculos*): marcadores (leituras de km e horas),
-- manutenção preventiva (por tempo, km ou horas, o que vencer primeiro), serviços e troca de peças, despesas e as notas
-- fiscais anexadas. Os avisos aparecem no site (início, tarefas pendentes e no próprio módulo) e por e-mail
-- (.github/workflows/alertas-veiculos.yml, todo dia às 7h30). As contas ficam em area/veiculos-regras.js.
-- Itens. medidor: tempo (só por tempo, sem leitura: bike, filtro, casa...), km, horas (trator, barco, gerador, máquina) ou os dois
create table if not exists public.veiculos (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  nome          text not null check (char_length(nome) between 1 and 80),
  tipo          text not null default 'carro' check (tipo in ('carro', 'moto', 'caminhonete', 'caminhao', 'trator', 'barco', 'gerador', 'maquina', 'bicicleta', 'esporte', 'piscina', 'filtro', 'ar_condicionado', 'eletrodomestico', 'casa', 'jardim', 'equipamento', 'eletronico', 'outro')),
  marca         text check (char_length(marca) <= 60),
  modelo        text check (char_length(modelo) <= 80),
  ano           text check (char_length(ano) <= 20),
  placa         text check (char_length(placa) <= 20),
  chassi        text check (char_length(chassi) <= 40),
  renavam       text check (char_length(renavam) <= 30),
  combustivel   text check (char_length(combustivel) <= 30),
  medidor       text not null default 'km' check (medidor in ('tempo', 'km', 'horas', 'ambos')),
  aquisicao     date,
  observacao    text check (char_length(observacao) <= 2000),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists veiculos_perfil_idx on public.veiculos (perfil_id);

-- Marcadores: leitura do hodômetro (km) e/ou do horímetro (horas) numa data. Pelo menos uma leitura a cada 3 meses.
create table if not exists public.veiculos_marcadores (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null references public.perfis (id) on delete cascade,
  veiculo_id uuid not null references public.veiculos (id) on delete cascade,
  data       date not null,
  km         numeric(12, 1) check (km >= 0),
  horas      numeric(12, 1) check (horas >= 0),
  observacao text check (char_length(observacao) <= 300),
  criado_em  timestamptz not null default now(),
  check (km is not null or horas is not null)
);
create index if not exists veiculos_marcadores_veiculo_idx on public.veiculos_marcadores (veiculo_id, data);

-- Preventivas: o que fazer e a cada quanto (meses, km e/ou horas; vale o que vencer primeiro), com a antecedência do
-- aviso. ultima_*: a última vez feita antes de usar o site (depois, vale o último serviço ligado a esta preventiva).
create table if not exists public.veiculos_planos (
  id              uuid primary key default gen_random_uuid(),
  perfil_id       uuid not null references public.perfis (id) on delete cascade,
  veiculo_id      uuid not null references public.veiculos (id) on delete cascade,
  nome            text not null check (char_length(nome) between 1 and 120),
  intervalo_meses numeric(6, 1) check (intervalo_meses > 0),
  intervalo_km    numeric(12, 1) check (intervalo_km > 0),
  intervalo_horas numeric(12, 1) check (intervalo_horas > 0),
  aviso_dias      integer check (aviso_dias >= 0),
  aviso_km        numeric(12, 1) check (aviso_km >= 0),
  aviso_horas     numeric(12, 1) check (aviso_horas >= 0),
  ultima_data     date,
  ultima_km       numeric(12, 1) check (ultima_km >= 0),
  ultima_horas    numeric(12, 1) check (ultima_horas >= 0),
  observacao      text check (char_length(observacao) <= 1000),
  ativo           boolean not null default true,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  check (intervalo_meses is not null or intervalo_km is not null or intervalo_horas is not null)
);
create index if not exists veiculos_planos_veiculo_idx on public.veiculos_planos (veiculo_id);

-- Serviços, troca de peças e despesas. tipo: preventiva · corretiva · peca (troca de peça) · despesa (combustível, IPVA,
-- seguro...). planos: as preventivas que este serviço cumpriu (reiniciam a contagem). itens: [{ "descricao", "qtd", "valor" }]
create table if not exists public.veiculos_servicos (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null references public.perfis (id) on delete cascade,
  veiculo_id  uuid not null references public.veiculos (id) on delete cascade,
  data        date not null,
  tipo        text not null default 'preventiva' check (tipo in ('preventiva', 'corretiva', 'peca', 'despesa')),
  categoria   text check (char_length(categoria) <= 60),
  descricao   text not null check (char_length(descricao) between 1 and 200),
  km          numeric(12, 1) check (km >= 0),
  horas       numeric(12, 1) check (horas >= 0),
  valor       numeric(12, 2) check (valor >= 0),
  fornecedor  text check (char_length(fornecedor) <= 120),
  nota        text check (char_length(nota) <= 60),
  planos      uuid[] not null default '{}',
  itens       jsonb not null default '[]'::jsonb check (jsonb_typeof(itens) = 'array'),
  observacao  text check (char_length(observacao) <= 2000),
  criado_em   timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists veiculos_servicos_veiculo_idx on public.veiculos_servicos (veiculo_id, data);

-- Notas fiscais, fotos e documentos (do serviço ou do veículo: CRLV, manual, apólice). O arquivo fica no espaço "veiculos".
create table if not exists public.veiculos_anexos (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null references public.perfis (id) on delete cascade,
  veiculo_id uuid not null references public.veiculos (id) on delete cascade,
  servico_id uuid references public.veiculos_servicos (id) on delete cascade,
  nome       text not null check (char_length(nome) between 1 and 200),
  descricao  text check (char_length(descricao) <= 200),
  caminho    text not null check (char_length(caminho) <= 400),
  tamanho    bigint,
  tipo       text check (char_length(tipo) <= 120),
  criado_em  timestamptz not null default now()
);
create index if not exists veiculos_anexos_veiculo_idx on public.veiculos_anexos (veiculo_id);

-- Compartilhado com (ids de perfis) e o gasto lançado nas Finanças pessoais a partir do serviço ou despesa
alter table public.veiculos add column if not exists compartilhado_com uuid[] not null default '{}';
alter table public.veiculos_servicos add column if not exists gasto_id uuid references public.financas_gastos (id) on delete set null;

-- Quem vê: o dono (com o módulo "veiculos"), as pessoas com quem ele compartilhou o veículo (também com o módulo) e o
-- administrador. Cadastrar, alterar e compartilhar o veículo: o dono e o administrador. Leituras, preventivas, serviços,
-- despesas e notas: todos que veem o veículo.
create or replace function public.veiculos_acesso(alvo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_adm() or (public.pode('veiculos') and exists (
    select 1 from public.perfis eu where eu.user_id = auth.uid() and eu.situacao = 'ativo' and eu.id = alvo));
$$;

create or replace function public.veiculo_visivel(p_veiculo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_adm() or (public.pode('veiculos') and exists (
    select 1 from public.veiculos v
      join public.perfis eu on eu.user_id = auth.uid() and eu.situacao = 'ativo'
     where v.id = p_veiculo and (v.perfil_id = eu.id or eu.id = any (v.compartilhado_com))));
$$;

-- O mesmo para a pasta das notas e fotos (o nome da pasta é o id do veículo)
create or replace function public.veiculo_visivel_pasta(pasta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when pasta ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then public.veiculo_visivel(pasta::uuid) else false end;
$$;

-- Pessoas com quem dá para compartilhar um veículo: as que usam o módulo (só o primeiro nome)
create or replace function public.pessoas_veiculos() returns table (id uuid, nome text)
language sql stable security definer set search_path = '' as $$
  select p.id, coalesce(nullif(split_part(p.nome, ' ', 1), ''), split_part(p.email, '@', 1))
    from public.perfis p
   where public.pode('veiculos') and p.situacao = 'ativo' and (p.papel = 'adm' or 'veiculos' = any (p.modulos))
   order by 2;
$$;

revoke all on function public.veiculos_acesso(uuid), public.veiculo_visivel(uuid), public.veiculo_visivel_pasta(text),
  public.pessoas_veiculos() from public, anon;
grant execute on function public.veiculos_acesso(uuid), public.veiculo_visivel(uuid), public.veiculo_visivel_pasta(text),
  public.pessoas_veiculos() to authenticated, service_role;

-- Avisos já mandados por e-mail, por pessoa (a rotina diária não repete o mesmo aviso). Só o service_role grava.
create table if not exists public.veiculos_avisos (
  chave      text primary key check (char_length(chave) <= 300),
  perfil_id  uuid references public.perfis (id) on delete cascade,
  enviado_em timestamptz not null default now()
);

drop trigger if exists veiculos_atualizado_em on public.veiculos;
create trigger veiculos_atualizado_em before update on public.veiculos
  for each row execute function public.tocar_atualizado_em();
drop trigger if exists veiculos_planos_atualizado_em on public.veiculos_planos;
create trigger veiculos_planos_atualizado_em before update on public.veiculos_planos
  for each row execute function public.tocar_atualizado_em();
drop trigger if exists veiculos_servicos_atualizado_em on public.veiculos_servicos;
create trigger veiculos_servicos_atualizado_em before update on public.veiculos_servicos
  for each row execute function public.tocar_atualizado_em();

-- O registro filho tem sempre o mesmo dono do veículo (ninguém pendura um registro no veículo de outra pessoa)
create or replace function public.veiculos_mesmo_dono() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select v.perfil_id into new.perfil_id from public.veiculos v where v.id = new.veiculo_id;
  if new.perfil_id is null then raise exception 'Veículo não encontrado.'; end if;
  return new;
end $$;
revoke all on function public.veiculos_mesmo_dono() from public, anon, authenticated;
drop trigger if exists veiculos_marcadores_dono on public.veiculos_marcadores;
create trigger veiculos_marcadores_dono before insert or update on public.veiculos_marcadores
  for each row execute function public.veiculos_mesmo_dono();
drop trigger if exists veiculos_planos_dono on public.veiculos_planos;
create trigger veiculos_planos_dono before insert or update on public.veiculos_planos
  for each row execute function public.veiculos_mesmo_dono();
drop trigger if exists veiculos_servicos_dono on public.veiculos_servicos;
create trigger veiculos_servicos_dono before insert or update on public.veiculos_servicos
  for each row execute function public.veiculos_mesmo_dono();
drop trigger if exists veiculos_anexos_dono on public.veiculos_anexos;
create trigger veiculos_anexos_dono before insert or update on public.veiculos_anexos
  for each row execute function public.veiculos_mesmo_dono();

alter table public.veiculos enable row level security;
alter table public.veiculos_marcadores enable row level security;
alter table public.veiculos_planos enable row level security;
alter table public.veiculos_servicos enable row level security;
alter table public.veiculos_anexos enable row level security;
alter table public.veiculos_avisos enable row level security;
revoke all on public.veiculos, public.veiculos_marcadores, public.veiculos_planos, public.veiculos_servicos,
  public.veiculos_anexos, public.veiculos_avisos from anon;
grant select, insert, update, delete on public.veiculos, public.veiculos_marcadores, public.veiculos_planos,
  public.veiculos_servicos, public.veiculos_anexos to authenticated, service_role;
grant select, insert, update, delete on public.veiculos_avisos to service_role;
revoke truncate, trigger, references on public.veiculos, public.veiculos_marcadores, public.veiculos_planos,
  public.veiculos_servicos, public.veiculos_anexos, public.veiculos_avisos from authenticated;

drop policy if exists "veiculos do proprio perfil" on public.veiculos;
drop policy if exists "veiculos - ver" on public.veiculos;
create policy "veiculos - ver" on public.veiculos
  for select to authenticated using (public.veiculos_acesso(perfil_id) or public.veiculo_visivel(id));
drop policy if exists "veiculos - cadastrar" on public.veiculos;
create policy "veiculos - cadastrar" on public.veiculos
  for insert to authenticated with check (public.veiculos_acesso(perfil_id));
drop policy if exists "veiculos - alterar" on public.veiculos;
create policy "veiculos - alterar" on public.veiculos
  for update to authenticated using (public.veiculos_acesso(perfil_id)) with check (public.veiculos_acesso(perfil_id));
drop policy if exists "veiculos - excluir" on public.veiculos;
create policy "veiculos - excluir" on public.veiculos
  for delete to authenticated using (public.veiculos_acesso(perfil_id));
drop policy if exists "marcadores do proprio perfil" on public.veiculos_marcadores;
drop policy if exists "marcadores de quem ve o veiculo" on public.veiculos_marcadores;
create policy "marcadores de quem ve o veiculo" on public.veiculos_marcadores
  for all to authenticated using (public.veiculo_visivel(veiculo_id)) with check (public.veiculo_visivel(veiculo_id));
drop policy if exists "preventivas do proprio perfil" on public.veiculos_planos;
drop policy if exists "preventivas de quem ve o veiculo" on public.veiculos_planos;
create policy "preventivas de quem ve o veiculo" on public.veiculos_planos
  for all to authenticated using (public.veiculo_visivel(veiculo_id)) with check (public.veiculo_visivel(veiculo_id));
drop policy if exists "servicos do proprio perfil" on public.veiculos_servicos;
drop policy if exists "servicos de quem ve o veiculo" on public.veiculos_servicos;
create policy "servicos de quem ve o veiculo" on public.veiculos_servicos
  for all to authenticated using (public.veiculo_visivel(veiculo_id)) with check (public.veiculo_visivel(veiculo_id));
drop policy if exists "anexos do proprio perfil" on public.veiculos_anexos;
drop policy if exists "anexos de quem ve o veiculo" on public.veiculos_anexos;
create policy "anexos de quem ve o veiculo" on public.veiculos_anexos
  for all to authenticated using (public.veiculo_visivel(veiculo_id)) with check (public.veiculo_visivel(veiculo_id));

-- Notas fiscais e fotos: PDF, imagem ou XML da NF-e, até 20 MB, uma pasta por veículo (nome da pasta = id do veículo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('veiculos', 'veiculos', false, 20971520,
        '{application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,application/xml,text/xml}')
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "notas dos veiculos - ler" on storage.objects;
create policy "notas dos veiculos - ler" on storage.objects
  for select to authenticated
  using (bucket_id = 'veiculos' and public.veiculo_visivel_pasta((storage.foldername(name))[1]));
drop policy if exists "notas dos veiculos - enviar" on storage.objects;
create policy "notas dos veiculos - enviar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'veiculos' and public.veiculo_visivel_pasta((storage.foldername(name))[1]));
drop policy if exists "notas dos veiculos - apagar" on storage.objects;
create policy "notas dos veiculos - apagar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'veiculos' and public.veiculo_visivel_pasta((storage.foldername(name))[1]));

-- Planos de manutenção dos veículos: um conjunto de atividades (detalhado, ex.: a tabela do manual) ou um item só
-- (simples, ex.: "Manutenção preventiva 5.000 km"). Cada atividade é uma preventiva (veiculos_planos) com ação
-- (inspecionar, trocar, limpar...), intervalo e, se diferente, a 1ª vez. contagem: 'ultima' (o próximo conta da última vez
-- feita) ou 'calendario' (marcas fixas desde o início: inicio + 1ª vez + k × intervalo, como as revisões de concessionária).
-- inicio_*: quando o veículo começou a contar (entrega/0 km); vale para a atividade que ainda não tem nenhuma baixa.
create table if not exists public.veiculos_planos_manutencao (
  id            uuid primary key default gen_random_uuid(),
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  veiculo_id    uuid not null references public.veiculos (id) on delete cascade,
  nome          text not null check (char_length(nome) between 1 and 120),
  tipo          text not null default 'detalhado' check (tipo in ('simples', 'detalhado')),
  contagem      text not null default 'ultima' check (contagem in ('ultima', 'calendario')),
  inicio_data   date,
  inicio_km     numeric(12, 1) check (inicio_km >= 0),
  inicio_horas  numeric(12, 1) check (inicio_horas >= 0),
  fonte         text check (char_length(fonte) <= 300),
  observacao    text check (char_length(observacao) <= 2000),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists veiculos_planos_manutencao_veiculo_idx on public.veiculos_planos_manutencao (veiculo_id);

alter table public.veiculos_planos add column if not exists plano_manutencao_id uuid
  references public.veiculos_planos_manutencao (id) on delete cascade;
alter table public.veiculos_planos add column if not exists acao text;
alter table public.veiculos_planos add column if not exists primeira_meses numeric(6, 1);
alter table public.veiculos_planos add column if not exists primeira_km numeric(12, 1);
alter table public.veiculos_planos add column if not exists primeira_horas numeric(12, 1);
alter table public.veiculos_planos add column if not exists ordem integer;
alter table public.veiculos_planos drop constraint if exists veiculos_planos_acao_check;
alter table public.veiculos_planos add constraint veiculos_planos_acao_check
  check (acao is null or acao in ('inspecionar', 'trocar', 'limpar', 'ajustar', 'lubrificar', 'completar', 'revisar', 'outro'));
alter table public.veiculos_planos drop constraint if exists veiculos_planos_primeira_check;
alter table public.veiculos_planos add constraint veiculos_planos_primeira_check
  check ((primeira_meses is null or primeira_meses > 0) and (primeira_km is null or primeira_km > 0) and (primeira_horas is null or primeira_horas > 0));
create index if not exists veiculos_planos_plano_manutencao_idx on public.veiculos_planos (plano_manutencao_id);

-- Reprogramar preventiva: nova data escolhida para uma atividade (adiada_para), que vale enquanto a última vez feita
-- continuar a mesma (adiada_ref = "data|km|horas" da última baixa). Com uma nova baixa, volta a regra do plano.
alter table public.veiculos_planos add column if not exists adiada_para date;
alter table public.veiculos_planos add column if not exists adiada_ref text;
alter table public.veiculos_planos add column if not exists adiada_motivo text;
alter table public.veiculos_planos add column if not exists adiada_em date;
alter table public.veiculos_planos drop constraint if exists veiculos_planos_adiada_check;
alter table public.veiculos_planos add constraint veiculos_planos_adiada_check
  check (char_length(adiada_ref) <= 80 and char_length(adiada_motivo) <= 300);

-- Manutenções (12/2026): outros tipos de item (bike, filtro de água, ar-condicionado, casa...) e o controle só por tempo
alter table public.veiculos drop constraint if exists veiculos_tipo_check;
alter table public.veiculos add constraint veiculos_tipo_check check (tipo in ('carro', 'moto', 'caminhonete', 'caminhao', 'trator', 'barco', 'gerador', 'maquina', 'bicicleta', 'esporte', 'piscina', 'filtro', 'ar_condicionado', 'eletrodomestico', 'casa', 'jardim', 'equipamento', 'eletronico', 'outro'));
alter table public.veiculos drop constraint if exists veiculos_medidor_check;
alter table public.veiculos add constraint veiculos_medidor_check check (medidor in ('tempo', 'km', 'horas', 'ambos'));

-- Situação das manutenções de cada pessoa, gravada pela rotina diária (ferramentas/alertas-veiculos.mjs) e lida pelo
-- informativo diário (bloco Manutenções). alertas: [{ gravidade, tipo, item, titulo, texto, vence }]
create table if not exists public.veiculos_resumo (
  perfil_id uuid primary key references public.perfis (id) on delete cascade,
  gerado_em timestamptz not null default now(),
  alertas   jsonb not null default '[]'::jsonb check (jsonb_typeof(alertas) = 'array')
);
alter table public.veiculos_resumo enable row level security;
revoke all on public.veiculos_resumo from anon, authenticated;
grant select, insert, update, delete on public.veiculos_resumo to service_role;

drop trigger if exists veiculos_planos_manutencao_atualizado_em on public.veiculos_planos_manutencao;
create trigger veiculos_planos_manutencao_atualizado_em before update on public.veiculos_planos_manutencao
  for each row execute function public.tocar_atualizado_em();
drop trigger if exists veiculos_planos_manutencao_dono on public.veiculos_planos_manutencao;
create trigger veiculos_planos_manutencao_dono before insert or update on public.veiculos_planos_manutencao
  for each row execute function public.veiculos_mesmo_dono();

alter table public.veiculos_planos_manutencao enable row level security;
revoke all on public.veiculos_planos_manutencao from anon;
grant select, insert, update, delete on public.veiculos_planos_manutencao to authenticated, service_role;
revoke truncate, trigger, references on public.veiculos_planos_manutencao from authenticated;
drop policy if exists "planos de manutencao de quem ve o veiculo" on public.veiculos_planos_manutencao;
create policy "planos de manutencao de quem ve o veiculo" on public.veiculos_planos_manutencao
  for all to authenticated using (public.veiculo_visivel(veiculo_id)) with check (public.veiculo_visivel(veiculo_id));

-- ---------------------------------------------------------------------------------------------------------------
-- Bancos conectados (Open Finance pelo Meu Pluggy, uso pessoal e gratuito). A pessoa conecta os bancos no Meu Pluggy,
-- autoriza o aplicativo dela no painel do Pluggy e cadastra aqui o código de cada conexão (item_id). Uma rotina do
-- GitHub Actions (ferramentas/bancos-pluggy.mjs), com as chaves guardadas só nos secrets, lê os saldos, os cartões,
-- os investimentos e o extrato e grava nas tabelas abaixo. O site só lê; a única coisa que ele altera nos movimentos é
-- a marca de "revisado" (quando as saídas do extrato viram gastos em Importar extrato).
create table if not exists public.bancos_conexoes (
  id                  uuid primary key default gen_random_uuid(),
  perfil_id           uuid not null references public.perfis (id) on delete cascade,
  item_id             text not null unique check (item_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  apelido             text check (apelido is null or length(trim(apelido)) between 1 and 60),
  -- preenchidos pela rotina
  banco               text,
  situacao            text,
  erro                text,
  consentimento_ate   timestamptz,
  banco_atualizado_em timestamptz,
  sincronizado_em     timestamptz,
  criado_em           timestamptz not null default now(),
  criado_por          uuid default auth.uid() references auth.users (id) on delete set null
);
create index if not exists bancos_conexoes_perfil_idx on public.bancos_conexoes (perfil_id);

-- Contas, cartões e investimentos de cada conexão (id: o do Pluggy). Do número da conta fica só o final.
--   conta: saldo da conta · cartao: saldo = fatura atual, com limite e limite disponível · investimento: saldo aplicado
create table if not exists public.bancos_contas (
  id                text primary key,
  conexao_id        uuid not null references public.bancos_conexoes (id) on delete cascade,
  perfil_id         uuid not null references public.perfis (id) on delete cascade,
  tipo              text not null check (tipo in ('conta', 'cartao', 'investimento')),
  subtipo           text,
  nome              text,
  final             text,
  saldo             numeric(14, 2),
  limite            numeric(14, 2),
  limite_disponivel numeric(14, 2),
  vencimento        date,
  dados_em          timestamptz,
  atualizado_em     timestamptz not null default now()
);
create index if not exists bancos_contas_perfil_idx on public.bancos_contas (perfil_id);
-- Investimentos: o que o banco sabe do título (tipo e subtipo do Pluggy, emissor, indexador, percentual e taxa fixa,
-- valor bruto, impostos, valor aplicado, emissão, carência). O saldo é o líquido.
alter table public.bancos_contas add column if not exists detalhes jsonb;

-- Saldo de cada investimento em cada mês (a última leitura do mês fica). Dá o histórico mês a mês da aba
-- Investimentos, mesmo nos meses em que ninguém abriu o site.
create table if not exists public.bancos_posicoes (
  conta_id   text not null references public.bancos_contas (id) on delete cascade,
  mes        text not null check (mes ~ '^\d{4}-\d{2}$'),
  perfil_id  uuid not null references public.perfis (id) on delete cascade,
  saldo      numeric(14, 2) not null,
  data       date not null,
  primary key (conta_id, mes)
);
create index if not exists bancos_posicoes_perfil_idx on public.bancos_posicoes (perfil_id);

-- Extrato: um movimento por transação do banco (id: o do Pluggy). valor negativo = saída. Nos investimentos (conta_id
-- de um investimento), as aplicações (positivas) e os resgates, impostos e amortizações (negativos). Os pendentes não entram
-- (o banco troca o id quando confirma). revisado_em: quando passou pela importação do extrato no site.
create table if not exists public.bancos_movimentos (
  id             text primary key,
  conta_id       text not null references public.bancos_contas (id) on delete cascade,
  perfil_id      uuid not null references public.perfis (id) on delete cascade,
  data           date not null,
  descricao      text not null,
  descricao_banco text,
  valor          numeric(14, 2) not null,
  categoria      text,
  saldo_apos     numeric(14, 2),
  revisado_em    timestamptz,
  criado_em      timestamptz not null default now()
);
create index if not exists bancos_movimentos_perfil_data_idx on public.bancos_movimentos (perfil_id, data desc);
create index if not exists bancos_movimentos_conta_data_idx on public.bancos_movimentos (conta_id, data desc);

-- Mesmo acesso das finanças. O site cadastra e apaga conexões (e muda o apelido), lê contas e movimentos e só marca
-- os movimentos como revisados; o resto é gravado pela rotina, com a chave de serviço.
alter table public.bancos_conexoes enable row level security;
alter table public.bancos_contas enable row level security;
alter table public.bancos_movimentos enable row level security;
alter table public.bancos_posicoes enable row level security;
revoke all on public.bancos_conexoes, public.bancos_contas, public.bancos_movimentos, public.bancos_posicoes from anon, authenticated;
grant select, insert, update, delete on public.bancos_conexoes, public.bancos_contas, public.bancos_movimentos, public.bancos_posicoes to service_role;
grant select on public.bancos_posicoes to authenticated;
grant select, delete on public.bancos_conexoes to authenticated;
grant insert (perfil_id, item_id, apelido) on public.bancos_conexoes to authenticated;
grant update (apelido) on public.bancos_conexoes to authenticated;
grant select on public.bancos_contas to authenticated;
grant select on public.bancos_movimentos to authenticated;
grant update (revisado_em) on public.bancos_movimentos to authenticated;

drop policy if exists "conexoes do proprio perfil" on public.bancos_conexoes;
create policy "conexoes do proprio perfil" on public.bancos_conexoes
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));

drop policy if exists "contas do proprio perfil" on public.bancos_contas;
create policy "contas do proprio perfil" on public.bancos_contas
  for select to authenticated
  using (public.financas_acesso(perfil_id));

drop policy if exists "posicoes do proprio perfil" on public.bancos_posicoes;
create policy "posicoes do proprio perfil" on public.bancos_posicoes
  for select to authenticated
  using (public.financas_acesso(perfil_id));

drop policy if exists "movimentos do proprio perfil" on public.bancos_movimentos;
create policy "movimentos do proprio perfil" on public.bancos_movimentos
  for all to authenticated
  using (public.financas_acesso(perfil_id))
  with check (public.financas_acesso(perfil_id));


-- =====================================================================================================================
-- Projetos e Arquivos (area/projetos.html): projetos (ex.: treinamento MAPS da Caterpillar) e o material de cada um,
-- em pastas: arquivos (Word, PDF, apresentações, planilhas, fotos, até 50 MB cada, no espaço privado "projetos") e
-- links (Google Docs, Slides, Drive, YouTube...). Quem tem o módulo "projetos" vê e altera todos; clientes nunca.
-- =====================================================================================================================
create table if not exists public.projetos (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null check (length(btrim(nome)) between 1 and 120),
  cliente       text check (cliente is null or length(cliente) <= 120),
  descricao     text check (descricao is null or length(descricao) <= 2000),
  situacao      text not null default 'ativo' check (situacao in ('ativo', 'arquivado')),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.projetos_arquivos (
  id          uuid primary key default gen_random_uuid(),
  projeto_id  uuid not null references public.projetos (id) on delete cascade,
  pasta       text check (pasta is null or length(pasta) <= 80),
  nome        text not null check (length(btrim(nome)) between 1 and 200),
  descricao   text check (descricao is null or length(descricao) <= 500),
  origem      text not null default 'arquivo' check (origem in ('arquivo', 'link')),
  caminho     text unique,
  url         text check (url is null or (url ~ '^https://\S+$' and length(url) <= 2000)),
  tamanho     bigint,
  tipo        text,
  criado_em   timestamptz not null default now(),
  check ((origem = 'arquivo' and caminho is not null) or (origem = 'link' and url is not null))
);
create index if not exists projetos_arquivos_projeto_idx on public.projetos_arquivos (projeto_id);

create or replace function public.projetos_normalizar() returns trigger
language plpgsql as $$
begin
  new.nome := btrim(new.nome);
  new.cliente := nullif(btrim(new.cliente), '');
  new.descricao := nullif(btrim(new.descricao), '');
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists projetos_normalizar on public.projetos;
create trigger projetos_normalizar before insert or update on public.projetos
  for each row execute function public.projetos_normalizar();

create or replace function public.projetos_arquivos_normalizar() returns trigger
language plpgsql as $$
begin
  new.nome := btrim(new.nome);
  new.pasta := nullif(btrim(new.pasta), '');
  new.descricao := nullif(btrim(new.descricao), '');
  new.url := nullif(btrim(new.url), '');
  return new;
end $$;
drop trigger if exists projetos_arquivos_normalizar on public.projetos_arquivos;
create trigger projetos_arquivos_normalizar before insert or update on public.projetos_arquivos
  for each row execute function public.projetos_arquivos_normalizar();

alter table public.projetos enable row level security;
alter table public.projetos_arquivos enable row level security;
revoke all on public.projetos, public.projetos_arquivos from anon;
grant select, insert, update, delete on public.projetos, public.projetos_arquivos to authenticated, service_role;
revoke truncate, trigger, references on public.projetos, public.projetos_arquivos from authenticated;

drop policy if exists "projetos - quem tem o modulo" on public.projetos;
create policy "projetos - quem tem o modulo" on public.projetos
  for all to authenticated
  using ((select public.pode('projetos')))
  with check ((select public.pode('projetos')));

drop policy if exists "arquivos dos projetos - quem tem o modulo" on public.projetos_arquivos;
create policy "arquivos dos projetos - quem tem o modulo" on public.projetos_arquivos
  for all to authenticated
  using ((select public.pode('projetos')))
  with check ((select public.pode('projetos')));

-- Espaço privado dos arquivos (até 50 MB cada, qualquer tipo), uma pasta por projeto
insert into storage.buckets (id, name, public, file_size_limit)
values ('projetos', 'projetos', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "arquivos dos projetos - quem tem o modulo" on storage.objects;
create policy "arquivos dos projetos - quem tem o modulo" on storage.objects
  for all to authenticated
  using (bucket_id = 'projetos' and (select public.pode('projetos')))
  with check (bucket_id = 'projetos' and (select public.pode('projetos')));

-- Primeiro projeto, já com o caderno de anotações do curso (Google Docs). Só quando ainda não há nenhum projeto:
-- rodar o script de novo não recria um projeto ou um link apagado.
do $$
declare
  v_id uuid;
begin
  if not exists (select 1 from public.projetos) then
    insert into public.projetos (nome, cliente, descricao)
    values ('Treinamento MAPS – Caterpillar', 'Caterpillar',
            'Material do treinamento MAPS da Caterpillar e o conteúdo derivado dele para treinamentos em empresas (venda ou instrução técnica).')
    returning id into v_id;
    insert into public.projetos_arquivos (projeto_id, pasta, nome, descricao, origem, url)
    values (v_id, 'Caderno do treinamento', 'Caderno de anotações – MAPS (23 a 27/11/2026)',
            'Programação do MAPS – Machine Application & Performance Seminar, dia a dia, com espaço para anotações e comentários. Google Docs "CATERPILLAR - MAPS".',
            'link', 'https://docs.google.com/document/d/1q-MNGN43A0zFJ-61hEkWbidsxwvZowYwz3h30Brh2_M/edit?usp=sharing');
  end if;
end $$;

-- =====================================================================================================================
-- Auditoria de Fragilidade (area/auditoria.html, dentro de Projetos e Arquivos): o método da planilha PT03.
-- auditorias: dados da visita e respostas dos checklists PT01/PT02 (checklist, um objeto por item: avaliado, avaliacao,
-- comentario). auditorias_fragilidades: cada fragilidade com Criticidade, Prazo e Atuação; o nível (soma dos pontos,
-- de 3 a 22) é calculado na tela e também fica gravado em "nivel" para consultas. Quem tem o módulo "projetos" vê e
-- altera todas; clientes nunca.
-- =====================================================================================================================
create table if not exists public.auditorias (
  id            uuid primary key default gen_random_uuid(),
  titulo        text not null check (length(btrim(titulo)) between 1 and 160),
  cliente       text check (cliente is null or length(cliente) <= 160),
  local         text check (local is null or length(local) <= 160),
  operacoes     text check (operacoes is null or length(operacoes) <= 300),
  avaliador1    text check (avaliador1 is null or length(avaliador1) <= 120),
  avaliador2    text check (avaliador2 is null or length(avaliador2) <= 120),
  data          date,
  situacao      text not null default 'andamento' check (situacao in ('andamento', 'concluida')),
  observacao    text check (observacao is null or length(observacao) <= 3000),
  checklist     jsonb not null default '{}'::jsonb check (jsonb_typeof(checklist) = 'object'),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.auditorias_fragilidades (
  id            uuid primary key default gen_random_uuid(),
  auditoria_id  uuid not null references public.auditorias (id) on delete cascade,
  numero        integer not null default 1 check (numero between 1 and 9999),
  tema_id       text check (tema_id is null or length(tema_id) <= 20),
  titulo        text not null check (length(btrim(titulo)) between 1 and 200),
  grupo         text check (grupo is null or length(grupo) <= 80),
  operacoes     text check (operacoes is null or length(operacoes) <= 300),
  estado        text check (estado is null or length(estado) <= 3000),
  fragilidade   text check (fragilidade is null or length(fragilidade) <= 3000),
  criticidade   text check (criticidade is null or criticidade in ('Alta', 'Média', 'Baixa')),
  prazo         text check (prazo is null or prazo in ('Longo', 'Médio', 'Curto')),
  atuacao       text check (atuacao is null or atuacao in ('Corporativo', 'Operação')),
  nivel         integer generated always as (
                  case when criticidade is null or prazo is null or atuacao is null then null else
                    (case criticidade when 'Alta' then 10 when 'Média' then 5 else 1 end)
                  + (case prazo when 'Curto' then 10 when 'Médio' then 5 else 1 end)
                  + (case atuacao when 'Corporativo' then 2 else 1 end) end) stored,
  sugestao      text check (sugestao is null or length(sugestao) <= 4000),
  referencias   text[] not null default '{}',
  base_extra    text check (base_extra is null or length(base_extra) <= 1000),
  itens         text[] not null default '{}',
  situacao      text not null default 'aberta' check (situacao in ('aberta', 'andamento', 'concluida')),
  responsavel   text check (responsavel is null or length(responsavel) <= 120),
  prazo_data    date,
  observacao    text check (observacao is null or length(observacao) <= 2000),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists auditorias_fragilidades_auditoria_idx on public.auditorias_fragilidades (auditoria_id);

create or replace function public.auditorias_normalizar() returns trigger
language plpgsql as $$
begin
  new.titulo := btrim(new.titulo);
  new.cliente := nullif(btrim(new.cliente), '');
  new.local := nullif(btrim(new.local), '');
  new.operacoes := nullif(btrim(new.operacoes), '');
  new.avaliador1 := nullif(btrim(new.avaliador1), '');
  new.avaliador2 := nullif(btrim(new.avaliador2), '');
  new.observacao := nullif(btrim(new.observacao), '');
  new.checklist := coalesce(new.checklist, '{}'::jsonb);
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists auditorias_normalizar on public.auditorias;
create trigger auditorias_normalizar before insert or update on public.auditorias
  for each row execute function public.auditorias_normalizar();

create or replace function public.auditorias_fragilidades_normalizar() returns trigger
language plpgsql as $$
begin
  new.titulo := btrim(new.titulo);
  new.tema_id := nullif(btrim(new.tema_id), '');
  new.grupo := nullif(btrim(new.grupo), '');
  new.operacoes := nullif(btrim(new.operacoes), '');
  new.estado := nullif(btrim(new.estado), '');
  new.fragilidade := nullif(btrim(new.fragilidade), '');
  new.sugestao := nullif(btrim(new.sugestao), '');
  new.base_extra := nullif(btrim(new.base_extra), '');
  new.responsavel := nullif(btrim(new.responsavel), '');
  new.observacao := nullif(btrim(new.observacao), '');
  new.referencias := coalesce(new.referencias, '{}');
  new.itens := coalesce(new.itens, '{}');
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists auditorias_fragilidades_normalizar on public.auditorias_fragilidades;
create trigger auditorias_fragilidades_normalizar before insert or update on public.auditorias_fragilidades
  for each row execute function public.auditorias_fragilidades_normalizar();

alter table public.auditorias enable row level security;
alter table public.auditorias_fragilidades enable row level security;
revoke all on public.auditorias, public.auditorias_fragilidades from anon;
grant select, insert, update, delete on public.auditorias, public.auditorias_fragilidades to authenticated, service_role;
revoke truncate, trigger, references on public.auditorias, public.auditorias_fragilidades from authenticated;

drop policy if exists "auditorias - quem tem o modulo projetos" on public.auditorias;
create policy "auditorias - quem tem o modulo projetos" on public.auditorias
  for all to authenticated
  using ((select public.pode('projetos')))
  with check ((select public.pode('projetos')));

drop policy if exists "fragilidades - quem tem o modulo projetos" on public.auditorias_fragilidades;
create policy "fragilidades - quem tem o modulo projetos" on public.auditorias_fragilidades
  for all to authenticated
  using ((select public.pode('projetos')))
  with check ((select public.pode('projetos')));
