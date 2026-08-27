-- 0004_views
--
-- REGRA CRÍTICA: with (security_invoker = true) em TODA view, sem exceção.
--
-- Sem essa cláusula a view roda com os privilégios de quem a criou e IGNORA a RLS
-- das tabelas de baixo. Ou seja, v_daily_nutrition sem security_invoker entrega os
-- totais de um usuário para o outro mesmo com a policy de meal_logs perfeita. Não dá
-- erro, não avisa, e é o furo de RLS mais comum em projeto Supabase.
--
-- Nenhuma tabela de resumo diário. Resumo é derivação, e tabela derivada precisa
-- de trigger de backfill, que precisa de reconciliação, que precisa de job. Para
-- duas pessoas e oito refeições por dia, um sum de oito linhas é grátis. Se um dia
-- doer, create materialized view é uma migration.

-- ---------------------------------------------------------------------------
-- Macros de uma refeição-template, somados dos itens
-- ---------------------------------------------------------------------------

-- Os macros do template NÃO são coluna. Guardar total denormalizado que sai de
-- sincronia quando um item muda é uma classe inteira de bug. Aqui é leitura ao
-- vivo de propósito: template é receita, não histórico.
--
-- O total sai em duas versões, com e sem os itens opcionais, porque receita real
-- tem ingrediente opcional e as duas contas importam.
create view public.v_meal_template_nutrition
with (security_invoker = true) as
select
  mt.id           as meal_template_id,
  mt.household_id,
  mt.name,
  mt.slot_order,
  mt.kind,

  sum(i.quantity_g * coalesce(f.kcal,      0) / f.base_quantity) as kcal,
  sum(i.quantity_g * coalesce(f.protein_g, 0) / f.base_quantity) as protein_g,
  sum(i.quantity_g * coalesce(f.carb_g,    0) / f.base_quantity) as carb_g,
  sum(i.quantity_g * coalesce(f.fat_g,     0) / f.base_quantity) as fat_g,
  sum(i.quantity_g * coalesce(f.fiber_g,   0) / f.base_quantity) as fiber_g,

  sum(case when i.is_optional then 0
      else i.quantity_g * coalesce(f.kcal,      0) / f.base_quantity end) as kcal_required,
  sum(case when i.is_optional then 0
      else i.quantity_g * coalesce(f.protein_g, 0) / f.base_quantity end) as protein_g_required,
  sum(case when i.is_optional then 0
      else i.quantity_g * coalesce(f.carb_g,    0) / f.base_quantity end) as carb_g_required,
  sum(case when i.is_optional then 0
      else i.quantity_g * coalesce(f.fat_g,     0) / f.base_quantity end) as fat_g_required,
  sum(case when i.is_optional then 0
      else i.quantity_g * coalesce(f.fiber_g,   0) / f.base_quantity end) as fiber_g_required,

  count(*) as item_count
from public.meal_templates mt
join public.meal_template_items i on i.meal_template_id = mt.id
join public.foods f on f.id = i.food_id
where mt.deleted_at is null
group by mt.id, mt.household_id, mt.name, mt.slot_order, mt.kind;

-- ---------------------------------------------------------------------------
-- Total consumido por pessoa e por dia
-- ---------------------------------------------------------------------------

-- Lê das colunas congeladas de meal_logs, sem join nenhum com foods. É por isso
-- que os macros ficam congelados: corrigir a tabela nutricional da aveia hoje não
-- pode reescrever o que a pessoa comeu em março.
create view public.v_daily_nutrition
with (security_invoker = true) as
select
  user_id,
  household_id,
  logged_date,
  sum(kcal)      as kcal,
  sum(protein_g) as protein_g,
  sum(carb_g)    as carb_g,
  sum(fat_g)     as fat_g,
  sum(fiber_g)   as fiber_g,
  count(*)                                       as meal_count,
  count(*) filter (where origin = 'extra')       as extra_count
from public.meal_logs
where deleted_at is null
group by user_id, household_id, logged_date;

-- ---------------------------------------------------------------------------
-- Total planejado por pessoa e por dia
-- ---------------------------------------------------------------------------

-- A barra de progresso do Cronograma mede OUTRA COISA que a da Home. Aqui é
-- planejado contra meta ("o plano da semana bate a meta?"). Na Home é consumido
-- contra meta. São duas queries e dois significados, e confundi-los produz uma
-- barra que ninguém entende.
create view public.v_daily_planned
with (security_invoker = true) as
select
  s.user_id,
  s.household_id,
  s.scheduled_date,
  sum(n.kcal)      as kcal,
  sum(n.protein_g) as protein_g,
  sum(n.carb_g)    as carb_g,
  sum(n.fat_g)     as fat_g,
  sum(n.fiber_g)   as fiber_g,
  count(*)         as meal_count
from public.scheduled_meals s
join public.v_meal_template_nutrition n on n.meal_template_id = s.meal_template_id
where s.deleted_at is null
group by s.user_id, s.household_id, s.scheduled_date;

-- ---------------------------------------------------------------------------
-- Reconciliação da dispensa
-- ---------------------------------------------------------------------------

-- Mostra sem gravar. O número é SINAL, não saldo: "registramos 430 g dos 1000 g
-- que o pacote tinha, o resto foi para refeição não registrada ou perda".
--
-- A soma é POR CASA, unindo os itens de refeição dos dois usuários, que é
-- precisamente a resposta certa para "mas o outro morador comeu do arroz": o pacote é
-- compartilhado, então o consumo relevante é o dos dois somados.
create view public.v_pantry_reconciliation
with (security_invoker = true) as
select
  p.id            as pantry_item_id,
  p.household_id,
  p.food_id,
  p.name,
  p.quantity,
  p.unit,
  p.status,
  p.purchased_on,
  p.opened_on,
  p.finished_on,
  p.days_in_use,
  coalesce(sum(i.quantity_g), 0) as logged_g,
  case
    when p.quantity is null or p.quantity = 0 or p.unit = 'un' then null
    else round(coalesce(sum(i.quantity_g), 0) / p.quantity * 100, 1)
  end as logged_pct
from public.pantry_items p
left join public.meal_logs l
  on l.household_id = p.household_id
 and l.deleted_at is null
 and l.logged_date >= p.opened_on
 and (p.finished_on is null or l.logged_date <= p.finished_on)
left join public.meal_log_items i
  on i.meal_log_id = l.id
 and i.food_id = p.food_id
where p.deleted_at is null
  and p.food_id is not null
  and p.opened_on is not null
group by p.id, p.household_id, p.food_id, p.name, p.quantity, p.unit,
         p.status, p.purchased_on, p.opened_on, p.finished_on, p.days_in_use;

-- ---------------------------------------------------------------------------
-- Quanto um alimento costuma durar nesta casa
-- ---------------------------------------------------------------------------

-- Alimenta o "auxiliando nas compras" do resumo do brief: "aveia rende em média
-- 14 dias na sua casa, o pacote atual abriu há 11". Sai de duas colunas geradas,
-- sem estoque nenhum.
create view public.v_pantry_duration_history
with (security_invoker = true) as
select
  household_id,
  food_id,
  name,
  count(*)                    as cycles,
  round(avg(days_in_use), 1)  as avg_days_in_use,
  min(days_in_use)            as min_days_in_use,
  max(days_in_use)            as max_days_in_use,
  round(avg(quantity), 1)     as avg_quantity,
  max(finished_on)            as last_finished_on
from public.pantry_items
where deleted_at is null
  and days_in_use is not null
group by household_id, food_id, name;
