/**
 * Fixture: uma pessoa fictícia, para o repositório não carregar composição
 * corporal de ninguém.
 *
 *   Homem, 30 anos, 1,75 m, 70 kg, atividade moderada 3 a 5x por semana,
 *   superávit de 500 kcal para ganho de massa.
 *
 * Os valores esperados abaixo foram derivados à mão a partir das fórmulas
 * documentadas em `targets.ts`, e cada teste carrega a conta no comentário. Não
 * são saída do próprio código transcrita de volta: se alguém trocar uma fórmula,
 * a conta no comentário é a evidência de qual lado está errado.
 */

import { describe, expect, it } from 'vitest';

import { ageInYears, calculateBmi, classifyBmi, weightForBmi } from './bmi';
import {
  calculateBmr,
  calculateTarget,
  calculateTdee,
  needsTargetRecalc,
} from './targets';
import { type PersonData } from './types';

const PESSOA: PersonData = {
  sex: 'male',
  ageYears: 30,
  heightCm: 175,
  weightKg: 70,
  activityLevel: 'moderate',
  goal: 'gain',
};

describe('IMC', () => {
  it('calcula o IMC com uma casa decimal', () => {
    // 70 / 1.75^2 = 70 / 3.0625 = 22.857
    expect(calculateBmi(70, 175)).toBe(22.9);
  });

  it('classifica as faixas da OMS', () => {
    expect(classifyBmi(18.4)).toBe('underweight');
    expect(classifyBmi(22.9)).toBe('normal');
    expect(classifyBmi(27)).toBe('overweight');
    expect(classifyBmi(32)).toBe('obese_1');
    expect(classifyBmi(37)).toBe('obese_2');
    expect(classifyBmi(41)).toBe('obese_3');
  });

  it('trata as fronteiras exatas da classificação', () => {
    expect(classifyBmi(18.5)).toBe('normal');
    expect(classifyBmi(25)).toBe('overweight');
    expect(classifyBmi(30)).toBe('obese_1');
  });

  it('inverte para achar o peso de um IMC alvo', () => {
    expect(weightForBmi(22.9, 175)).toBeCloseTo(70, 0);
  });

  it('recusa altura zero em vez de devolver Infinity', () => {
    expect(() => calculateBmi(70, 0)).toThrow(/Altura/);
  });
});

describe('BMR, Mifflin-St Jeor', () => {
  it('aplica o coeficiente masculino', () => {
    // 10*70 + 6.25*175 - 5*30 + 5 = 700 + 1093.75 - 150 + 5 = 1648.75
    expect(calculateBmr(PESSOA)).toBe(1649);
  });

  it('aplica o coeficiente feminino, 166 kcal abaixo do masculino', () => {
    expect(calculateBmr({ ...PESSOA, sex: 'female' })).toBe(1649 - 5 - 161);
  });

  it('recusa sexo não informado em vez de chutar um coeficiente', () => {
    expect(() => calculateBmr({ ...PESSOA, sex: 'unspecified' })).toThrow(
      /Mifflin-St Jeor/,
    );
  });
});

describe('TDEE', () => {
  it('multiplica o BMR pelo fator moderado', () => {
    // 1649 * 1.55 = 2555.95, arredondado para o múltiplo de 5 mais próximo
    expect(calculateTdee(1649, 'moderate')).toBe(2555);
  });

  it('cresce monotonicamente com o nível de atividade', () => {
    const niveis = ['sedentary', 'light', 'moderate', 'intense', 'very_intense'] as const;
    const valores = niveis.map((n) => calculateTdee(1649, n));
    expect(valores).toEqual([...valores].sort((a, b) => a - b));
  });
});

describe('Meta diária completa', () => {
  const meta = calculateTarget(PESSOA);

  it('soma o superávit ao TDEE e arredonda para múltiplo de 50', () => {
    // 2555 + 500 = 3055
    expect(meta.kcal).toBe(3050);
  });

  it('tira a proteína do peso corporal, pela regra de 2 g por kg', () => {
    // 70 * 2.0 = 140
    expect(meta.proteinG).toBe(140);
    expect(meta.proteinPerKg).toBe(2.0);
  });

  it('tira a gordura de 25% das calorias', () => {
    // 3050 * 0.25 / 9 = 84.7
    expect(meta.fatG).toBe(85);
  });

  it('deixa o carboidrato com o que sobra', () => {
    // (3050 - 140*4 - 85*9) / 4 = (3050 - 560 - 765) / 4 = 431.25
    expect(meta.carbG).toBe(430);
  });

  it('limita a fibra no teto de 35 g', () => {
    // 3050/1000 * 14 = 42.7, cortado no teto de referência para adultos
    expect(meta.fiberG).toBe(35);
  });

  it('fecha a conta de calorias dentro da tolerância do arredondamento', () => {
    const somaDosMacros = meta.proteinG * 4 + meta.carbG * 4 + meta.fatG * 9;
    expect(Math.abs(somaDosMacros - meta.kcal)).toBeLessThanOrEqual(30);
  });

  it('guarda o rastro de como o número foi produzido', () => {
    expect(meta.formula).toBe('mifflin_st_jeor');
    expect(meta.bmrKcal).toBe(1649);
    expect(meta.tdeeKcal).toBe(2555);
    expect(meta.activityFactor).toBe(1.55);
    expect(meta.calorieDeltaKcal).toBe(500);
    expect(meta.basisWeightKg).toBe(70);
    expect(meta.basisHeightCm).toBe(175);
    expect(meta.basisAgeYears).toBe(30);
  });

  it('cutting corta 500 kcal do TDEE', () => {
    // 2555 - 500 = 2055
    expect(calculateTarget({ ...PESSOA, goal: 'lose' }).kcal).toBe(2050);
  });

  it('manutenção fica no TDEE', () => {
    // 2555 arredondado para múltiplo de 50
    expect(calculateTarget({ ...PESSOA, goal: 'maintain' }).kcal).toBe(2550);
  });

  it('aceita proteína por kg customizada', () => {
    // 70 * 1.6 = 112
    expect(calculateTarget({ ...PESSOA, proteinPerKg: 1.6 }).proteinG).toBe(110);
  });
});

describe('Regra dos +5 kg', () => {
  it('não sugere recálculo antes de 5 kg', () => {
    expect(needsTargetRecalc(74.9, 70)).toBe(false);
  });

  it('sugere recálculo exatamente em 5 kg', () => {
    expect(needsTargetRecalc(75, 70)).toBe(true);
  });

  it('sugere recálculo também na perda de peso', () => {
    expect(needsTargetRecalc(65, 70)).toBe(true);
  });

  it('a meta recalculada mais pesada sobe proteína e calorias', () => {
    const antes = calculateTarget(PESSOA);
    const depois = calculateTarget({ ...PESSOA, weightKg: 75 });
    expect(depois.kcal).toBeGreaterThan(antes.kcal);
    expect(depois.proteinG).toBeGreaterThan(antes.proteinG);
  });
});

describe('Idade em anos completos', () => {
  it('não conta o aniversário que ainda não chegou', () => {
    expect(ageInYears(new Date('2000-12-31'), new Date('2026-08-26'))).toBe(25);
  });

  it('conta o aniversário do próprio dia', () => {
    expect(ageInYears(new Date('2000-08-26'), new Date('2026-08-26'))).toBe(26);
  });
});
