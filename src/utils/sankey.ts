import type { CategoryBudget, Expense, Revenue } from '../types';
import { categoryBudgetUsage, getCategoryColor, isArchivedExpenseCategory } from './categories';

export interface MoneyFlowNode {
  id: string;
  label: string;
  kind: 'income' | 'expenses' | 'category' | 'investment' | 'shortfall';
  cents: number;
  color: string;
  limitCents?: number;
  archived?: boolean;
  targetCents?: number;
  shareOfIncome?: number;
  shareOfExpenses?: number;
  breakdown?: { label: string; cents: number }[];
}

export interface MoneyFlowLink { source: string; target: string; cents: number }

const cents = (value: number) => Number.isFinite(value) && value > 0 ? Math.round(value * 100) : 0;

/** Posted income funds expenses and the projected amount for saving/investing.
 * Ceilings and the savings target annotate the flow; neither creates cash or deducts it twice. */
export function buildMonthlySankey(revenues: Revenue[], expenses: Expense[], budgets: CategoryBudget[], month: string, plannedSavings = 0) {
  const income = new Map<string, number>(), spent = new Map<string, number>();
  revenues.filter(row => row.month === month).forEach(row => income.set(row.category || 'Outras entradas', (income.get(row.category || 'Outras entradas') || 0) + cents(row.value)));
  expenses.filter(row => row.month === month).forEach(row => spent.set(row.category, (spent.get(row.category) || 0) + cents(row.value)));
  const limits = new Map(budgets.map(row => [row.category, cents(row.idealLimit)]));
  const incomeCents = [...income.values()].reduce((a, b) => a + b, 0);
  const spentCents = [...spent.values()].reduce((a, b) => a + b, 0);
  const balanceCents = incomeCents - spentCents;
  const sources: MoneyFlowNode[] = [...income].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR')).map(([label, value]) => ({ id: `income:${label}`, label, kind: 'income', cents: value, color: 'var(--sereno-good)' }));
  if (balanceCents < 0) sources.push({ id: 'shortfall', label: 'Falta cobrir', kind: 'shortfall', cents: -balanceCents, color: 'var(--sereno-danger)' });
  const categories: MoneyFlowNode[] = [...spent].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR')).map(([label, value]) => ({ id: `category:${label}`, label, kind: 'category', cents: value, color: getCategoryColor(label), limitCents: limits.get(label) || 0, archived: isArchivedExpenseCategory(budgets, label), shareOfExpenses: value / spentCents * 100 }));
  const destinations: MoneyFlowNode[] = [...categories];
  if (balanceCents > 0) destinations.push({ id: 'investment', label: 'Guardar e investir', kind: 'investment', cents: balanceCents, color: 'var(--sereno-balance)', targetCents: cents(plannedSavings), shareOfIncome: balanceCents / incomeCents * 100 });
  const unused = budgets.filter(row => !isArchivedExpenseCategory(budgets, row.category) && !(spent.get(row.category) || 0)).map(row => ({ category: row.category, limitCents: cents(row.idealLimit) }));
  const roots: MoneyFlowNode[] = [];
  if (incomeCents > 0) roots.push({ id: 'income-total', label: 'Entradas do mês', kind: 'income', cents: incomeCents, color: 'var(--sereno-muted)', shareOfIncome: 100, breakdown: sources.filter(node => node.kind === 'income').map(node => ({ label: node.label, cents: node.cents })) });
  const shortfall = sources.find(node => node.kind === 'shortfall');
  if (shortfall) roots.push(shortfall);
  const branches: MoneyFlowNode[] = [];
  if (spentCents > 0) branches.push({ id: 'expenses', label: 'Despesas', kind: 'expenses', cents: spentCents, color: 'var(--sereno-expense)', shareOfIncome: incomeCents > 0 ? spentCents / incomeCents * 100 : undefined });
  const investment = destinations.find(node => node.kind === 'investment');
  if (investment) branches.push(investment);
  const links: MoneyFlowLink[] = [];
  if (incomeCents > 0 && spentCents > 0) links.push({ source: 'income-total', target: 'expenses', cents: Math.min(incomeCents, spentCents) });
  if (investment) links.push({ source: 'income-total', target: investment.id, cents: investment.cents });
  if (shortfall) links.push({ source: shortfall.id, target: 'expenses', cents: shortfall.cents });
  categories.forEach(node => links.push({ source: 'expenses', target: node.id, cents: node.cents }));
  return { sources, destinations, roots, branches, categories, links, unused, incomeCents, spentCents, balanceCents, totalCents: Math.max(incomeCents, spentCents) };
}

