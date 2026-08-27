"use client";

import { useRef, useState, useTransition } from "react";

import { addPantryItemAction } from "@/app/(app)/dispensa/actions";
import { localDateString } from "@/lib/date";

/**
 * Cadastro de item.
 *
 * Fica fechado por padrão e abre num toque. O caminho rápido é só o nome: tudo o
 * mais é opcional, porque exigir marca, quantidade e data transformaria "guardei
 * a compra" numa sessão de digitação, e a tela deixaria de ser usada na semana
 * seguinte.
 */
export function AddPantryItem() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);

    startTransition(async () => {
      const result = await addPantryItemAction(formData);
      if (result.ok) {
        formRef.current?.reset();
        setOpen(false);
      } else {
        setError(result.message);
      }
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-5 w-full rounded-2xl border border-dashed border-border py-3.5 text-sm font-semibold text-accent transition-colors hover:bg-accent-soft"
      >
        Adicionar item
      </button>
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="mb-5 rounded-2xl border border-border bg-surface p-4"
    >
      <div className="flex flex-col gap-3">
        <Field label="O que é" hint="obrigatório">
          <input
            name="name"
            required
            autoFocus
            placeholder="Aveia em flocos"
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <Field label="Quantidade">
            <input
              name="quantity"
              inputMode="decimal"
              placeholder="500"
              className={inputClass}
            />
          </Field>
          <Field label="Unidade">
            <select name="unit" defaultValue="g" className={inputClass}>
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="un">un</option>
            </select>
          </Field>
        </div>

        <Field label="Marca">
          <input name="brand" placeholder="opcional" className={inputClass} />
        </Field>

        <Field label="Comprei em">
          <input
            type="date"
            name="purchasedOn"
            defaultValue={localDateString()}
            className={inputClass}
          />
        </Field>

        <label className="flex items-center gap-2.5 text-sm text-text">
          <input
            type="checkbox"
            name="alreadyOpen"
            className="size-4 accent-[var(--accent)]"
          />
          Já está aberto
        </label>
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? "Salvando..." : "Salvar"}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          className="rounded-xl bg-surface-raised px-4 py-3 text-sm font-medium text-text-muted"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

// text-base e não text-sm: abaixo de 16px o Safari dá zoom sozinho ao focar o
// campo, e a tela inteira pula.
const inputClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base text-text outline-none transition-colors focus:border-accent";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-text">
        {label}
        {hint ? (
          <span className="ml-1.5 font-normal text-text-faint">{hint}</span>
        ) : null}
      </span>
      {children}
    </label>
  );
}
