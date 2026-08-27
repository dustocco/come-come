-- 0001_foundation
--
-- Extensões, schema auxiliar, funções de autorização, casa, membros e perfil.
--
-- As funções de autorização entram ANTES de qualquer policy, de propósito: a
-- policy de household_members precisa saber de quais casas o usuário é membro,
-- o que exige consultar household_members, o que dispara a policy de novo. O
-- Postgres detecta e devolve "42P17 infinite recursion detected in policy" e o
-- app inteiro para. A função security definer ignora RLS na consulta interna e
-- quebra o ciclo.

create extension if not exists pg_trgm;
create extension if not exists unaccent;

create schema if not exists app;

-- ---------------------------------------------------------------------------
-- Utilitários
-- ---------------------------------------------------------------------------

-- unaccent() é STABLE e por isso não pode ir direto num índice de expressão.
-- Este wrapper fixa o dicionário e declara IMMUTABLE, que é o que o índice pede.
create or replace function public.immutable_unaccent(text)
returns text
language sql immutable strict parallel safe
set search_path = public, pg_catalog
as $$
  select public.unaccent('public.unaccent', $1)
$$;

create or replace function app.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Casa e membros
-- ---------------------------------------------------------------------------

create table public.households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  timezone    text not null default 'America/Sao_Paulo',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid not null references auth.users(id),
  deleted_at  timestamptz
);

comment on column public.households.timezone is
  'Fuso da casa. A data da refeição vem do cliente, nunca de now(); isto existe para relatório.';

create table public.household_members (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          text not null default 'member' check (role in ('owner', 'member')),
  status        text not null default 'active' check (status in ('active', 'invited', 'revoked')),
  shares_data   boolean not null default true,
  joined_at     timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid not null references auth.users(id)
);

comment on column public.household_members.shares_data is
  'Se o registro alimentar e as medidas desta pessoa são visíveis para o resto da casa. '
  'Mora aqui e não em profiles porque a função de RLS precisa consultar uma tabela só, '
  'senão volta a recursão. Default true: casal que mora junto se vê.';

create unique index household_members_uniq
  on public.household_members (household_id, user_id);

create index household_members_by_user
  on public.household_members (user_id) where status = 'active';

-- ---------------------------------------------------------------------------
-- Perfil
-- ---------------------------------------------------------------------------

create table public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  display_name      text not null,
  birth_date        date,
  sex               text check (sex in ('male', 'female', 'unspecified')),
  height_cm         numeric(5,1) check (height_cm between 100 and 250),
  activity_level    text not null default 'moderate'
                    check (activity_level in ('sedentary', 'light', 'moderate', 'intense', 'very_intense')),
  goal              text not null default 'maintain' check (goal in ('lose', 'maintain', 'gain')),
  target_weight_kg  numeric(5,2) check (target_weight_kg between 20 and 400),
  home_metrics      text[] not null default array['kcal', 'protein_g', 'carb_g', 'fat_g', 'fiber_g'],
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid not null references auth.users(id)
);

-- Sem coluna de e-mail e sem coluna de senha, de propósito. Ambos moram em
-- auth.users, geridos pelo Supabase Auth. Duplicar e-mail cria duas verdades, e
-- coluna de senha é bug de segurança. A tela lê o e-mail da sessão e troca a
-- senha por supabase.auth.updateUser().
--
-- Sem coluna de peso atual e sem coluna de IMC, também de propósito. Peso atual
-- é a medição mais recente em body_measurements. Uma coluna de peso aqui mais um
-- histórico de peso são duas verdades que divergem no dia em que alguém edita
-- uma sem a outra.
comment on column public.profiles.home_metrics is
  'Métricas que a pessoa escolheu ver na Home. Atende "valores que o usuário marcar '
  'pra aparecer" do brief sem uma tabela de preferência.';

-- ---------------------------------------------------------------------------
-- Autorização. Estas funções são a base de toda policy do projeto.
-- ---------------------------------------------------------------------------

-- Casas em que o usuário da sessão é membro ativo.
create or replace function app.household_ids()
returns setof uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select hm.household_id
  from public.household_members hm
  where hm.user_id = auth.uid()
    and hm.status = 'active';
$$;

-- Se o usuário da sessão pode LER o dado individual de target_user.
-- Verdadeiro para si mesmo sempre, e para quem divide casa com shares_data ligado.
create or replace function app.can_view_member(target_user uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select target_user = auth.uid()
      or exists (
        select 1
        from public.household_members them
        join public.household_members me on me.household_id = them.household_id
        where them.user_id = target_user
          and them.status = 'active'
          and them.shares_data
          and me.user_id = auth.uid()
          and me.status = 'active'
      );
$$;

-- security definer sem search_path fixo é vetor de escalação de privilégio.
-- O set acima é obrigatório, não opcional.
revoke all on function app.household_ids() from public;
revoke all on function app.can_view_member(uuid) from public;
grant execute on function app.household_ids() to authenticated;
grant execute on function app.can_view_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Triggers de updated_at
-- ---------------------------------------------------------------------------

create trigger households_touch before update on public.households
  for each row execute function app.touch_updated_at();
create trigger household_members_touch before update on public.household_members
  for each row execute function app.touch_updated_at();
create trigger profiles_touch before update on public.profiles
  for each row execute function app.touch_updated_at();
