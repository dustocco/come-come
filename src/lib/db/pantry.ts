import "server-only";

import { createServerSupabase } from "@/lib/supabase/server";
import { getSessionScope } from "@/lib/db/session";
import type { Database } from "@/lib/db/types";

/**
 * Acesso a dado da dispensa.
 *
 * Componente não fala com banco direto, passa por aqui. Toda função resolve o
 * escopo da sessão e deixa a RLS decidir o resto: nenhuma destas queries filtra
 * por `household_id` na aplicação, porque a policy já faz isso no banco. Filtrar
 * de novo aqui daria a impressão errada de que a segurança está no TypeScript.
 */

export type PantryItem = Database["public"]["Tables"]["pantry_items"]["Row"];
export type PantryStatus = "in_stock" | "in_use" | "finished" | "discarded";

export interface PantryGroups {
  inUse: PantryItem[];
  inStock: PantryItem[];
  history: PantryItem[];
}

export async function listPantryItems(): Promise<PantryGroups> {
  const supabase = await createServerSupabase();

  const { data, error } = await supabase
    .from("pantry_items")
    .select("*")
    .is("deleted_at", null)
    .order("opened_on", { ascending: false, nullsFirst: false })
    .order("purchased_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw error;

  const items = data ?? [];
  return {
    inUse: items.filter((i) => i.status === "in_use"),
    inStock: items.filter((i) => i.status === "in_stock"),
    history: items.filter(
      (i) => i.status === "finished" || i.status === "discarded",
    ),
  };
}

export interface DurationInsight {
  name: string;
  cycles: number;
  avgDaysInUse: number;
}

/**
 * Quanto cada alimento costuma durar nesta casa.
 *
 * É o "auxiliando nas compras" do brief, e sai das colunas geradas, sem estoque
 * nenhum. Só aparece com pelo menos dois ciclos fechados: uma amostra de um
 * pacote não é média, é anedota.
 */
export async function listDurationInsights(): Promise<DurationInsight[]> {
  const supabase = await createServerSupabase();

  const { data, error } = await supabase
    .from("v_pantry_duration_history")
    .select("name, cycles, avg_days_in_use")
    .order("cycles", { ascending: false });

  if (error) throw error;

  return (data ?? [])
    .filter((row) => (row.cycles ?? 0) >= 2 && row.avg_days_in_use !== null)
    .map((row) => ({
      name: row.name!,
      cycles: row.cycles!,
      avgDaysInUse: Number(row.avg_days_in_use),
    }));
}

export interface NewPantryItem {
  name: string;
  brand?: string | null;
  quantity?: number | null;
  unit: "g" | "ml" | "un";
  purchasedOn: string | null;
  /** Quando o item já entra aberto, o que é o caso comum de cadastro atrasado. */
  openedOn?: string | null;
  note?: string | null;
}

export async function createPantryItem(input: NewPantryItem): Promise<void> {
  const scope = await getSessionScope();
  const supabase = await createServerSupabase();

  const { error } = await supabase.from("pantry_items").insert({
    household_id: scope.householdId,
    created_by: scope.userId,
    name: input.name,
    brand: input.brand || null,
    quantity: input.quantity ?? null,
    unit: input.unit,
    purchased_on: input.purchasedOn,
    opened_on: input.openedOn ?? null,
    note: input.note || null,
  });

  if (error) throw error;
}

type Milestone = "opened_on" | "finished_on" | "discarded_on";

/**
 * Marca um dos três marcos do ciclo de vida.
 *
 * `date` vem do cliente, no fuso local, e nunca de `current_date` no banco. Ver
 * src/lib/date.ts para o porquê.
 *
 * Passar `null` desfaz o marco, que é o desfazer de quem tocou no botão errado.
 * Sem isso o único caminho de correção seria apagar e recadastrar o item, e a
 * data de compra se perderia junto.
 */
export async function setPantryMilestone(
  id: string,
  milestone: Milestone,
  date: string | null,
): Promise<void> {
  const supabase = await createServerSupabase();

  // Desfazer "abri" precisa limpar "acabou" junto, senão a linha fica com fim
  // sem início e a constraint de datas do schema recusa a escrita.
  const patch: Partial<Record<Milestone, string | null>> =
    milestone === "opened_on" && date === null
      ? { opened_on: null, finished_on: null, discarded_on: null }
      : { [milestone]: date };

  const { error } = await supabase
    .from("pantry_items")
    .update(patch)
    .eq("id", id)
    .is("deleted_at", null);

  if (error) throw error;
}

/**
 * Soft delete. Nunca remoção física, porque o histórico de duração de um
 * alimento é justamente o que a tela existe para acumular.
 */
export async function softDeletePantryItem(id: string): Promise<void> {
  const supabase = await createServerSupabase();

  const { error } = await supabase
    .from("pantry_items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}
