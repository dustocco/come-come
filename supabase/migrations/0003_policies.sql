-- 0003_policies
--
-- RLS ligada em toda tabela. Autorização no banco, nunca em if de frontend: o
-- cliente é tratado como não confiável, porque qualquer navegador pode chamar a
-- API com a chave anônima. A anon key ser pública não é problema, é o desenho.
--
-- O princípio, em uma frase: o que é sobre o CORPO de uma pessoa é dela; o que é
-- sobre a COZINHA é da casa. Peso, IMC, meta e registro alimentar descrevem um
-- corpo. Alimento, receita e dispensa descrevem um armário e um fogão.
--
-- Modo de leitura padrão: casa vê, dono escreve. São um casal morando junto, e
-- ver que o outro pulou o jantar é o tipo de coisa que faz o app ser usado a dois
-- em vez de por um. O flag shares_data na membership desliga isso sem migration.
--
-- Duas notas de forma:
--
--   in (select app.household_ids()) e não = any(...). O planner avalia a
--   subconsulta uma vez e reusa, em vez de chamar a função por linha.
--
--   DELETE quase não tem policy. Com soft delete, "apagar" é um update que
--   preenche deleted_at, então a permissão que importa é a de update. A ausência
--   de policy de delete significa que ninguém remove linha de verdade, que é
--   exatamente o desejado. Mesma tática do mala-40.
--
-- REGRA DURA: nunca escrever using (true) numa tabela com dado de usuário, nem
-- "temporariamente para destravar". É o atalho que se toma quando uma query volta
-- vazia, e é como projeto de duas pessoas vira base pública. RLS nega devolvendo
-- ZERO LINHAS, não erro: query vazia é sintoma de policy, não de SQL errado.

alter table public.households                enable row level security;
alter table public.household_members         enable row level security;
alter table public.profiles                  enable row level security;
alter table public.body_measurements         enable row level security;
alter table public.nutrition_targets         enable row level security;
alter table public.foods                     enable row level security;
alter table public.food_portions             enable row level security;
alter table public.nutrient_reference_values enable row level security;
alter table public.meal_templates            enable row level security;
alter table public.meal_template_items       enable row level security;
alter table public.scheduled_meals           enable row level security;
alter table public.meal_logs                 enable row level security;
alter table public.meal_log_items            enable row level security;
alter table public.pantry_items              enable row level security;

-- ---------------------------------------------------------------------------
-- Casa
-- ---------------------------------------------------------------------------

create policy households_select on public.households
  for select to authenticated
  using (id in (select app.household_ids()));

create policy households_update on public.households
  for update to authenticated
  using      (id in (select app.household_ids()))
  with check (id in (select app.household_ids()));

create policy household_members_select on public.household_members
  for select to authenticated
  using (household_id in (select app.household_ids()));

-- Sem policy de insert: na v1 não há cadastro público nem convite. As duas contas
-- são criadas à mão no painel do Supabase e a membership entra pelo script de
-- seed, com service role. Quando os amigos chegarem, entra aqui uma policy de
-- insert e uma tela.

-- Cada pessoa liga e desliga o próprio compartilhamento.
create policy household_members_update_self on public.household_members
  for update to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Dado individual: perfil, medidas, metas, cronograma, registro
-- ---------------------------------------------------------------------------

create policy profiles_select on public.profiles
  for select to authenticated
  using (app.can_view_member(id));

create policy profiles_update on public.profiles
  for update to authenticated
  using      (id = auth.uid())
  with check (id = auth.uid());

create policy body_measurements_select on public.body_measurements
  for select to authenticated
  using (app.can_view_member(user_id));

create policy body_measurements_insert on public.body_measurements
  for insert to authenticated
  with check (user_id = auth.uid() and created_by = auth.uid());

create policy body_measurements_update on public.body_measurements
  for update to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy nutrition_targets_select on public.nutrition_targets
  for select to authenticated
  using (app.can_view_member(user_id));

create policy nutrition_targets_insert on public.nutrition_targets
  for insert to authenticated
  with check (user_id = auth.uid() and created_by = auth.uid());

create policy nutrition_targets_update on public.nutrition_targets
  for update to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy scheduled_meals_select on public.scheduled_meals
  for select to authenticated
  using (app.can_view_member(user_id));

create policy scheduled_meals_insert on public.scheduled_meals
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and created_by = auth.uid()
    and household_id in (select app.household_ids())
  );

