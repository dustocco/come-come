-- 0002_domain
--
-- Corpo, metas, catálogo de alimentos, refeição-template, cronograma, registro
-- do que foi comido e dispensa.
--
-- Convenções aplicadas em toda tabela:
--   numeric, nunca float. Arredondamento acontece na renderização, jamais no
--   armazenamento: somar valores já arredondados é a origem clássica de "meu dia
--   deu 2748 e a soma dos cards deu 2750".
--
--   text com check, nunca create type as enum. Acrescentar valor a um enum de
--   Postgres tem restrição transacional que atrapalha migration; check é
--   editável com um alter table legível.
--
--   Todo índice único carrega "where deleted_at is null". Sem isso, apagar a
--   refeição de quinta e colocar outra no lugar viola a unicidade contra uma
--   linha que o usuário já considera morta. É o atrito número um entre soft
--   delete e constraint única, e aparece na primeira semana de uso.

-- ---------------------------------------------------------------------------
-- Corpo
-- ---------------------------------------------------------------------------

create table public.body_measurements (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  measured_on  date not null,
  weight_kg    numeric(5,2) not null check (weight_kg between 20 and 400),
  height_cm    numeric(5,1) not null check (height_cm between 100 and 250),
  bmi          numeric(5,2) generated always as
               (weight_kg / ((height_cm / 100.0) * (height_cm / 100.0))) stored,

  chest_cm     numeric(5,1),
  waist_cm     numeric(5,1),
  hip_cm       numeric(5,1),
  arm_cm       numeric(5,1),
  forearm_cm   numeric(5,1),
  thigh_cm     numeric(5,1),
  calf_cm      numeric(5,1),
  shoulder_cm  numeric(5,1),

  note         text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid not null references auth.users(id),
  deleted_at   timestamptz
);

-- height_cm é obrigatória na medição e não só no perfil: a altura fica congelada
-- em cada linha para que o IMC seja aritmética pura sobre a própria linha e
-- portanto imutável, que é requisito de generated always as ... stored. Escrito
-- como multiplicação em vez de power() porque aritmética básica é
-- indiscutivelmente imutável e o Postgres nunca reclama.
--
-- As oito circunferências cobrem o acompanhamento de medidas padrão. Nascem
-- nulas e nulas ficam até alguém pegar a fita métrica. Coluna nula custa quase
-- nada; acrescentar oito colunas depois custa uma migration e um formulário
-- refeito.

create unique index body_measurements_uniq
  on public.body_measurements (user_id, measured_on) where deleted_at is null;
create index body_measurements_timeline
  on public.body_measurements (user_id, measured_on desc) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Metas nutricionais, versionadas
-- ---------------------------------------------------------------------------

create table public.nutrition_targets (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles(id) on delete cascade,
  effective_from      date not null,
  source              text not null default 'calculated' check (source in ('calculated', 'manual')),
  formula             text not null default 'mifflin_st_jeor',

  basis_weight_kg     numeric(5,2) not null,
  basis_height_cm     numeric(5,1) not null,
  basis_age_years     integer not null,
  activity_factor     numeric(4,3) not null,
  protein_per_kg      numeric(4,2),
  bmr_kcal            numeric(7,1) not null,
  tdee_kcal           numeric(7,1) not null,
  calorie_delta_kcal  numeric(6,1) not null default 0,

  kcal                numeric(7,1) not null,
  protein_g           numeric(6,1) not null,
  carb_g              numeric(6,1) not null,
  fat_g               numeric(6,1) not null,
  fiber_g             numeric(6,1) not null,

  note                text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  created_by          uuid not null references auth.users(id),
  deleted_at          timestamptz
);

