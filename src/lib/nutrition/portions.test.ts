/**
 * Testes da mecânica de conversão e soma, não da tabela nutricional em si: os
 * valores por 100 g usados como entrada são aproximações. A conferência contra a
 * TACO real é o teste da Fase 2.
 */

import { describe, expect, it } from 'vitest';

import { progressAgainstTarget, scaleMacros, sumMacros, toGrams } from './portions';
import { type Macros } from './types';

const AVEIA_POR_100G: Macros = {
  kcal: 394,
  proteinG: 13.9,
  carbG: 66.6,
  fatG: 8.5,
  fiberG: 9.1,
};

describe('Conversão para gramas', () => {
  it('grama passa direto', () => {
    expect(toGrams({ value: 65, unit: 'g' })).toEqual({
      quantityG: 65,
      assumedDensity: false,
    });
  });

  it('mililitro usa a densidade quando ela existe', () => {
    // 250 ml de leite integral, densidade 1,03
    const r = toGrams({ value: 250, unit: 'ml', densityGPerMl: 1.03 });
    expect(r.quantityG).toBeCloseTo(257.5, 1);
    expect(r.assumedDensity).toBe(false);
  });

  it('mililitro sem densidade assume 1 e sinaliza, em vez de mentir calado', () => {
    const r = toGrams({ value: 250, unit: 'ml' });
    expect(r.quantityG).toBe(250);
    expect(r.assumedDensity).toBe(true);
  });

  it('porção nomeada multiplica pelo peso de uma unidade', () => {
    // "3 colheres de sopa de aveia", 1 colher = 20 g
    expect(toGrams({ value: 3, unit: 'portion', portionGrams: 20 }).quantityG).toBe(60);
  });

  it('porção sem gramatura definida falha em vez de assumir 1 g', () => {
    expect(() => toGrams({ value: 3, unit: 'portion' })).toThrow(/gramas/);
  });
});

describe('Escala de macros', () => {
  it('escala a partir da base de 100 g da TACO', () => {
    const m = scaleMacros(AVEIA_POR_100G, 65);
    expect(m.kcal).toBeCloseTo(256.1, 1);
    expect(m.proteinG).toBeCloseTo(9.035, 2);
  });

  it('respeita base diferente de 100, para alimento customizado por porção', () => {
    const porPote: Macros = { kcal: 100, proteinG: 5, carbG: 10, fatG: 3, fiberG: 0 };
    expect(scaleMacros(porPote, 170, 170).kcal).toBe(100);
  });

  it('quantidade zero devolve zero, sem NaN', () => {
    const m = scaleMacros(AVEIA_POR_100G, 0);
    expect(m.kcal).toBe(0);
    expect(Number.isNaN(m.proteinG)).toBe(false);
  });
});

describe('Soma de macros', () => {
  it('lista vazia devolve zeros, não undefined', () => {
    expect(sumMacros([])).toEqual({
      kcal: 0,
      proteinG: 0,
      carbG: 0,
      fatG: 0,
      fiberG: 0,
    });
  });

  it('soma os itens de uma refeição', () => {
    const total = sumMacros([
      scaleMacros(AVEIA_POR_100G, 65),
      { kcal: 155, proteinG: 8, carbG: 12, fatG: 8.5, fiberG: 0 },
      { kcal: 98, proteinG: 1.3, carbG: 26, fatG: 0.1, fiberG: 2 },
    ]);
    expect(total.kcal).toBeCloseTo(509.1, 1);
    expect(total.fiberG).toBeCloseTo(7.915, 2);
  });

  it('não muta os itens de entrada', () => {
    const item = { ...AVEIA_POR_100G };
    sumMacros([item, item]);
    expect(item).toEqual(AVEIA_POR_100G);
  });
});

describe('Progresso contra a meta', () => {
  const meta: Macros = {
    kcal: 3050,
    proteinG: 140,
    carbG: 430,
    fatG: 85,
    fiberG: 35,
  };

  it('separa percentual real de largura da barra quando estoura', () => {
    // Caso real e comum: um plano montado para ganho de massa entrega bem mais
    // proteína do que a meta, e a barra não pode estourar visualmente no
    // primeiro dia de uso.
    const p = progressAgainstTarget({ ...meta, proteinG: 182 }, meta);
    expect(p.proteinG.percent).toBe(130);
    expect(p.proteinG.barPercent).toBe(100);
    expect(p.proteinG.over).toBe(true);
    expect(p.proteinG.remaining).toBe(0);
  });

  it('calcula o que falta quando está abaixo', () => {
    const p = progressAgainstTarget({ ...meta, kcal: 2135 }, meta);
    expect(p.kcal.percent).toBe(70);
    expect(p.kcal.barPercent).toBe(70);
    expect(p.kcal.over).toBe(false);
    expect(p.kcal.remaining).toBe(915);
  });

  it('meta zerada não gera divisão por zero', () => {
    const p = progressAgainstTarget(meta, { ...meta, fiberG: 0 });
    expect(p.fiberG.percent).toBe(0);
    expect(Number.isFinite(p.fiberG.percent)).toBe(true);
  });
});
