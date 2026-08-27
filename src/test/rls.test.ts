/**
 * Teste de RLS com três usuários reais e três JWTs reais.
 *
 * Este é o arquivo mais importante do projeto. Sem ele, a única evidência de que
 * a autorização funciona é "a tela abriu", e a tela abre igual quando a policy
 * está errada: RLS nega devolvendo ZERO LINHAS, não erro.
 *
 * Cenário montado:
 *   A e B moram na mesma casa. C mora sozinho, em outra casa.
 *
 * Precisa de um projeto Supabase linkado com as migrations aplicadas, e das
 * variáveis de ambiente do .env.example. Sem elas, a suíte é pulada em vez de
 * falhar, para não travar `npm test` de quem só mexeu em cálculo puro.
 *
 * Roda com: npm run test:rls
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

const configurado = Boolean(URL && ANON && SERVICE);

const admin = configurado
  ? createClient(URL!, SERVICE!, { auth: { persistSession: false } })
  : null;

interface Ator {
  userId: string;
  email: string;
  client: SupabaseClient;
}

/** Cria um usuário confirmado e devolve um cliente anônimo já autenticado. */
async function criarAtor(sufixo: string): Promise<Ator> {
  const email = `rls-${sufixo}-${Date.now()}@come-come.test`;
  const password = `senha-de-teste-${sufixo}-${Date.now()}`;

  const { data: criado, error: erroCriacao } = await admin!.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (erroCriacao) throw erroCriacao;

  const client = createClient(URL!, ANON!, { auth: { persistSession: false } });
  const { error: erroLogin } = await client.auth.signInWithPassword({ email, password });
  if (erroLogin) throw erroLogin;

  return { userId: criado.user!.id, email, client };
}

