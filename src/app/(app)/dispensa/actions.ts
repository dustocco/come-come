"use server";

import { revalidatePath } from "next/cache";

import {
  createPantryItem,
  setPantryMilestone,
  softDeletePantryItem,
} from "@/lib/db/pantry";

/**
 * Ações da Dispensa.
 *
 * Devolvem `{ ok }` em vez de lançar, porque a interface precisa poder desfazer
 * um update otimista e mostrar "tentar de novo". Exceção que sobe até o boundary
 * de erro derruba a tela inteira e leva junto o resto da lista, que continuava
 * perfeitamente válida.
 */

export type ActionResult = { ok: true } | { ok: false; message: string };

function fail(error: unknown): ActionResult {
  console.error("[dispensa]", error);
  return {
    ok: false,
    message: "Não deu para salvar agora. Tente de novo.",
  };
}

const UNITS = ["g", "ml", "un"] as const;
type Unit = (typeof UNITS)[number];

export async function addPantryItemAction(
  formData: FormData,
): Promise<ActionResult> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, message: "O nome é obrigatório." };

  const rawQuantity = String(formData.get("quantity") ?? "").trim();
  const quantity = rawQuantity ? Number(rawQuantity.replace(",", ".")) : null;
  if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0)) {
    return { ok: false, message: "A quantidade precisa ser um número maior que zero." };
  }

  const rawUnit = String(formData.get("unit") ?? "g");
  const unit: Unit = (UNITS as readonly string[]).includes(rawUnit)
    ? (rawUnit as Unit)
    : "g";

  const purchasedOn = String(formData.get("purchasedOn") ?? "") || null;
  const alreadyOpen = formData.get("alreadyOpen") === "on";
  // Item cadastrado já aberto usa a própria data de compra como abertura: é o
  // caso de quem só lembrou de cadastrar depois de começar a usar.
  const openedOn = alreadyOpen ? purchasedOn : null;

  try {
    await createPantryItem({
      name,
      brand: String(formData.get("brand") ?? "").trim() || null,
      quantity,
      unit,
      purchasedOn,
      openedOn,
      note: String(formData.get("note") ?? "").trim() || null,
    });
    revalidatePath("/dispensa");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function openPantryItemAction(
  id: string,
  todayIso: string | null,
): Promise<ActionResult> {
  try {
    await setPantryMilestone(id, "opened_on", todayIso);
    revalidatePath("/dispensa");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function finishPantryItemAction(
  id: string,
  todayIso: string | null,
): Promise<ActionResult> {
  try {
    await setPantryMilestone(id, "finished_on", todayIso);
    revalidatePath("/dispensa");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function discardPantryItemAction(
  id: string,
  todayIso: string | null,
): Promise<ActionResult> {
  try {
    await setPantryMilestone(id, "discarded_on", todayIso);
    revalidatePath("/dispensa");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removePantryItemAction(id: string): Promise<ActionResult> {
  try {
    await softDeletePantryItem(id);
    revalidatePath("/dispensa");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
