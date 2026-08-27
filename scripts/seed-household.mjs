/**
 * Cria a casa e liga contas já existentes a ela.
 *
 * A v1 não tem cadastro público: as contas nascem à mão no painel do Supabase
 * (Authentication > Users > Add user, com "Auto Confirm User" ligado). Este
 * script faz o resto, que a interface não faz porque não existe fluxo de convite.
 *
 * Uso:
 *   node scripts/seed-household.mjs "Nome da casa" email1@exemplo.com [email2@...]
 *
 * Cada e-mail aceita um nome de exibição depois de dois-pontos:
 *   node scripts/seed-household.mjs "Nossa casa" "ana@ex.com:Ana" "bo@ex.com:Bo"
 *
 * Sem isso o nome vira o pedaço do e-mail antes do arroba, que quase nunca é o
 * nome da pessoa.
 *
 * O primeiro e-mail vira `owner`, os demais viram `member`. Idempotente: rodar
 * de novo com a mesma casa não duplica nada.
 *
 * Roda com service role, que ignora RLS. É exatamente por isso que ele é um
 * script de linha de comando e não uma rota do app.
 */

import { existsSync, readFileSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  if (!existsSync(".env.local")) {
    throw new Error("Rode a partir da raiz do projeto: falta .env.local");
  }
  const env = {};
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (match) env[match[1]] = match[2];
  }
  return env;
}

const [householdName, ...args] = process.argv.slice(2);

/** Aceita "email@dominio.com" ou "email@dominio.com:Nome de Exibição". */
const entries = args.map((arg) => {
  const at = arg.indexOf("@");
  const colon = arg.indexOf(":", at);
  return colon === -1
    ? { email: arg, displayName: null }
    : { email: arg.slice(0, colon), displayName: arg.slice(colon + 1).trim() };
});

const emails = entries.map((e) => e.email);

if (!householdName || emails.length === 0) {
  console.error(
    'Uso: node scripts/seed-household.mjs "Nome da casa" email1@exemplo.com [email2@...]',
  );
  process.exit(1);
}

const env = loadEnvLocal();
const admin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

/** Procura o usuário por e-mail. A conta precisa já existir no painel. */
async function findUserByEmail(email) {
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;

    const found = data.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase(),
    );
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function main() {
  const users = [];
  for (const email of emails) {
    const user = await findUserByEmail(email);
    if (!user) {
      console.error(
        `Conta não encontrada: ${email}\n` +
          "Crie primeiro no painel do Supabase, em Authentication > Users > Add user,\n" +
          'com "Auto Confirm User" ligado.',
      );
      process.exit(1);
    }
    users.push(user);
  }

  const owner = users[0];

  const { data: existing } = await admin
    .from("households")
    .select("id")
    .eq("name", householdName)
    .is("deleted_at", null)
    .maybeSingle();

  let householdId = existing?.id;

  if (householdId) {
    console.log(`casa "${householdName}" já existia, reusando`);
  } else {
    const { data, error } = await admin
      .from("households")
      .insert({ name: householdName, created_by: owner.id })
      .select("id")
      .single();
    if (error) throw error;
    householdId = data.id;
    console.log(`casa "${householdName}" criada`);
  }

  for (const [index, user] of users.entries()) {
    const displayName = entries[index].displayName || user.email.split("@")[0];

    // Sem ignoreDuplicates: rodar de novo com um nome diferente deve corrigir o
    // nome, não ser ignorado em silêncio.
    const { error: profileError } = await admin
      .from("profiles")
      .upsert(
        { id: user.id, display_name: displayName, created_by: user.id },
        { onConflict: "id" },
      );
    if (profileError) throw profileError;

    const { error: memberError } = await admin
      .from("household_members")
      .upsert(
        {
          household_id: householdId,
          user_id: user.id,
          role: index === 0 ? "owner" : "member",
          status: "active",
          created_by: owner.id,
        },
        { onConflict: "household_id,user_id", ignoreDuplicates: true },
      );
    if (memberError) throw memberError;

    console.log(
      `  ${displayName} <${user.email}> ligado como ${index === 0 ? "owner" : "member"}`,
    );
  }

  console.log("\npronto. As contas já entram no app e enxergam a mesma dispensa.");
}

main().catch((error) => {
  console.error("falhou:", error.message ?? error);
  process.exit(1);
});