describe.skipIf(!configurado)('RLS', () => {
  let a: Ator;
  let b: Ator;
  let c: Ator;
  let casaAB: string;
  let casaC: string;
  let alimentoTacoId: string;
  let itemDispensaAB: string;
  let registroDeA: string;

  beforeAll(async () => {
    [a, b, c] = await Promise.all([criarAtor('a'), criarAtor('b'), criarAtor('c')]);

    // Montagem pela service role, que é como o script de seed da v1 funciona.
    const { data: casas, error } = await admin!
      .from('households')
      .insert([
        { name: 'Casa de A e B', created_by: a.userId },
        { name: 'Casa de C', created_by: c.userId },
      ])
      .select('id, name');
    if (error) throw error;

    casaAB = casas!.find((h) => h.name === 'Casa de A e B')!.id;
    casaC = casas!.find((h) => h.name === 'Casa de C')!.id;

    await admin!.from('profiles').insert([
      { id: a.userId, display_name: 'A', created_by: a.userId },
      { id: b.userId, display_name: 'B', created_by: b.userId },
      { id: c.userId, display_name: 'C', created_by: c.userId },
    ]);

    await admin!.from('household_members').insert([
      { household_id: casaAB, user_id: a.userId, role: 'owner', created_by: a.userId },
      { household_id: casaAB, user_id: b.userId, role: 'member', created_by: a.userId },
      { household_id: casaC, user_id: c.userId, role: 'owner', created_by: c.userId },
    ]);

    const { data: alimento } = await admin!
      .from('foods')
      .insert({ source: 'taco', taco_id: 999001, name: 'Arroz de teste, cozido', kcal: 124 })
      .select('id')
      .single();
    alimentoTacoId = alimento!.id;

    const { data: dispensa } = await admin!
      .from('pantry_items')
      .insert({
        household_id: casaAB,
        food_id: alimentoTacoId,
        name: 'Arroz de teste',
        quantity: 1000,
        purchased_on: '2026-08-01',
        opened_on: '2026-08-02',
        created_by: a.userId,
      })
      .select('id')
      .single();
    itemDispensaAB = dispensa!.id;

    const { data: registro } = await admin!
      .from('meal_logs')
      .insert({
        household_id: casaAB,
        user_id: a.userId,
        logged_date: '2026-08-20',
        origin: 'extra',
        title: 'Almoço de teste do A',
        kcal: 700,
        created_by: a.userId,
      })
      .select('id')
      .single();
    registroDeA = registro!.id;

    await admin!.from('nutrition_targets').insert({
      user_id: a.userId,
      effective_from: '2026-08-01',
      basis_weight_kg: 70,
      basis_height_cm: 175,
      basis_age_years: 30,
      activity_factor: 1.55,
      bmr_kcal: 1649,
      tdee_kcal: 2555,
      calorie_delta_kcal: 500,
      kcal: 3050,
      protein_g: 140,
      carb_g: 430,
      fat_g: 85,
      fiber_g: 35,
      created_by: a.userId,
    });
  }, 60_000);

  afterAll(async () => {
    if (!configurado) return;

    await admin!.from('foods').delete().eq('taco_id', 999001);
    await admin!.from('households').delete().in('id', [casaAB, casaC]);

    // A limpeza CHECA o erro e falha alto. A versão anterior ignorava o retorno
    // de deleteUser, e com isso duas contas de teste vazaram silenciosamente
    // enquanto uma chave estrangeira sem ação de delete tornava impossível
    // apagar usuário. O bug era do schema, mas quem o escondeu foi este bloco.
    const falhas: string[] = [];
    for (const ator of [a, b, c]) {
      if (!ator?.userId) continue;
      const { error } = await admin!.auth.admin.deleteUser(ator.userId);
      if (error) falhas.push(`${ator.email}: ${error.message}`);
    }

    if (falhas.length > 0) {
      throw new Error(
        'Contas de teste vazaram no banco, limpe à mão:\n' + falhas.join('\n'),
      );
    }
  }, 60_000);

  describe('A cozinha é da casa', () => {
    it('B lê a dispensa que A criou', async () => {
      const { data } = await b.client.from('pantry_items').select('id').eq('id', itemDispensaAB);
      expect(data).toHaveLength(1);
    });

    it('B escreve na dispensa da casa', async () => {
      const { error } = await b.client
        .from('pantry_items')
        .update({ note: 'quase acabando' })
        .eq('id', itemDispensaAB);
      expect(error).toBeNull();
    });

    it('C não vê a dispensa de outra casa', async () => {
      const { data } = await c.client.from('pantry_items').select('id').eq('id', itemDispensaAB);
      expect(data).toHaveLength(0);
    });

    it('C não consegue escrever na dispensa de outra casa', async () => {
      const { data } = await c.client
        .from('pantry_items')
        .update({ note: 'invasão' })
        .eq('id', itemDispensaAB)
        .select('id');
      expect(data ?? []).toHaveLength(0);
    });

    it('C não consegue inserir na casa de A e B', async () => {
      const { error } = await c.client.from('pantry_items').insert({
        household_id: casaAB,
        name: 'contrabando',
        created_by: c.userId,
      });
      expect(error).not.toBeNull();
    });
  });

  describe('O corpo é de cada um', () => {
    it('B lê o registro alimentar de A, porque shares_data está ligado', async () => {
      const { data } = await b.client.from('meal_logs').select('id').eq('id', registroDeA);
      expect(data).toHaveLength(1);
    });

    it('B NÃO escreve no registro alimentar de A', async () => {
      const { data } = await b.client
        .from('meal_logs')
        .update({ kcal: 1 })
        .eq('id', registroDeA)
        .select('id');
      expect(data ?? []).toHaveLength(0);
    });

    it('B NÃO insere registro alimentar em nome de A', async () => {
      const { error } = await b.client.from('meal_logs').insert({
        household_id: casaAB,
        user_id: a.userId,
        logged_date: '2026-08-21',
        origin: 'extra',
        title: 'refeição plantada',
        created_by: b.userId,
      });
      expect(error).not.toBeNull();
    });

    it('B NÃO altera a meta nutricional de A', async () => {
      const { data } = await b.client
        .from('nutrition_targets')
        .update({ kcal: 100 })
        .eq('user_id', a.userId)
        .select('id');
      expect(data ?? []).toHaveLength(0);
    });

    it('C não vê nada do registro alimentar de A', async () => {
      const { data } = await c.client.from('meal_logs').select('id');
      expect(data).toHaveLength(0);
    });

    it('C não vê a meta nutricional de ninguém', async () => {
      const { data } = await c.client.from('nutrition_targets').select('id');
      expect(data).toHaveLength(0);
    });

    it('B para de ver o registro de A quando A desliga shares_data', async () => {
      await a.client
        .from('household_members')
        .update({ shares_data: false })
        .eq('user_id', a.userId);

      const { data: escondido } = await b.client
        .from('meal_logs')
        .select('id')
        .eq('id', registroDeA);
      expect(escondido).toHaveLength(0);

      // A continua vendo o próprio registro.
      const { data: proprio } = await a.client
        .from('meal_logs')
        .select('id')
        .eq('id', registroDeA);
      expect(proprio).toHaveLength(1);

      await a.client
        .from('household_members')
        .update({ shares_data: true })
        .eq('user_id', a.userId);
    });
  });

  describe('O catálogo da TACO é intocável', () => {
    it('todo autenticado lê o catálogo global, inclusive quem está fora da casa', async () => {
      const { data } = await c.client.from('foods').select('id').eq('id', alimentoTacoId);
      expect(data).toHaveLength(1);
    });

    it('ninguém insere alimento com source taco', async () => {
      const { error } = await a.client.from('foods').insert({
        source: 'taco',
        taco_id: 999002,
        name: 'Alimento forjado',
        created_by: a.userId,
      });
      expect(error).not.toBeNull();
    });

    it('ninguém altera uma linha da TACO', async () => {
      const { data } = await a.client
        .from('foods')
        .update({ kcal: 1 })
        .eq('id', alimentoTacoId)
        .select('id');
      expect(data ?? []).toHaveLength(0);
    });

    it('alimento customizado exige household_id da própria casa', async () => {
      const { error } = await c.client.from('foods').insert({
        source: 'custom',
        household_id: casaAB,
        name: 'Customizado invasor',
        created_by: c.userId,
      });
      expect(error).not.toBeNull();
    });
  });

  describe('As views respeitam a RLS', () => {
    it('v_daily_nutrition não vaza o dia de A para C', async () => {
      const { data } = await c.client.from('v_daily_nutrition').select('user_id');
      expect(data ?? []).toHaveLength(0);
    });

    it('v_daily_nutrition entrega o dia de A para o próprio A', async () => {
      const { data } = await a.client
        .from('v_daily_nutrition')
        .select('kcal')
        .eq('logged_date', '2026-08-20');
      expect(data).toHaveLength(1);
      expect(Number(data![0].kcal)).toBe(700);
    });

    it('v_pantry_reconciliation não vaza a dispensa da casa AB para C', async () => {
      const { data } = await c.client.from('v_pantry_reconciliation').select('pantry_item_id');
      expect(data ?? []).toHaveLength(0);
    });
  });

  describe('Colunas geradas', () => {
    it('o IMC sai calculado do banco, sem a aplicação mandar o valor', async () => {
      await admin!.from('body_measurements').insert({
        user_id: a.userId,
        measured_on: '2026-08-01',
        weight_kg: 70,
        height_cm: 175,
        created_by: a.userId,
      });

      const { data } = await a.client
        .from('body_measurements')
        .select('bmi')
        .eq('measured_on', '2026-08-01')
        .single();

      // 70 / 1.75^2 = 22.857
      expect(Number(data!.bmi)).toBeCloseTo(22.86, 2);
    });

    it('a dispensa calcula a duração e o status sozinha', async () => {
      await admin!
        .from('pantry_items')
        .update({ finished_on: '2026-08-16' })
        .eq('id', itemDispensaAB);

      const { data } = await a.client
        .from('pantry_items')
        .select('days_in_use, days_to_open, status')
        .eq('id', itemDispensaAB)
        .single();

      expect(data!.days_in_use).toBe(14);
      expect(data!.days_to_open).toBe(1);
      expect(data!.status).toBe('finished');
    });
  });
});
