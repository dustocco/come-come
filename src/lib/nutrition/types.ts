/**
 * Tipos do domínio nutricional.
 *
 * Identificador em inglês, texto que humano lê em pt-BR. A razão é que
 * `supabase gen types typescript` deriva os tipos dos nomes do banco, e schema
 * em português produz arquivo bilíngue em todo lugar.
 *
 * Unidades canônicas, sem exceção em nenhum lugar do app: peso em kg, altura em
 * cm, energia em kcal, macronutriente em g, micronutriente em mg.
 */

export type Sex = 'male' | 'female' | 'unspecified';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'intense'
  | 'very_intense';

export type Goal = 'lose' | 'maintain' | 'gain';

export type BmiCategory =
  | 'underweight'
  | 'normal'
  | 'overweight'
  | 'obese_1'
  | 'obese_2'
  | 'obese_3';

/** Entrada mínima para calcular a meta de uma pessoa. */
export interface PersonData {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  /** Sobrescreve o padrão de g de proteína por kg de peso. */
  proteinPerKg?: number;
}

/** Conjunto de macronutrientes. Serve como meta e como total consumido. */
export interface Macros {
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  fiberG: number;
}

/** Meta calculada, com o rastro de como cada número foi produzido. */
export interface CalculatedTarget extends Macros {
  formula: 'mifflin_st_jeor';
  bmrKcal: number;
  tdeeKcal: number;
  activityFactor: number;
  calorieDeltaKcal: number;
  proteinPerKg: number;
  basisWeightKg: number;
  basisHeightCm: number;
  basisAgeYears: number;
}

/** Fator de atividade aplicado sobre o BMR para chegar ao TDEE. */
export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  intense: 1.725,
  very_intense: 1.9,
};

/** Ajuste calórico sobre o TDEE, em kcal por dia. */
export const GOAL_CALORIE_DELTA: Record<Goal, number> = {
  lose: -500,
  maintain: 0,
  gain: 500,
};

export const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  sedentary: 'Sedentário, pouco ou nenhum exercício',
  light: 'Leve, exercício 1 a 3x por semana',
  moderate: 'Moderado, exercício 3 a 5x por semana',
  intense: 'Intenso, exercício 6 a 7x por semana',
  very_intense: 'Muito intenso, trabalho físico ou treino 2x ao dia',
};

export const GOAL_LABEL: Record<Goal, string> = {
  lose: 'Perder peso',
  maintain: 'Manter peso',
  gain: 'Ganhar peso',
};

export const BMI_LABEL: Record<BmiCategory, string> = {
  underweight: 'Abaixo do peso',
  normal: 'Peso normal',
  overweight: 'Sobrepeso',
  obese_1: 'Obesidade grau 1',
  obese_2: 'Obesidade grau 2',
  obese_3: 'Obesidade grau 3',
};

export const MACRO_LABEL: Record<keyof Macros, string> = {
  kcal: 'Calorias',
  proteinG: 'Proteína',
  carbG: 'Carboidrato',
  fatG: 'Gordura',
  fiberG: 'Fibra',
};

export const ZERO_MACROS: Macros = {
  kcal: 0,
  proteinG: 0,
  carbG: 0,
  fatG: 0,
  fiberG: 0,
};