-- A meta é versionada por effective_from, não sobrescrita. Três motivos:
--
-- 1. A regra de recalcular BMR e proteína a cada +5 kg de variação produz uma meta
--    nova a cada marco. Se a meta fosse uma linha só que muda, o histórico
--    inteiro passaria a ser avaliado contra a régua de hoje, e mentiria.
-- 2. As colunas basis_* guardam de onde o número veio. Daqui a um ano, "por que
--    a meta era esse número?" tem resposta no banco e não na memória.
-- 3. source distingue calculado de digitado à mão: um morador pode não querer
--    superávit nenhum e digitar os números dele.
--
-- Meta vigente: order by effective_from desc limit 1, encapsulado em
-- src/lib/db/targets.ts.

create unique index nutrition_targets_uniq
  on public.nutrition_targets (user_id, effective_from) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Catálogo de alimentos
-- ---------------------------------------------------------------------------

create table public.foods (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid references public.households(id) on delete cascade,
  source            text not null check (source in ('taco', 'custom')),
  taco_id           integer,
  name              text not null,
  category          text,
  brand             text,
  base_quantity     numeric(7,2) not null default 100,
  base_unit         text not null default 'g' check (base_unit in ('g', 'ml')),
  density_g_per_ml  numeric(5,3),

  kcal              numeric(7,2),
  protein_g         numeric(7,2),
  carb_g            numeric(7,2),
  fat_g             numeric(7,2),
  fiber_g           numeric(7,2),

  calcium_mg        numeric(9,3),
  iron_mg           numeric(9,3),
  magnesium_mg      numeric(9,3),
  phosphorus_mg     numeric(9,3),
  potassium_mg      numeric(9,3),
  sodium_mg         numeric(9,3),
  zinc_mg           numeric(9,3),
  copper_mg         numeric(9,3),
  manganese_mg      numeric(9,3),
  vitamin_c_mg      numeric(9,3),
  vitamin_a_rae_mcg numeric(9,3),
  retinol_mcg       numeric(9,3),
  thiamine_mg       numeric(9,3),
  riboflavin_mg     numeric(9,3),
  niacin_mg         numeric(9,3),
  vitamin_b6_mg     numeric(9,3),
  cholesterol_mg    numeric(9,3),

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid references auth.users(id),
  deleted_at        timestamptz,

  constraint foods_scope_ck check (
    (source = 'taco'   and household_id is null     and taco_id is not null) or
    (source = 'custom' and household_id is not null and taco_id is null)
  )
);

-- household_id nulo significa linha global da TACO: legível por todo autenticado,
-- escrevível por ninguém (não existe policy de insert nem update para ela, só a
-- service role passa). household_id preenchido significa alimento criado pela
-- casa. O check garante que nunca existe híbrido.
--
-- Alimento customizado é da CASA e não individual. "Pasta de amendoim integral,
-- pote de 500 g" é um fato sobre um pote físico no armário da cozinha, não uma
-- preferência pessoal. Individualizar criaria duas linhas para o mesmo pote,
-- quebraria o vínculo com a dispensa (que é compartilhada) e faria um morador
-- recadastrar tudo que o outro já cadastrou.
--
-- Os 17 micronutrientes são colunas reais, não jsonb, porque aqui eles são
-- consultados, filtrados e usados no cálculo, e chegam todos na mesma linha do
-- CSV da TACO. Não guardá-los agora é a única escolha irreversível deste schema:
-- reimportar depois significa recasar alimento customizado com linha da TACO.
--
-- Regra de importação que decide se o recurso de micronutriente presta:
-- NA e * da TACO viram NULL, Tr (traço) vira 0. Nulo não é zero. Tratar lacuna
-- como zero produz "você ingeriu 12% do ferro necessário" quando na verdade
-- metade do que a pessoa comeu não tem o dado.
comment on column public.foods.name is
  'Descrição completa da TACO, verbatim, com a preparação. Nunca truncar para '
  '"Arroz" na interface: a TACO distingue arroz cru de cozido e a diferença de '
  'kcal por 100 g é de três a quatro vezes. Escolher a linha errada erra o almoço '
  'inteiro e o erro é invisível.';

comment on column public.foods.density_g_per_ml is
  'Resolve leite em ml sem inventar uma segunda base. 250 ml de leite viram '
  '257,5 g em src/lib/nutrition/portions.ts, e o que se persiste é sempre grama.';

