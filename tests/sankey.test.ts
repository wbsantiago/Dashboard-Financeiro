import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Expense, Revenue } from '../src/types';
import { buildMonthlySankey, flowLimitStatus, layoutMonthlySankey, sankeyRibbon } from '../src/utils/sankey';

const month = '2026-10';
const revenue = (value: number, category = 'Salário', period = month): Revenue => ({ id: `${category}-${value}`, title: 'Entrada', value, category, month: period, date: `${period}-01`, createdAt: 1 });
const expense = (value: number, category = 'Moradia', period = month): Expense => ({ ...revenue(value, category, period), isInstallment: false });
const sum = (nodes: { cents: number }[]) => nodes.reduce((total, node) => total + node.cents, 0);

test('monthly flow conserves centavos and separates unused ceilings from actual money', () => {
  const model = buildMonthlySankey([revenue(1000), revenue(.1, 'Extra'), revenue(.2, 'Extra'), revenue(9999, 'Outro mês', '2026-11')], [expense(200), expense(.3, 'Mercado'), expense(100, 'Outro mês', '2026-11')], [{ category: 'Moradia', idealLimit: 300 }, { category: 'Sem gasto', idealLimit: 90000 }], month);
  assert.equal(model.incomeCents, 100030);
  assert.equal(model.spentCents, 20030);
  assert.equal(model.balanceCents, 80000);
  assert.equal(sum(model.sources), model.totalCents);
  assert.equal(sum(model.destinations), model.totalCents);
  assert.equal(model.sources.find(node => node.label === 'Extra')?.cents, 30);
  assert.deepEqual(model.unused, [{ category: 'Sem gasto', limitCents: 9000000 }]);
});

test('overspending adds an explicitly identified shortfall without inventing income or negative flows', () => {
  for (const income of [0, 80]) {
    const model = buildMonthlySankey([revenue(income)], [expense(100)], [], month);
    assert.equal(model.incomeCents, income * 100);
    assert.equal(model.balanceCents, (income - 100) * 100);
    assert.equal(model.sources.find(node => node.kind === 'shortfall')?.cents, (100 - income) * 100);
    assert.equal(sum(model.sources), sum(model.destinations));
    assert.equal(model.destinations.some(node => node.kind === 'investment'), false);
    assert.ok([...model.sources, ...model.destinations].every(node => node.cents > 0));
  }
});

test('empty, income-only, and exactly balanced months have no phantom flows', () => {
  assert.equal(buildMonthlySankey([], [], [], month).totalCents, 0);
  const onlyIncome = buildMonthlySankey([revenue(10)], [], [], month);
  assert.equal(onlyIncome.destinations.length, 1);
  assert.equal(onlyIncome.destinations[0].kind, 'investment');
  const balanced = buildMonthlySankey([revenue(10)], [expense(10)], [], month);
  assert.equal(balanced.balanceCents, 0);
  assert.equal(balanced.sources.length, 1);
  assert.equal(balanced.destinations.length, 1);
});

test('all positive remaining income is projected for saving/investing, without deducting the goal twice', () => {
  const model = buildMonthlySankey([revenue(5500, 'Salário'), revenue(900, 'VA')], [expense(4935.7)], [{ category: 'Moradia', idealLimit: 99999 }], month, 1280);
  const investment = model.destinations.find(node => node.kind === 'investment')!;
  assert.equal(investment.cents, 146430);
  assert.equal(investment.targetCents, 128000);
  assert.ok(Math.abs(investment.shareOfIncome! - 22.8796875) < 1e-8);
  assert.equal(sum(model.destinations), model.incomeCents);
  assert.equal(investment.label, 'Guardar e investir');
  assert.equal(sum(model.sources.filter(node => node.kind === 'income')), 640000);
});

test('a savings target does not invent income, hide a shortfall, or cap the investment projection', () => {
  const deficit = buildMonthlySankey([revenue(80)], [expense(100)], [], month, 1000);
  assert.equal(deficit.destinations.some(node => node.kind === 'investment'), false);
  assert.equal(deficit.sources.find(node => node.kind === 'shortfall')?.cents, 2000);
  const incomeOnly = buildMonthlySankey([revenue(100)], [], [], month, 1000);
  assert.equal(incomeOnly.destinations[0].cents, 10000);
  assert.equal(incomeOnly.destinations[0].targetCents, 100000);
  assert.equal(incomeOnly.destinations[0].shareOfIncome, 100);
  assert.equal(buildMonthlySankey([], [], [], month, 1000).destinations.length, 0);
});

