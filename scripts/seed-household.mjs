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

const [householdName, ...emails] = process.argv.slice(2);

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
    const displayName = user.email.split("@")[0];

    const { error: profileError } = await admin
      .from("profiles")
      .upsert(
        { id: user.id, display_name: displayName, created_by: user.id },
        { onConflict: "id", ignoreDuplicates: true },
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

    console.log(`  ${user.email} ligado como ${index === 0 ? "owner" : "member"}`);
  }

  console.log("\npronto. As contas já entram no app e enxergam a mesma dispensa.");
}

main().catch((error) => {
  console.error("falhou:", error.message ?? error);
  process.exit(1);
});