export function flowLimitStatus(node: MoneyFlowNode) {
  return categoryBudgetUsage(node.cents, node.limitCents || 0);
}

export interface PositionedFlowNode extends MoneyFlowNode { x: number; y: number; height: number; rowY: number; rowHeight: number; labelX: number; labelWidth: number }
export interface PositionedFlowLink extends MoneyFlowLink { fromX: number; fromY: number; toX: number; toY: number; thickness: number; color: string }

export function layoutMonthlySankey(model: ReturnType<typeof buildMonthlySankey>, width: number) {
  const compact = width < 720, barWidth = 9, top = 60, flowHeight = compact ? 230 : 350;
  const scale = compact ? (model.spentCents > 0 ? flowHeight / model.spentCents : 0) : model.totalCents > 0 ? flowHeight / model.totalCents : 0;
  const categoryMin = compact ? 60 : 44, categoryGap = compact ? 8 : 6;
  const bandHeight = (nodes: MoneyFlowNode[], rowMin: number, gap: number) => nodes.reduce((height, node) => height + Math.max(rowMin, node.cents * scale), 0) + Math.max(0, nodes.length - 1) * gap;
  const categoryBand = bandHeight(model.categories, categoryMin, categoryGap);
  const contentHeight = Math.max(flowHeight, categoryBand, compact ? 0 : Math.max(bandHeight(model.roots, 76, 22), bandHeight(model.branches, 88, 28)));
  const height = top + contentHeight + 24;
  const categoryWidth = compact ? Math.min(210, width * .66) : Math.min(238, width * .27);
  const categoryX = width - categoryWidth - barWidth - 14;
  const branchX = width * .46;
  const place = (nodes: MoneyFlowNode[], x: number, labelX: number, labelWidth: number, rowMin: number, gap: number, center = top + contentHeight / 2): PositionedFlowNode[] => {
    let offset = Math.max(top, Math.min(top + contentHeight - bandHeight(nodes, rowMin, gap), center - bandHeight(nodes, rowMin, gap) / 2));
    return nodes.map(node => {
      const height = node.cents * scale, rowHeight = Math.max(rowMin, height), result = { ...node, x, labelX, labelWidth, height, rowHeight, rowY: offset, y: offset + (rowHeight - height) / 2 };
      offset += rowHeight + gap;
      return result;
    });
  };
  const roots = compact ? [] : place(model.roots, 8, 30, Math.min(145, width * .17), 76, 22);
  const branchLabelWidth = Math.min(178, width * .23);
  const branches = compact ? [] : place(model.branches, branchX, branchX - branchLabelWidth - 14, branchLabelWidth, 88, 28);
  const expenseBranch = branches.find(node => node.id === 'expenses');
  const expensePort = compact && model.spentCents > 0 ? { x: 8, y: top + (contentHeight - flowHeight) / 2, height: flowHeight } : null;
  const categories = place(model.categories, categoryX, categoryX + barWidth + 12, categoryWidth, categoryMin, categoryGap, expenseBranch ? expenseBranch.y + expenseBranch.height / 2 : undefined);
  const nodes = [...roots, ...branches, ...categories];
  const nodeById = new Map(nodes.map(node => [node.id, node]));
  const outgoing = new Map<string, number>(), incoming = new Map<string, number>();
  const links: PositionedFlowLink[] = model.links.filter(link => !compact || link.source === 'expenses').map(link => {
    const from = compact ? expensePort! : nodeById.get(link.source)!;
    const to = nodeById.get(link.target)!;
    const fromOffset = outgoing.get(link.source) || 0, toOffset = incoming.get(link.target) || 0;
    const thickness = link.cents * scale;
    outgoing.set(link.source, fromOffset + thickness); incoming.set(link.target, toOffset + thickness);
    return { ...link, fromX: from.x + barWidth, fromY: from.y + fromOffset, toX: to.x, toY: to.y + toOffset, thickness, color: link.source === 'shortfall' ? 'var(--sereno-danger)' : to.color };
  });
  return { compact, width, height, barWidth, flowHeight, roots, branches, categories, nodes, links, expensePort, categoryX };
}

export function sankeyRibbon(fromX: number, fromY: number, toX: number, toY: number, thickness: number, endThickness = thickness) {
  const bend = (toX - fromX) * .5;
  return `M${fromX},${fromY}C${fromX + bend},${fromY} ${toX - bend},${toY} ${toX},${toY}L${toX},${toY + endThickness}C${toX - bend},${toY + endThickness} ${fromX + bend},${fromY + thickness} ${fromX},${fromY + thickness}Z`;
}