test('custom and archived categories preserve historical spending and ceiling warnings', () => {
  const budgets = [{ category: 'Pet', idealLimit: 50, archived: true }, { category: 'Antiga', idealLimit: 80, archived: true }, { category: 'Sem teto', idealLimit: 0 }];
  const expenses = [expense(100, 'Pet'), expense(1, 'Sem teto'), expense(10, 'Nova')];
  const original = structuredClone({ budgets, expenses });
  const model = buildMonthlySankey([], expenses, budgets, month);
  const pet = model.destinations.find(node => node.label === 'Pet')!;
  assert.equal(pet.archived, true);
  assert.equal(flowLimitStatus(pet).severe, true);
  assert.equal(model.unused.some(node => node.category === 'Antiga'), false);
  assert.equal(flowLimitStatus(model.destinations.find(node => node.label === 'Sem teto')!).percentage, null);
  assert.equal(flowLimitStatus(model.destinations.find(node => node.label === 'Nova')!).exceeded, true);
  assert.deepEqual({ budgets, expenses }, original);
});

test('the spending branch alone funds categories, and income is split only once', () => {
  const model = buildMonthlySankey([revenue(6400)], [expense(1890, 'Moradia'), expense(3045.7, 'Outras')], [], month, 1280);
  assert.equal(sum(model.roots), 640000);
  assert.equal(sum(model.branches), 640000);
  assert.deepEqual(model.links.filter(link => link.source === 'income-total').map(link => [link.target, link.cents]), [['expenses', 493570], ['investment', 146430]]);
  assert.equal(sum(model.links.filter(link => link.source === 'expenses')), 493570);
  assert.ok(model.categories.every(node => model.links.find(link => link.target === node.id)?.source === 'expenses'));
  assert.ok(Math.abs(model.categories[0].shareOfExpenses! - 304570 / 493570 * 100) < 1e-8);
  assert.equal(model.roots[0].shareOfIncome, 100);
});

test('shortfalls enter the spending branch without becoming income or investments', () => {
  const model = buildMonthlySankey([revenue(80)], [expense(100)], [], month);
  assert.deepEqual(model.links.map(link => [link.source, link.target, link.cents]), [['income-total', 'expenses', 8000], ['shortfall', 'expenses', 2000], ['expenses', 'category:Moradia', 10000]]);
  assert.equal(model.branches[0].shareOfIncome, 125);
  const noIncome = buildMonthlySankey([], [expense(100)], [], month);
  assert.equal(noIncome.branches[0].shareOfIncome, undefined);
  assert.equal(noIncome.roots.some(node => node.kind === 'income'), false);
});

test('responsive layouts conserve widths at every stage and keep readable category rows', () => {
  const model = buildMonthlySankey([revenue(100000)], Array.from({ length: 25 }, (_, index) => expense(index === 0 ? 90000 : .01, `Categoria ${index}`)), [], month);
  for (const width of [260, 360, 700, 900, 1800]) {
    const layout = layoutMonthlySankey(model, width);
    assert.ok(layout.categoryX + layout.barWidth + 12 < width);
    layout.categories.forEach((node, index) => {
      assert.ok(node.rowHeight >= (layout.compact ? 60 : 44));
      assert.ok(node.y >= node.rowY);
      assert.ok(node.y + node.height <= layout.height);
      assert.ok(node.labelX + node.labelWidth <= width);
      if (index) assert.ok(node.rowY > layout.categories[index - 1].rowY + layout.categories[index - 1].rowHeight);
    });
    layout.links.forEach(link => { assert.ok(link.toX > link.fromX); assert.ok(link.thickness > 0); assert.doesNotMatch(sankeyRibbon(link.fromX, link.fromY, link.toX, link.toY, link.thickness), /NaN|Infinity/); });
    for (const node of layout.nodes) {
      const outgoing = layout.links.filter(link => link.source === node.id);
      const incoming = layout.links.filter(link => link.target === node.id);
      if (outgoing.length) assert.ok(Math.abs(outgoing.reduce((total, link) => total + link.thickness, 0) - node.height) < 1e-8);
      if (incoming.length) assert.ok(Math.abs(incoming.reduce((total, link) => total + link.thickness, 0) - node.height) < 1e-8);
    }
  }
});
