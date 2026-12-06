/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RecurrenceFields {
  recurrenceId?: string;
  recurrenceIndex?: number;
  recurrenceMonths?: number;
}

export type RecurrenceScope = 'single' | 'future';
export type ExpenseEditScope = RecurrenceScope | 'all' | 'rebuild';

export interface Expense extends RecurrenceFields {
  id: string;
  title: string;
  value: number;
  category: string;
  month: string; // "YYYY-MM"
  isInstallment: boolean;
  totalInstallments?: number;
  currentInstallment?: number;
  firstInstallmentInNextMonth?: boolean;
  date: string; // "YYYY-MM-DD"
  createdAt: number;
  paid?: boolean;
  dueDate?: string | null; // Vencimento de boleto/Pix; independente da data do lançamento.
  paymentMethod?: 'pix' | 'boleto' | 'card';
  cardLastDigits?: string;
  cardId?: string;
  cardNickname?: string;
}

export interface Revenue extends RecurrenceFields {
  id: string;
  title: string;
  value: number;
  category: string; // ex: "CLT", "Freelance", "Dívida", "Investimento", "Outros"
  month: string; // "YYYY-MM"
  date: string; // "YYYY-MM-DD"
  createdAt: number;
}

export interface CategoryBudget {
  category: string;
  idealLimit: number; // Teto de gastos ideal para esta categoria
  archived?: boolean; // Custom category retained for historical entries, unavailable for new ones.
}

export interface MonthlyBudget {
  month: string; // "YYYY-MM"
  salary: number; // Legacy compatibility only; ignored by planning calculations.
  targetSavingsPercentage: number; // Porcentagem que gostaria de poupar (ex: 20%)
  cardClosingDay?: number; // Dia de fechamento/virada do cartão (ex: 5, use 0 para não aplicar)
}

export interface CreditCard {
  id: string;
  name: string;
  lastDigits: string;
  closingDay?: number;
  dueDay?: number;
}

export interface AppData {
  expenses: Expense[];
  revenues?: Revenue[];
  categoryBudgets: CategoryBudget[];
  monthlyBudgets: MonthlyBudget[];
  creditCards?: CreditCard[];
  primaryCardId?: string | null; // Somente este cartão orienta a virada do painel.
  defaultMonthlySalary: number; // Legacy compatibility only; ignored by planning.
  defaultTargetSavingsPercentage: number;
  defaultCardClosingDay?: number; // Dia de fechamento padrão do cartão (ex: 5)
}
