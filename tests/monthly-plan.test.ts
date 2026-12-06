import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateMonthlyPlan } from '../src/utils/monthlyPlan';

test('goal and ceiling use actual income, including the user example', () => {
  assert.deepEqual(calculateMonthlyPlan(50, 8564.24, 1889.81), { plannedSavings: 4282.12, spendingLimit: 4282.12, margin: 2392.31 });
  assert.deepEqual(calculateMonthlyPlan(20, 9000, 4000), { plannedSavings: 1800, spendingLimit: 7200, margin: 3200 });
});

test('zero income cannot create a savings goal or monthly spending capacity', () => {
  assert.deepEqual(calculateMonthlyPlan(50, 0, 0), { plannedSavings: 0, spendingLimit: 0, margin: 0 });
  assert.deepEqual(calculateMonthlyPlan(50, 0, 100), { plannedSavings: 0, spendingLimit: 0, margin: -100 });
});

test('cent rounding partitions the full income, and no future installment is deducted twice', () => {
  assert.deepEqual(calculateMonthlyPlan(50, .03, .01), { plannedSavings: .02, spendingLimit: .01, margin: 0 });
  assert.deepEqual(calculateMonthlyPlan(0, 100, 60), { plannedSavings: 0, spendingLimit: 100, margin: 40 });
  assert.deepEqual(calculateMonthlyPlan(100, 100, 60), { plannedSavings: 100, spendingLimit: 0, margin: -60 });
  const plan = calculateMonthlyPlan(35, 1234.57, 1200);
  assert.equal(Math.round((plan.plannedSavings + plan.spendingLimit) * 100), 123457);
  assert.ok(plan.margin < 0);
});
