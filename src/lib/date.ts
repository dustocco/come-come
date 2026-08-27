/**
 * Data local, como string `YYYY-MM-DD`.
 *
 * O app grava data de calendário (`date` no Postgres), nunca instante. Isso é
 * invariante do projeto e está no AGENTS.md: o banco não deriva a data de
 * `now()`, quem manda é o cliente, no fuso de quem está usando.
 *
 * O motivo é o mesmo em toda tela: uma ceia às 22h em Brasília é 01h UTC do dia
 * seguinte. Se o servidor derivasse a data, a ceia cairia no dia errado e o
 * total do dia mentiria todo santo dia. Na dispensa o efeito é mais discreto e
 * igualmente errado: abrir um pacote às 22h contaria como o dia seguinte, e a
 * duração sairia um dia menor.
 *
 * `toISOString()` NÃO serve aqui, porque converte para UTC antes de formatar. É
 * exatamente o bug que este arquivo existe para evitar.
 */

export function localDateString(date = new Date()): string {
  const ano = date.getFullYear();
  const mes = String(date.getMonth() + 1).padStart(2, "0");
  const dia = String(date.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

/** Aceita `YYYY-MM-DD` e devolve um Date no fuso local, sem deslocar o dia. */
export function parseLocalDate(iso: string): Date {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

const FORMATO_CURTO = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
});

const FORMATO_LONGO = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

export function formatShortDate(iso: string): string {
  return FORMATO_CURTO.format(parseLocalDate(iso)).replace(".", "");
}

export function formatLongDate(iso: string): string {
  return FORMATO_LONGO.format(parseLocalDate(iso));
}

/** Dias completos entre duas datas de calendário. */
export function daysBetween(fromIso: string, toIso: string): number {
  const ms = parseLocalDate(toIso).getTime() - parseLocalDate(fromIso).getTime();
  return Math.round(ms / 86_400_000);
}

/** "há 3 dias", "hoje", "ontem". Para contar tempo de prateleira. */
export function relativeDays(fromIso: string, todayIso: string): string {
  const dias = daysBetween(fromIso, todayIso);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
}
