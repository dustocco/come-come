/**
 * BMR, TDEE e distribuição de macronutrientes.
 *
 * Funções puras, sem I/O e sem acesso a banco. Ficam aqui e não em plpgsql
 * porque dependem de escolhas do usuário (fórmula, fator de atividade,
 * superávit, g de proteína por kg) e mudam de opinião com o tempo. O banco só
 * recebe o que precisa ser verdade independentemente do app: RLS, constraint e
 * coluna gerada de aritmética pura.
 */

import {
  ACTIVITY_FACTOR,
  GOAL_CALORIE_DELTA,
  type ActivityLevel,
  type CalculatedTarget,
  type PersonData,
  type Sex,
} from './types';

/** Diferença de peso, em kg, que dispara a proposta de recalcular a meta. */
export const WEIGHT_DELTA_FOR_RECALC = 5;

/** Proteína alvo padrão, em gramas por kg de peso atual, para ganho de massa. */
export const DEFAULT_PROTEIN_PER_KG: Record<PersonData['goal'], number> = {
  gain: 2.0,
  maintain: 1.6,
  lose: 2.2,
};

/** Fatia das calorias diárias que vem de gordura. */
const FAT_SHARE_OF_KCAL = 0.25;

/**
 * Fibra: 14 g por 1000 kcal é a referência do IOM. O teto de 35 g existe porque
 * é o topo da faixa de referência para adultos, e sem ele uma dieta hipercalórica
 * pediria mais de 40 g. Diferença pequena, e o campo é editável.
 */
const FIBER_G_PER_1000_KCAL = 14;
const FIBER_G_CAP = 35;

const KCAL_PER_G_PROTEIN = 4;
const KCAL_PER_G_CARB = 4;
const KCAL_PER_G_FAT = 9;

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/**
 * Taxa metabólica basal pela equação de Mifflin-St Jeor, em kcal por dia.
 *
 * Escolhida em vez de Harris-Benedict (mais antiga e menos precisa) e de
 * Katch-McArdle (exige percentual de gordura corporal medido, que ninguém tem).
 * Mifflin é a padrão clínica desde os anos 90.
 *
 * A fórmula só tem coeficiente para dois sexos. Com `unspecified` não há
 * chute possível, então lança: a interface pede a meta digitada à mão.
 */
export function calculateBmr(params: {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
}): number {
  const { sex, ageYears, heightCm, weightKg } = params;

  if (sex === 'unspecified') {
    throw new Error(
      'Mifflin-St Jeor precisa de sexo biológico. Sem ele, informe a meta manualmente.',
    );
  }

  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

/** Gasto energético total diário: BMR multiplicado pelo fator de atividade. */
export function calculateTdee(bmrKcal: number, activityLevel: ActivityLevel): number {
  return roundTo(bmrKcal * ACTIVITY_FACTOR[activityLevel], 5);
}

/**
 * Meta diária completa a partir dos dados da pessoa.
 *
 * A ordem importa e não pode ser trocada: a proteína sai do peso corporal, a
 * gordura sai de uma fatia das calorias, e o carboidrato fica com o que sobra.
 * Fazer diferente estoura ou sobra caloria no fechamento.
 */
export function calculateTarget(person: PersonData): CalculatedTarget {
  const bmrKcal = calculateBmr(person);
  const activityFactor = ACTIVITY_FACTOR[person.activityLevel];
  const tdeeKcal = calculateTdee(bmrKcal, person.activityLevel);
  const calorieDeltaKcal = GOAL_CALORIE_DELTA[person.goal];
  const kcal = roundTo(tdeeKcal + calorieDeltaKcal, 50);

  const proteinPerKg = person.proteinPerKg ?? DEFAULT_PROTEIN_PER_KG[person.goal];
  const proteinG = roundTo(person.weightKg * proteinPerKg, 5);
  const fatG = roundTo((kcal * FAT_SHARE_OF_KCAL) / KCAL_PER_G_FAT, 5);
  const remainingKcal =
    kcal - proteinG * KCAL_PER_G_PROTEIN - fatG * KCAL_PER_G_FAT;
  const carbG = roundTo(remainingKcal / KCAL_PER_G_CARB, 5);
  const fiberG = Math.min(
    FIBER_G_CAP,
    roundTo((kcal / 1000) * FIBER_G_PER_1000_KCAL, 5),
  );

  return {
    formula: 'mifflin_st_jeor',
    bmrKcal,
    tdeeKcal,
    activityFactor,
    calorieDeltaKcal,
    proteinPerKg,
    basisWeightKg: person.weightKg,
    basisHeightCm: person.heightCm,
    basisAgeYears: person.ageYears,
    kcal,
    proteinG,
    carbG,
    fatG,
    fiberG,
  };
}

/**
 * Verdadeiro quando o peso atual se afastou o bastante do peso que originou a
 * meta vigente.
 *
 * Devolve só o sinal. Quem decide recalcular é a pessoa: meta é registro
 * histórico e não se reescreve sozinha, senão o gráfico de cumprimento muda de
 * régua no meio sem ninguém saber, e uma medição digitada errada (72 em vez de
 * 52) reescreve a nutrição do usuário em silêncio.
 */
export function needsTargetRecalc(
  currentWeightKg: number,
  targetBasisWeightKg: number,
): boolean {
  return Math.abs(currentWeightKg - targetBasisWeightKg) >= WEIGHT_DELTA_FOR_RECALC;
}
