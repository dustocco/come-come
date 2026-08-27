"use client";

import { useState, useTransition } from "react";

import {
  discardPantryItemAction,
  finishPantryItemAction,
  openPantryItemAction,
  removePantryItemAction,
} from "@/app/(app)/dispensa/actions";
import { formatShortDate, localDateString, relativeDays } from "@/lib/date";
import type { PantryItem } from "@/lib/db/pantry";

/**
 * Uma embalagem física da dispensa.
 *
 * O ciclo inteiro é de dois toques: "abri hoje" e "acabou hoje". Se marcar
 * custasse mais que isso, ninguém marcaria, e sem os dois marcos a coluna gerada
 * `days_in_use` fica nula e a tela perde a única pergunta que veio responder.
 *
 * A data enviada é a do CLIENTE, no fuso local, nunca `current_date` no banco.
 */
export function PantryItemCard({ item }: { item: PantryItem }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message ?? "Não deu para salvar.");
    });
  }

  const today = localDateString();
  const quantity =
    item.quantity !== null
      ? `${Number(item.quantity).toLocaleString("pt-BR")} ${item.unit}`
      : null;

  return (
    <li
      className={`rounded-2xl border border-border bg-surface p-4 transition-opacity ${
        pending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-text">{item.name}</h3>
          <p className="mt-0.5 text-sm text-text-muted">
            {[item.brand, quantity].filter(Boolean).join(" · ") || "sem detalhes"}
          </p>
        </div>
        <StatusBadge item={item} today={today} />
      </div>

      <Timeline item={item} today={today} />

      <div className="mt-3 flex flex-wrap gap-2">
        {item.status === "in_stock" ? (
          <Action
            label="Abri hoje"
            primary
            disabled={pending}
            onClick={() => run(() => openPantryItemAction(item.id, today))}
          />
        ) : null}

        {item.status === "in_use" ? (
          <>
            <Action
              label="Acabou hoje"
              primary
              disabled={pending}
              onClick={() => run(() => finishPantryItemAction(item.id, today))}
            />
            <Action
              label="Estraguei"
              disabled={pending}
              onClick={() => run(() => discardPantryItemAction(item.id, today))}
            />
            <Action
              label="Desfazer abertura"
              disabled={pending}
              onClick={() => run(() => openPantryItemAction(item.id, null))}
            />
          </>
        ) : null}

        {item.status === "finished" || item.status === "discarded" ? (
          <Action
            label="Reabrir"
            disabled={pending}
            onClick={() =>
              run(() =>
                item.status === "finished"
                  ? finishPantryItemAction(item.id, null)
                  : discardPantryItemAction(item.id, null),
              )
            }
          />
        ) : null}

        {confirmingRemoval ? (
          <>
            <Action
              label="Confirmar exclusão"
              danger
              disabled={pending}
              onClick={() => run(() => removePantryItemAction(item.id))}
            />
            <Action
              label="Cancelar"
              disabled={pending}
              onClick={() => setConfirmingRemoval(false)}
            />
          </>
        ) : (
          <Action
            label="Excluir"
            disabled={pending}
            onClick={() => setConfirmingRemoval(true)}
          />
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </li>
  );
}

function StatusBadge({ item, today }: { item: PantryItem; today: string }) {
  const map = {
    in_stock: { label: "No estoque", className: "bg-surface-raised text-text-muted" },
    in_use: { label: "Em uso", className: "bg-accent-soft text-accent" },
    finished: { label: "Acabou", className: "bg-surface-raised text-text-faint" },
    discarded: { label: "Estragou", className: "bg-warn-soft text-warn" },
  } as const;

  const status = (item.status ?? "in_stock") as keyof typeof map;
  const { label, className } = map[status];

  // Item em uso mostra há quanto tempo, porque é a informação que responde
  // "preciso comprar de novo?" sem precisar de estoque.
  const suffix =
    status === "in_use" && item.opened_on
      ? ` · ${relativeDays(item.opened_on, today)}`
      : status === "finished" && item.days_in_use !== null
        ? ` · ${item.days_in_use} dias`
        : "";

  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${className}`}
    >
      {label}
      {suffix}
    </span>
  );
}

function Timeline({ item, today }: { item: PantryItem; today: string }) {
  const marks: string[] = [];

  if (item.purchased_on) marks.push(`comprei ${formatShortDate(item.purchased_on)}`);
  if (item.opened_on) marks.push(`abri ${formatShortDate(item.opened_on)}`);
  if (item.finished_on) marks.push(`acabou ${formatShortDate(item.finished_on)}`);
  if (item.discarded_on) marks.push(`estragou ${formatShortDate(item.discarded_on)}`);

  if (marks.length === 0) return null;

  const shelfTime =
    item.status === "in_stock" && item.purchased_on
      ? ` · parado ${relativeDays(item.purchased_on, today)}`
      : "";

  return (
    <p className="mt-2 text-xs text-text-faint">
      {marks.join(" · ")}
      {shelfTime}
    </p>
  );
}

function Action({
  label,
  onClick,
  disabled,
  primary,
  danger,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  const tone = primary
    ? "bg-accent text-accent-contrast hover:bg-accent-hover"
    : danger
      ? "bg-danger-soft text-danger"
      : "bg-surface-raised text-text-muted hover:text-text";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${tone}`}
    >
      {label}
    </button>
  );
}
