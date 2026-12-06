/** The goal and ceiling partition real posted income, in integer cents. */
export function calculateMonthlyPlan(savingsPercentage: number, income: number, spent: number) {
  const incomeCents = Math.max(0, Math.round((Number.isFinite(income) ? income : 0) * 100));
  const spentCents = Math.max(0, Math.round((Number.isFinite(spent) ? spent : 0) * 100));
  const percentage = Number.isFinite(savingsPercentage) ? Math.max(0, Math.min(100, savingsPercentage)) : 0;
  const savingsCents = Math.round(incomeCents * percentage / 100);
  const limitCents = incomeCents - savingsCents;
  return { plannedSavings: savingsCents / 100, spendingLimit: limitCents / 100, margin: (limitCents - spentCents) / 100 };
}
