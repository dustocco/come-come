import Link from "next/link";

/**
 * Cabeçalho de tela e estado vazio.
 *
 * O estado vazio existe como componente porque as quatro telas precisam de um, e
 * não de um `undefined` renderizado. Um deles é sempre a primeira coisa que a
 * segunda pessoa da casa vê: ela entra sem perfil, sem meta e sem registro
 * nenhum. Se essa tela for uma página em branco, ela fecha o app e não volta.
 */

export function ScreenHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <h2 className="text-base font-semibold text-text">{title}</h2>
      <p className="max-w-xs text-sm leading-relaxed text-text-muted">
        {description}
      </p>
      {action ? (
        <Link
          href={action.href}
          className="mt-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/**
 * Aviso de que a conta não está ligada a nenhuma casa.
 *
 * Modo de falha real desta v1: as contas são criadas à mão no painel do
 * Supabase, então esquecer de rodar o seed produz um usuário logado que não vê
 * absolutamente nada, em nenhuma tela, sem erro nenhum, porque a RLS nega
 * devolvendo zero linhas. Sem esta tela, o sintoma é "o app está quebrado".
 */
export function NoHouseholdNotice() {
  return (
    <div className="rounded-2xl border border-warn/30 bg-warn-soft px-5 py-6">
      <h2 className="text-base font-semibold text-text">
        Sua conta ainda não está ligada a nenhuma casa
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-text-muted">
        Enquanto isso não for feito, todas as telas ficam vazias, porque a regra
        de acesso do banco não devolve nenhuma linha. Não é erro do app.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-text-muted">
        Peça para rodar <code className="font-mono text-xs">npm run seed:household</code> para
        criar a casa e ligar as contas.
      </p>
    </div>
  );
}