create unique index foods_taco_uniq on public.foods (taco_id) where source = 'taco';
create index foods_by_household on public.foods (household_id) where deleted_at is null;
create index foods_name_trgm
  on public.foods using gin (public.immutable_unaccent(name) gin_trgm_ops);

create table public.food_portions (
  id            uuid primary key default gen_random_uuid(),
  food_id       uuid not null references public.foods(id) on delete cascade,
  household_id  uuid references public.households(id) on delete cascade,
  label         text not null,
  grams         numeric(7,2) not null check (grams > 0),
  is_default    boolean not null default false,
  sort_order    smallint not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid references auth.users(id),
  deleted_at    timestamptz
);

-- Esta tabela é a resposta inteira ao problema "a TACO é por 100 g, mas a pessoa
-- comeu 3 colheres de sopa". household_id nulo é porção semeada, vale para
-- qualquer casa; preenchido é porção que a casa definiu, inclusive SOBRE um
-- alimento global. A casa define "1 concha de arroz cozido = 110 g" sem tocar no
-- dado da TACO, porque a concha de uma cozinha não é a concha de outra.

create index food_portions_by_food on public.food_portions (food_id) where deleted_at is null;

create table public.nutrient_reference_values (
  id            uuid primary key default gen_random_uuid(),
  nutrient_key  text not null,
  sex           text not null check (sex in ('male', 'female')),
  age_min       smallint not null,
  age_max       smallint not null,
  rda           numeric(9,3),
  upper_limit   numeric(9,3),
  unit          text not null,
  reference     text not null
);

-- Existe para que "% da meta de ferro" seja dado, e não número mágico dentro de
-- um .ts. Semeada, leitura liberada para autenticado, escrita por ninguém.

create unique index nrv_uniq
  on public.nutrient_reference_values (nutrient_key, sex, age_min, age_max);

-- ---------------------------------------------------------------------------
-- Refeição-template
-- ---------------------------------------------------------------------------

create table public.meal_templates (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households(id) on delete cascade,
  owner_user_id  uuid references public.profiles(id) on delete set null,
  name           text not null,
  slot_order     smallint not null check (slot_order between 1 and 6),
  kind           text not null default 'principal' check (kind in ('principal', 'alternativa')),
  is_liquid      boolean not null default false,
  note           text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid not null references auth.users(id),
  deleted_at     timestamptz,

  unique (id, household_id)
);

-- Template é da casa, com dono opcional. owner_user_id nulo significa receita da
-- casa: os dois veem, os dois editam, os dois agendam. Preenchido significa
-- receita pessoal: a casa vê, só o dono edita.
--
-- Os dois modos existem porque o jantar de lentilha é cozinhado uma vez para
-- duas pessoas, então duplicá-lo por usuário é trabalho dobrado sobre a mesma
-- panela. Mas uma refeição líquida hipercalórica existe para quem está em
-- superávit, e não há motivo para ela poluir a tela de quem não está.
--
-- slot_order deliberadamente NÃO é único: o brief pede "refeições programadas e
-- alternativas", e alternativa é justamente outra receita disputando o mesmo
-- slot. kind separa a principal das alternativas dentro do slot.
--
-- O unique (id, household_id) parece redundante com a primary key, mas é o alvo
-- da chave estrangeira composta de meal_template_items. Ver ali.

create index meal_templates_by_house
  on public.meal_templates (household_id, slot_order) where deleted_at is null;

create table public.meal_template_items (
  id                uuid primary key default gen_random_uuid(),
  meal_template_id  uuid not null,
  household_id      uuid not null,
  food_id           uuid not null references public.foods(id) on delete restrict,

  input_value       numeric(8,2) not null,
  input_unit        text not null check (input_unit in ('g', 'ml', 'portion')),
  food_portion_id   uuid references public.food_portions(id) on delete set null,
  quantity_g        numeric(8,2) not null check (quantity_g >= 0),

  is_optional       boolean not null default false,
  note              text,
  sort_order        smallint not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid not null references auth.users(id),

  foreign key (meal_template_id, household_id)
    references public.meal_templates (id, household_id) on delete cascade
);