create policy scheduled_meals_update on public.scheduled_meals
  for update to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy meal_logs_select on public.meal_logs
  for select to authenticated
  using (app.can_view_member(user_id));

create policy meal_logs_insert on public.meal_logs
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and created_by = auth.uid()
    and household_id in (select app.household_ids())
  );

create policy meal_logs_update on public.meal_logs
  for update to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());

-- A filha herda a regra do pai pela coluna user_id, que a chave estrangeira
-- composta contra meal_logs(id, user_id) garante ser verdadeira.
create policy meal_log_items_select on public.meal_log_items
  for select to authenticated
  using (app.can_view_member(user_id));

create policy meal_log_items_insert on public.meal_log_items
  for insert to authenticated
  with check (user_id = auth.uid() and created_by = auth.uid());

create policy meal_log_items_update on public.meal_log_items
  for update to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy meal_log_items_delete on public.meal_log_items
  for delete to authenticated
  using (user_id = auth.uid());

-- meal_log_items é a única tabela com delete de verdade: item de refeição não
-- tem valor histórico próprio, e editar uma refeição remove e recria os itens.
-- O histórico que importa está congelado nas colunas de macro do pai.

-- ---------------------------------------------------------------------------
-- Catálogo: global da TACO mais customizado da casa, na mesma tabela
-- ---------------------------------------------------------------------------

create policy foods_select on public.foods
  for select to authenticated
  using (household_id is null or household_id in (select app.household_ids()));

create policy foods_insert on public.foods
  for insert to authenticated
  with check (
    source = 'custom'
    and household_id in (select app.household_ids())
    and created_by = auth.uid()
  );

create policy foods_update on public.foods
  for update to authenticated
  using      (source = 'custom' and household_id in (select app.household_ids()))
  with check (source = 'custom' and household_id in (select app.household_ids()));

-- Não existe policy que permita insert ou update com source = 'taco'. As 597
-- linhas globais só se movem por migration com service role. É a garantia de que
-- um bug de interface não corrompe a base nutricional de referência.

create policy food_portions_select on public.food_portions
  for select to authenticated
  using (household_id is null or household_id in (select app.household_ids()));

create policy food_portions_insert on public.food_portions
  for insert to authenticated
  with check (household_id in (select app.household_ids()) and created_by = auth.uid());

create policy food_portions_update on public.food_portions
  for update to authenticated
  using      (household_id in (select app.household_ids()))
  with check (household_id in (select app.household_ids()));

create policy nrv_select on public.nutrient_reference_values
  for select to authenticated
  using (true);

-- using (true) aqui é correto e é a única ocorrência no projeto: são valores de
-- referência publicados, iguais para todo mundo, sem nenhum dado de usuário.

-- ---------------------------------------------------------------------------
-- Cozinha: receita e dispensa, da casa
-- ---------------------------------------------------------------------------

create policy meal_templates_select on public.meal_templates
  for select to authenticated
  using (household_id in (select app.household_ids()));

create policy meal_templates_insert on public.meal_templates
  for insert to authenticated
  with check (
    household_id in (select app.household_ids())
    and created_by = auth.uid()
    and (owner_user_id is null or owner_user_id = auth.uid())
  );

create policy meal_templates_update on public.meal_templates
  for update to authenticated
  using (
    household_id in (select app.household_ids())
    and (owner_user_id is null or owner_user_id = auth.uid())
  )
  with check (
    household_id in (select app.household_ids())
    and (owner_user_id is null or owner_user_id = auth.uid())
  );

create policy meal_template_items_select on public.meal_template_items
  for select to authenticated
  using (household_id in (select app.household_ids()));

create policy meal_template_items_insert on public.meal_template_items
  for insert to authenticated
  with check (household_id in (select app.household_ids()) and created_by = auth.uid());

create policy meal_template_items_update on public.meal_template_items
  for update to authenticated
  using      (household_id in (select app.household_ids()))
  with check (household_id in (select app.household_ids()));

create policy meal_template_items_delete on public.meal_template_items
  for delete to authenticated
  using (household_id in (select app.household_ids()));

create policy pantry_select on public.pantry_items
  for select to authenticated
  using (household_id in (select app.household_ids()));

create policy pantry_insert on public.pantry_items
  for insert to authenticated
  with check (household_id in (select app.household_ids()) and created_by = auth.uid());

create policy pantry_update on public.pantry_items
  for update to authenticated
  using      (household_id in (select app.household_ids()))
  with check (household_id in (select app.household_ids()));
