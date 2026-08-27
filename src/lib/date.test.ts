/**
 * O bug que estes testes existem para impedir:
 *
 * `new Date().toISOString().slice(0, 10)` é o jeito que todo mundo escreve, e
 * está errado para data de calendário. Ele converte para UTC antes de formatar,
 * então das 21h em diante no horário de Brasília ele devolve o dia SEGUINTE.
 *
 * Na dispensa isso faz um pacote aberto às 22h contar como aberto amanhã, e a
 * duração sair um dia menor. No registro de refeição, faz a ceia cair no dia
 * errado e o total do dia mentir todo santo dia.
 */

import { describe, expect, it } from "vitest";

import {
  daysBetween,
  formatShortDate,
  localDateString,
  parseLocalDate,
  relativeDays,
} from "./date";

describe("localDateString", () => {
  it("usa o dia LOCAL, não o dia UTC", () => {
    // 26/08 às 22h em Brasília (UTC-3) já é 27/08 em UTC.
    const noite = new Date(2026, 7, 26, 22, 30, 0);
    expect(localDateString(noite)).toBe("2026-08-26");
  });

  it("não é o mesmo que toISOString quando o fuso é negativo", () => {
    const noite = new Date(2026, 7, 26, 22, 30, 0);
    const viaUtc = noite.toISOString().slice(0, 10);

    // Este teste só é significativo rodando a oeste de Greenwich. Onde o
    // deslocamento for zero ou positivo, os dois coincidem e não há o que provar.
    if (noite.getTimezoneOffset() > 0) {
      expect(localDateString(noite)).not.toBe(viaUtc);
    }
  });

  it("preenche mês e dia com zero à esquerda", () => {
    expect(localDateString(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("acerta a virada do ano", () => {
    expect(localDateString(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
});

describe("parseLocalDate", () => {
  it("não desloca o dia ao ler uma string YYYY-MM-DD", () => {
    // `new Date('2026-08-26')` seria interpretado como meia-noite UTC, e num
    // fuso negativo vira 25/08 no horário local.
    const d = parseLocalDate("2026-08-26");
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(7);
    expect(d.getDate()).toBe(26);
  });

  it("faz a volta completa com localDateString", () => {
    expect(localDateString(parseLocalDate("2026-02-29"))).toBe("2026-03-01");
    expect(localDateString(parseLocalDate("2028-02-29"))).toBe("2028-02-29");
  });
});

describe("daysBetween", () => {
  it("conta os dias do ciclo verificado na tela", () => {
    expect(daysBetween("2026-08-12", "2026-08-26")).toBe(14);
  });

  it("atravessa mês", () => {
    expect(daysBetween("2026-07-10", "2026-07-30")).toBe(20);
  });

  it("atravessa o horário de verão sem perder nem ganhar dia", () => {
    // Se a conta fosse feita com timestamp cru, uma virada de horário de verão
    // no meio produziria 89,96 dias e o arredondamento salvaria por sorte.
    expect(daysBetween("2026-01-01", "2026-12-31")).toBe(364);
  });

  it("devolve zero para o mesmo dia e negativo para trás", () => {
    expect(daysBetween("2026-08-26", "2026-08-26")).toBe(0);
    expect(daysBetween("2026-08-26", "2026-08-24")).toBe(-2);
  });
});

describe("relativeDays", () => {
  it("fala como gente", () => {
    expect(relativeDays("2026-08-26", "2026-08-26")).toBe("hoje");
    expect(relativeDays("2026-08-25", "2026-08-26")).toBe("ontem");
    expect(relativeDays("2026-08-12", "2026-08-26")).toBe("há 14 dias");
  });

  it("data no futuro não vira número negativo na tela", () => {
    expect(relativeDays("2026-08-28", "2026-08-26")).toBe("hoje");
  });
});

describe("formatShortDate", () => {
  it("formata em pt-BR sem ponto no mês abreviado", () => {
    expect(formatShortDate("2026-08-12")).toBe("12 de ago");
  });
});
