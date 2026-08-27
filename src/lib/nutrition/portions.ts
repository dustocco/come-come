/**
 * Conversão de porção para grama, e soma de macros.
 *
 * Regra central do app: a conversão acontece UMA vez, na escrita, e o que se
 * persiste é sempre grama. Nenhuma tela recalcula. O que o humano digitou fica
 * guardado em paralelo (`input_value`, `input_unit`, `food_portion_id`) só para
 * a tela reexibir "3 colheres" em vez de "45 g".
 */

import { type Macros, ZERO_MACROS } from './types';

export type InputUnit = 'g' | 'ml' | 'portion';

export interface PortionInput {
  value: number;
  unit: InputUnit;
  /** Gramas de uma unidade da porção nomeada. Obrigatório quando unit é 'portion'. */
  portionGrams?: number;
  /** Densidade do alimento. Obrigatório para converter 'ml' com precisão. */
  densityGPerMl?: number;
}

export interface PortionResult {
  quantityG: number;
  /** Verdadeiro quando faltou densidade e a conversão assumiu 1 g/ml. */
  assumedDensity: boolean;
}

/**
 * Resolve o que o usuário digitou para gramas.
 *
 * Quando falta densidade, assume 1 g/ml e sinaliza, para a interface avisar em
 * vez de mentir em silêncio. Leite integral, por exemplo, tem cerca de 1,03.
 */
export function toGrams(input: PortionInput): PortionResult {
  switch (input.unit) {
    case 'g':
      return { quantityG: input.value, assumedDensity: false };

    case 'ml': {
      const density = input.densityGPerMl;
      return {
        quantityG: input.value * (density ?? 1),
        assumedDensity: density === undefined,
      };
    }

    case 'portion': {
      if (input.portionGrams === undefined) {
        throw new Error('Porção nomeada exige o peso em gramas de uma unidade.');
      }
      return { quantityG: input.value * input.portionGrams, assumedDensity: false };
    }
  }
}

/**
 * Macros de uma quantidade em gramas, a partir dos valores da base do alimento.
 *
 * `baseQuantity` é 100 para toda linha da TACO, mas fica explícito porque
 * alimento customizado pode ter outra base (rótulo por porção, por exemplo).
 */
export function scaleMacros(
  perBase: Macros,
  quantityG: number,
  baseQuantity = 100,
): Macros {
  const factor = quantityG / baseQuantity;
  return {
    kcal: perBase.kcal * factor,
    proteinG: perBase.proteinG * factor,
    carbG: perBase.carbG * factor,
    fatG: perBase.fatG * factor,
    fiberG: perBase.fiberG * factor,
  };
}

/** Soma de vários conjuntos de macros, para totalizar refeição ou dia. */
export function sumMacros(items: readonly Macros[]): Macros {
  return items.reduce<Macros>(
    (total, item) => ({
      kcal: total.kcal + item.kcal,
      proteinG: total.proteinG + item.proteinG,
      carbG: total.carbG + item.carbG,
      fatG: total.fatG + item.fatG,
      fiberG: total.fiberG + item.fiberG,
    }),
    { ...ZERO_MACROS },
  );
}

export interface MacroProgress {
  /** Percentual real, pode passar de 100. */
  percent: number;
  /** Percentual para a largura da barra, limitado a 100. */
  barPercent: number;
  consumed: number;
  target: number;
  remaining: number;
  over: boolean;
}

/**
 * Progresso de cada macro contra a meta.
 *
 * `percent` e `barPercent` são separados de propósito. Um plano montado para
 * ganho de massa costuma entregar bem mais proteína do que a meta, então passar
 * de 100% acontece no primeiro dia de uso, não em caso raro. Uma barra que
 * estoura visualmente logo de cara destrói a confiança na tela: a barra limita em
 * 100 e o número real aparece ao lado. Excesso de proteína em bulk é neutro, e a
 * copy precisa tratar assim, não como erro.
 */
export function progressAgainstTarget(
  consumed: Macros,
  target: Macros,
): Record<keyof Macros, MacroProgress> {
  const build = (done: number, goal: number): MacroProgress => {
    const percent = goal > 0 ? Math.round((done / goal) * 100) : 0;
    return {
      percent,
      barPercent: Math.min(100, Math.max(0, percent)),
      consumed: done,
      target: goal,
      remaining: Math.max(0, goal - done),
      over: done > goal,
    };
  };

  return {
    kcal: build(consumed.kcal, target.kcal),
    proteinG: build(consumed.proteinG, target.proteinG),
    carbG: build(consumed.carbG, target.carbG),
    fatG: build(consumed.fatG, target.fatG),
    fiberG: build(consumed.fiberG, target.fiberG),
  };
}
