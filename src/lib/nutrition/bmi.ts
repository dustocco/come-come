/**
 * IMC e classificação.
 *
 * O banco também calcula IMC, como coluna gerada em `body_measurements`, porque
 * é aritmética pura e nunca pode divergir do peso e da altura da própria linha.
 * Estas funções existem para a prévia na interface, antes de gravar, e são a
 * mesma conta.
 */

import { type BmiCategory } from './types';

/** Índice de Massa Corporal, com uma casa decimal. */
export function calculateBmi(weightKg: number, heightCm: number): number {
  if (heightCm <= 0) {
    throw new Error('Altura precisa ser maior que zero para calcular o IMC.');
  }
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

/** Faixa de IMC segundo a classificação da OMS para adultos. */
export function classifyBmi(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  if (bmi < 35) return 'obese_1';
  if (bmi < 40) return 'obese_2';
  return 'obese_3';
}

/** Peso, em kg, que resulta em um IMC alvo para uma dada altura. */
export function weightForBmi(targetBmi: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return Math.round(targetBmi * heightM * heightM * 10) / 10;
}

/** Idade em anos completos, para alimentar o BMR. */
export function ageInYears(birthDate: Date, today = new Date()): number {
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}
