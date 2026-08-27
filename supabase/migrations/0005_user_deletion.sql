-- 0005_user_deletion
--
-- Conserta um bug encontrado por teste de fumaça: apagar um usuário era
-- impossível, e o erro que voltava era só "Database error deleting user".
--
-- Causa: `created_by` referenciava auth.users(id) sem ação de delete, ou seja
-- NO ACTION, em toda tabela. Como toda linha guarda quem a criou, sempre existia
-- alguma referência viva e o delete era barrado.
--
-- Isso não é incômodo de teste. É "remover uma pessoa do app" ser impossível,
-- e só apareceu porque a limpeza de uma conta descartável falhou. O afterAll da
-- suíte de RLS engolia o erro em silêncio, e por isso passou batido em duas
-- rodadas: essa parte também foi corrigida.
--
-- A correção segue a mesma fronteira que sustenta o resto do schema:
--
--   Tabela INDIVIDUAL (o corpo de alguém): a linha morre com a pessoa, porque
--   ela já morre pelo user_id. `created_by` acompanha com cascade.
--
--   Tabela da CASA (a cozinha): a linha SOBREVIVE à saída de quem a criou. O
--   pote de feijão continua no armário depois que a pessoa que o cadastrou sai
--   da casa. `created_by` vira nulo, e a coluna passa a aceitar nulo, porque
--   "quem criou isto já saiu" é um estado real e não uma inconsistência.

-- ---------------------------------------------------------------------------
-- Individuais: cascade
-- ---------------------------------------------------------------------------

alter table public.profiles
  drop constraint profiles_created_by_fkey,
  add constraint profiles_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete cascade;

alter table public.body_measurements
  drop constraint body_measurements_created_by_fkey,
  add constraint body_measurements_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete cascade;

alter table public.nutrition_targets
  drop constraint nutrition_targets_created_by_fkey,
  add constraint nutrition_targets_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete cascade;

alter table public.scheduled_meals
  drop constraint scheduled_meals_created_by_fkey,
  add constraint scheduled_meals_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete cascade;

alter table public.meal_logs
  drop constraint meal_logs_created_by_fkey,
  add constraint meal_logs_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete cascade;

alter table public.meal_log_items
  drop constraint meal_log_items_created_by_fkey,
  add constraint meal_log_items_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete cascade;

-- ---------------------------------------------------------------------------
-- Da casa: set null, e a coluna passa a aceitar nulo
-- ---------------------------------------------------------------------------

alter table public.households
  alter column created_by drop not null,
  drop constraint households_created_by_fkey,
  add constraint households_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.household_members
  alter column created_by drop not null,
  drop constraint household_members_created_by_fkey,
  add constraint household_members_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.meal_templates
  alter column created_by drop not null,
  drop constraint meal_templates_created_by_fkey,
  add constraint meal_templates_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.meal_template_items
  alter column created_by drop not null,
  drop constraint meal_template_items_created_by_fkey,
  add constraint meal_template_items_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.pantry_items
  alter column created_by drop not null,
  drop constraint pantry_items_created_by_fkey,
  add constraint pantry_items_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

-- foods e food_portions já aceitavam nulo em created_by, porque as linhas da
-- TACO não têm autor. Falta só a ação de delete.

alter table public.foods
  drop constraint foods_created_by_fkey,
  add constraint foods_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

alter table public.food_portions
  drop constraint food_portions_created_by_fkey,
  add constraint food_portions_created_by_fkey
    foreign key (created_by) references auth.users(id) on delete set null;

-- Nota para quem for escrever a policy de insert daqui para a frente: as policies
-- de INSERT continuam exigindo `created_by = auth.uid()`, então nulo só aparece
-- por efeito do delete de uma conta, nunca por escrita de aplicação.