-- household_id está desnormalizado aqui para que a policy de RLS seja uma
-- comparação direta em vez de um exists no pai executado linha a linha. Mas
-- coluna desnormalizada normalmente é coluna que mente. A chave estrangeira
-- composta contra o unique (id, household_id) do pai torna a mentira IMPOSSÍVEL
-- pelo banco, sem trigger nenhum. Mesmo padrão repetido em meal_logs.
--
-- Três colunas para a quantidade em vez de uma: input_value + input_unit +
-- food_portion_id são o que o humano digitou ("3 colheres de sopa"); quantity_g
-- é o que a matemática usa (60 g). Se um dia a definição de "colher de sopa de
-- aveia" mudar de 20 g para 22 g, as receitas já salvas continuam com os gramas
-- que tinham quando foram feitas, e a tela continua mostrando "3 colheres".
--
-- is_optional existe porque receita real tem ingrediente opcional ("opcional:
-- frango leve, ~70 g"). O resumo mostra os dois totais, com e sem.
--
-- on delete restrict no food_id: apagar um alimento não pode evaporar receita.
-- Alimento se apaga por deleted_at.

create index mti_by_template on public.meal_template_items (meal_template_id, sort_order);

-- ---------------------------------------------------------------------------
-- Cronograma
-- ---------------------------------------------------------------------------

create table public.scheduled_meals (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null references public.households(id) on delete cascade,
  user_id           uuid not null references public.profiles(id) on delete cascade,
  scheduled_date    date not null,
  slot_order        smallint not null check (slot_order between 1 and 6),
  meal_template_id  uuid references public.meal_templates(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid not null references auth.users(id),
  deleted_at        timestamptz,

  unique (id, user_id)
);

-- Não existe entidade "plano" nem "semana". O brief pede "programar as refeições
-- para 1 a 2 semanas inteiras", e isso é um intervalo de datas, não um objeto.
-- Um pai meal_plans(start_date, end_date) acrescentaria um join em toda leitura
-- e um modo de edição ("qual plano estou editando agora?") em troca de nada.
-- Copiar semana é um insert ... select com scheduled_date + interval '7 days'.

create unique index scheduled_meals_slot_uniq
  on public.scheduled_meals (user_id, scheduled_date, slot_order) where deleted_at is null;
create index scheduled_meals_range
  on public.scheduled_meals (user_id, scheduled_date) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Registro do que foi comido
-- ---------------------------------------------------------------------------

create table public.meal_logs (
  id                 uuid primary key default gen_random_uuid(),
  household_id       uuid not null references public.households(id) on delete cascade,
  user_id            uuid not null references public.profiles(id) on delete cascade,
  logged_date        date not null,
  logged_at          timestamptz not null default now(),
  slot_order         smallint check (slot_order between 1 and 6),
  origin             text not null check (origin in ('planned', 'extra')),
  scheduled_meal_id  uuid,
  meal_template_id   uuid references public.meal_templates(id) on delete set null,
  title              text not null,

  kcal               numeric(8,2) not null default 0,
  protein_g          numeric(7,2) not null default 0,
  carb_g             numeric(7,2) not null default 0,
  fat_g              numeric(7,2) not null default 0,
  fiber_g            numeric(7,2) not null default 0,
  micros             jsonb not null default '{}'::jsonb,
  micros_coverage    jsonb not null default '{}'::jsonb,

  note               text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  created_by         uuid not null references auth.users(id),
  deleted_at         timestamptz,

  unique (id, user_id),

  foreign key (scheduled_meal_id, user_id)
    references public.scheduled_meals (id, user_id) on delete set null,

  constraint meal_logs_origin_ck check (
    (origin = 'planned' and scheduled_meal_id is not null) or
    (origin = 'extra')
  )
);

-- Por que uma tabela separada em vez de scheduled_meals.consumed_at. O caminho
-- intuitivo seria marcar o checkbox no próprio agendamento. Três coisas quebram
-- esse caminho:
--   1. "Refeição extra fora do planejado" não tem agendamento nenhum, então esta
--      tabela precisa existir de qualquer jeito, e ter dois lugares onde "eu
--      comi" fica gravado é pior do que ter um.
--   2. A pessoa come o almoço planejado mas troca grão de bico por frango, e o
--      registro precisa carregar a própria lista de ingredientes.
--   3. Editar o plano da semana que vem não pode reescrever o que já aconteceu.
--
-- Por que os macros ficam congelados em coluna. Se o total do dia fosse um join
-- ao vivo com foods, corrigir a kcal da pasta de amendoim reescreveria o mês
-- inteiro. App de nutrição que muda o passado em silêncio está quebrado. Os
-- cinco são calculados em src/lib/nutrition na hora da escrita e gravados, e a
-- query do dia vira um sum sem join.
--
-- Por que micros em jsonb e macros em coluna. Assimetria de propósito: macro é
-- filtrado, somado e comparado com meta o tempo todo, e o conjunto dos cinco
-- nunca vai mudar. Micro é lido uma vez, num card de detalhe, e o conjunto muda
-- toda vez que se quiser acrescentar um nutriente. Quinze colunas congeladas
-- aqui seriam quinze migrations futuras.
--
-- micros_coverage guarda quantos gramas do que foi comido tinham dado para cada
-- nutriente. É o que torna o índice de micronutrientes honesto: nutriente com
-- cobertura abaixo de 70% renderiza "dado insuficiente" em vez de um número
-- mentiroso.
--
-- title é snapshot: apagar um template não pode deixar o histórico em branco.
--
-- logged_date é DATE e vem do cliente, no fuso local. O banco nunca deriva a data
-- de now(). Uma ceia às 22h em Brasília é 01h UTC do dia seguinte: derivar do
-- servidor joga a ceia no dia errado e o total do dia mente todo santo dia.
-- logged_at existe em paralelo, só para ordenação.

create index meal_logs_day on public.meal_logs (user_id, logged_date) where deleted_at is null;

create unique index meal_logs_from_schedule
  on public.meal_logs (scheduled_meal_id)
  where deleted_at is null and scheduled_meal_id is not null;

create table public.meal_log_items (
  id               uuid primary key default gen_random_uuid(),
  meal_log_id      uuid not null,
  user_id          uuid not null,
  food_id          uuid references public.foods(id) on delete restrict,
  free_text        text,

  input_value      numeric(8,2) not null,
  input_unit       text not null check (input_unit in ('g', 'ml', 'portion')),
  food_portion_id  uuid references public.food_portions(id) on delete set null,
  quantity_g       numeric(8,2) not null check (quantity_g >= 0),

  kcal             numeric(8,2) not null default 0,
  protein_g        numeric(7,2) not null default 0,
  carb_g           numeric(7,2) not null default 0,
  fat_g            numeric(7,2) not null default 0,
  fiber_g          numeric(7,2) not null default 0,

  sort_order       smallint not null default 0,
  created_at       timestamptz not null default now(),
  created_by       uuid not null references auth.users(id),

  foreign key (meal_log_id, user_id)
    references public.meal_logs (id, user_id) on delete cascade,

  constraint meal_log_items_identity_ck check (
    food_id is not null or free_text is not null
  )
);

-- food_id é nullable com free_text ao lado para o caso da refeição extra digitada
-- na mão: "comi uma coxinha na rua, uns 300 kcal". O check garante que a linha
-- tem pelo menos uma das duas identidades.
--
-- mli_by_food não é decorativo: é ele que faz a reconciliação da dispensa rodar
-- sem varrer a tabela.

create index mli_by_log  on public.meal_log_items (meal_log_id, sort_order);
create index mli_by_food on public.meal_log_items (food_id, created_at) where food_id is not null;

-- ---------------------------------------------------------------------------
-- Dispensa
-- ---------------------------------------------------------------------------

create table public.pantry_items (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  food_id       uuid references public.foods(id) on delete set null,
  name          text not null,
  brand         text,
  quantity      numeric(9,2) check (quantity > 0),
  unit          text not null default 'g' check (unit in ('g', 'ml', 'un')),
  price_cents   integer,

  purchased_on  date,
  opened_on     date,
  finished_on   date,
  discarded_on  date,

  days_to_open  integer generated always as (opened_on - purchased_on) stored,
  days_in_use   integer generated always as (finished_on - opened_on) stored,
  days_total    integer generated always as (coalesce(finished_on, discarded_on) - purchased_on) stored,

  status        text generated always as (
                  case
                    when discarded_on is not null then 'discarded'
                    when finished_on  is not null then 'finished'
                    when opened_on    is not null then 'in_use'
                    else 'in_stock'
                  end
                ) stored,

  note          text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid not null references auth.users(id),
  deleted_at    timestamptz,

  constraint pantry_dates_ck check (
    (opened_on   is null or purchased_on is null or opened_on   >= purchased_on) and
    (finished_on is null or opened_on    is null or finished_on >= opened_on)
  )
);

-- Uma linha por EMBALAGEM FÍSICA, não por tipo de alimento. O pacote de aveia de
-- janeiro e o de fevereiro são duas linhas. É a única modelagem que responde
-- "quanto durou", que é a pergunta que a tela existe para responder. Uma linha
-- por tipo com quantidade acumulada perde a informação de ciclo.
--
-- days_* e status são colunas geradas: subtração de date devolve integer e é
-- imutável, então cabe em generated always as ... stored. O ganho é que "mensurar
-- tempo que o item levou para ser consumido" (linha 14 do brief) vira uma coluna
-- que não pode divergir, em vez de código que alguém esquece de rodar. E status
-- gerado torna impossível a linha dizer "em estoque" tendo finished_on preenchido.
--
-- food_id é opcional de propósito. Forçar o vínculo transformaria "adicionar item
-- à dispensa" numa sessão de cadastro de alimento, e a tela deixaria de ser usada.
--
-- CONSUMO NÃO DEBITA A DISPENSA, e isso é decisão registrada, não omissão.
-- Motivos: (1) as unidades não casam, a dispensa mede embalagem e o registro mede
-- prato, e os 220 g de arroz do plano são COZIDO, que pesa cerca de três vezes o
-- cru que saiu do pacote; (2) débito que erra é pior que débito nenhum, porque
-- contamina o número que a tela existe para produzir; (3) uma panela vira duas
-- refeições em contas diferentes mais sobra mais perda, e reconstruir isso exige
-- modelar preparo e rendimento, que é outro produto.
-- O que entra no lugar é a view v_pantry_reconciliation, que mostra sem gravar.
-- Se um dia o ledger for necessário, o caminho é pantry_movements append-only.

create index pantry_by_status on public.pantry_items (household_id, status) where deleted_at is null;
create index pantry_by_food   on public.pantry_items (household_id, food_id) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Triggers de updated_at
-- ---------------------------------------------------------------------------

create trigger body_measurements_touch before update on public.body_measurements
  for each row execute function app.touch_updated_at();
create trigger nutrition_targets_touch before update on public.nutrition_targets
  for each row execute function app.touch_updated_at();
create trigger foods_touch before update on public.foods
  for each row execute function app.touch_updated_at();
create trigger food_portions_touch before update on public.food_portions
  for each row execute function app.touch_updated_at();
create trigger meal_templates_touch before update on public.meal_templates
  for each row execute function app.touch_updated_at();
create trigger meal_template_items_touch before update on public.meal_template_items
  for each row execute function app.touch_updated_at();
create trigger scheduled_meals_touch before update on public.scheduled_meals
  for each row execute function app.touch_updated_at();
create trigger meal_logs_touch before update on public.meal_logs
  for each row execute function app.touch_updated_at();
create trigger pantry_items_touch before update on public.pantry_items
  for each row execute function app.touch_updated_at();
