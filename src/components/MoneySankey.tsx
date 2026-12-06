import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from 'react';
import type { CategoryBudget, Expense, Revenue } from '../types';
import { PrivateValue } from './PrivateValue';
import { formatCurrency } from '../utils/format';
import { buildMonthlySankey, flowLimitStatus, layoutMonthlySankey, sankeyRibbon, type MoneyFlowNode, type PositionedFlowLink } from '../utils/sankey';
import { useChartEntrance } from '../hooks/useChartEntrance';
import { useBackHandler } from '../hooks/useBackHandler';
import { SankeyDetail } from './SankeyDetail';
import './MoneySankey.css';

interface Props { revenues: Revenue[]; expenses: Expense[]; categoryBudgets: CategoryBudget[]; selectedMonth: string; plannedSavings: number; onEditLimits: () => void }
const amount = (value: number) => formatCurrency(value / 100);
const percent = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

export function MoneySankey({ revenues, expenses, categoryBudgets, selectedMonth, plannedSavings, onEditLimits }: Props) {
  const model = useMemo(() => buildMonthlySankey(revenues, expenses, categoryBudgets, selectedMonth, plannedSavings), [revenues, expenses, categoryBudgets, selectedMonth, plannedSavings]);
  const visual = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [width, setWidth] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const closeTimer = useRef<number | null>(null);
  const [tooltipStyle, setTooltipStyle] = useState<CSSProperties>({ display: 'none' });
  const nodes = [...model.roots, ...model.branches, ...model.categories];
  const active = nodes.find(node => node.id === activeId);
  const layout = layoutMonthlySankey(model, width);
  const entrance = useChartEntrance(model.totalCents > 0);
  const clipId = useId(), tooltipId = useId();
  const warnings = model.categories.filter(node => flowLimitStatus(node).exceeded).length;
  const cancelClose = () => { if (closeTimer.current !== null) window.clearTimeout(closeTimer.current); closeTimer.current = null; };
  const closeDetails = () => { cancelClose(); setActiveId(null); setPinnedId(null); setHoverPoint(null); };
  const selectNode = (id: string) => { cancelClose(); entrance.finish(); setHoverPoint(null); setActiveId(id); setPinnedId(id); };
  const hoverNode = (id: string, point?: { x: number; y: number }) => { cancelClose(); if (!pinnedId) { entrance.finish(); setHoverPoint(point || null); setActiveId(id); } };
  const leaveNode = () => {
    cancelClose();
    if (!pinnedId) closeTimer.current = window.setTimeout(() => { closeTimer.current = null; setActiveId(null); setHoverPoint(null); }, 180);
  };
  useBackHandler(!!active, closeDetails, 40);
  useEffect(closeDetails, [selectedMonth]);
  useEffect(() => cancelClose, []);
  useEffect(() => {
    if (!activeId) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !(event.target instanceof Element && event.target.closest('dialog, [role="dialog"]'))) closeDetails();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [activeId]);
  useLayoutEffect(() => {
    const element = visual.current;
    if (!element) return;
    const measure = () => { if (element.clientWidth > 0) setWidth(element.clientWidth); };
    measure();
    const observer = new ResizeObserver(measure); observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const anchor = activeId ? buttons.current.get(activeId) : undefined;
    if (!anchor || !visual.current) return;
    const rect = visual.current.getBoundingClientRect(), button = anchor.getBoundingClientRect();
    const popupWidth = Math.min(276, rect.width - 16), popupHeight = Math.min(300, rect.height - 16);
    let left = layout.compact ? 8 : Math.max(8, Math.min(rect.width - popupWidth - 8, active?.kind === 'category' ? button.left - rect.left - popupWidth - 16 : button.right - rect.left + 14));
    let top = Math.max(8, Math.min(rect.height - popupHeight - 8, button.top - rect.top + (layout.compact ? button.height + 8 : Math.max(0, button.height / 2 - 80))));
    if (hoverPoint && !layout.compact && !pinnedId) {
      const x = hoverPoint.x - rect.left, y = hoverPoint.y - rect.top;
      // Keep a newly opened hover panel away from the pointer's hit area.
      left = Math.max(8, Math.min(rect.width - popupWidth - 8, x + popupWidth + 26 <= rect.width ? x + 18 : x - popupWidth - 18));
      top = Math.max(8, Math.min(rect.height - popupHeight - 8, y + popupHeight + 26 <= rect.height ? y + 18 : y - popupHeight - 18));
    }
    setTooltipStyle({ width: popupWidth, maxHeight: popupHeight, left, top });
  }, [activeId, width, model, layout.compact, hoverPoint, pinnedId]);

  function nodeEvents(node: MoneyFlowNode) {
    return {
      onPointerEnter: (event: PointerEvent) => { if (event.pointerType === 'mouse') hoverNode(node.id); },
      onPointerLeave: (event: PointerEvent) => { if (event.pointerType === 'mouse') leaveNode(); },
      onFocus: () => selectNode(node.id),
      onBlur: (event: FocusEvent) => { if (!(event.relatedTarget instanceof Element && event.relatedTarget.closest('.money-sankey-tooltip'))) closeDetails(); },
      onClick: () => selectNode(node.id),
      'aria-describedby': activeId === node.id ? tooltipId : undefined,
    };
  }
  function nodeLabel(node: MoneyFlowNode) {
    const usage = node.kind === 'category' ? flowLimitStatus(node) : null;
    const share = node.kind === 'category' ? node.shareOfExpenses : node.shareOfIncome;
    return <>
      <span className="money-sankey-node-title"><span>{node.label}</span>{usage?.exceeded && <i className="money-sankey-limit-warning" data-severe={usage.severe || undefined} aria-hidden="true" />}</span>
      <span className="money-sankey-node-values"><PrivateValue>{amount(node.cents)}</PrivateValue>{share !== undefined && <span className="money-sankey-node-share">{percent(share)}{node.kind === 'category' ? '' : ' das entradas'}</span>}</span>
      {node.kind === 'investment' && <small className="money-sankey-investment-caption">Destinação prevista</small>}
      {node.kind === 'shortfall' && <small className="money-sankey-investment-caption">Diferença, não renda</small>}
    </>;
  }
  function nodeButton(node: MoneyFlowNode, className: string, style?: CSSProperties) {
    return <button type="button" key={node.id} ref={element => { if (element) buttons.current.set(node.id, element); else buttons.current.delete(node.id); }} className={className} style={style}
      data-node={node.id} data-kind={node.kind} data-category={node.kind === 'category' ? node.label : undefined} data-shortfall={node.kind === 'shortfall' || undefined}
      aria-label={`Detalhes: ${node.label}${node.kind === 'category' && flowLimitStatus(node).exceeded ? ', teto excedido' : ''}`} {...nodeEvents(node)}>{nodeLabel(node)}</button>;
  }
  function related(link: PositionedFlowLink) {
    if (!active) return true;
    if (active.kind === 'category') return link.target === active.id || link.target === 'expenses';
    if (active.kind === 'income' || active.kind === 'shortfall') return link.source === active.id || link.source === 'expenses';
    return link.source === active.id || link.target === active.id;
  }
  function ribbon(link: PositionedFlowLink) {
    const focusId = link.source === 'shortfall' ? 'shortfall' : link.target;
    return <path key={`${link.source}:${link.target}`} className="money-sankey-ribbon" data-source={link.source} data-target={link.target}
      d={sankeyRibbon(link.fromX, link.fromY, link.toX, link.toY, link.thickness)} fill={link.color} style={{ opacity: active ? related(link) ? 'var(--sankey-flow-active)' : 'var(--sankey-flow-muted)' : 'var(--sankey-flow-rest)' }}
      onPointerEnter={event => { if (event.pointerType === 'mouse') hoverNode(focusId, { x: event.clientX, y: event.clientY }); }} onPointerLeave={event => { if (event.pointerType === 'mouse') leaveNode(); }} onClick={() => selectNode(focusId)} />;
  }

  function categoryLane(link: PositionedFlowLink) {
    if (link.source !== 'expenses') return null;
    const index = layout.categories.findIndex(node => node.id === link.target);
    const node = layout.categories[index];
    if (!node) return null;
    const previous = layout.categories[index - 1], next = layout.categories[index + 1];
    // Shared boundaries tile the fan without gaps, while the foreground keeps the monetary widths.
    const top = previous ? (previous.rowY + previous.rowHeight + node.rowY) / 2 : node.rowY;
    const bottom = next ? (node.rowY + node.rowHeight + next.rowY) / 2 : node.rowY + node.rowHeight;
    return <path key={`lane:${link.target}`} className="money-sankey-lane" data-lane-target={link.target}
      data-highlight={active ? related(link) ? 'active' : 'muted' : undefined}
      d={sankeyRibbon(link.fromX, link.fromY, link.toX + layout.barWidth, top, link.thickness, bottom - top)}
      style={{ '--sankey-lane-color': link.color } as CSSProperties}
      onPointerEnter={event => { if (event.pointerType === 'mouse') hoverNode(link.target, { x: event.clientX, y: event.clientY }); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') leaveNode(); }} onClick={() => selectNode(link.target)} />;
  }

  const showDiagram = model.totalCents > 0 && width > 0 && (!layout.compact || model.categories.length > 0);
  return <section className="sereno-panel money-sankey" aria-labelledby="money-sankey-title" onKeyDown={event => { if (event.key === 'Escape' && active) { event.preventDefault(); event.stopPropagation(); closeDetails(); } }}>
    <div className="sereno-section-heading"><div><h2 id="money-sankey-title">O caminho do seu dinheiro</h2><p>Entradas, despesas e o valor destinado a guardar e investir</p></div><button type="button" className="sereno-link" onClick={onEditLimits}>Ajustar limites</button></div>
    <div className="money-sankey-context"><p className="money-sankey-caption">Projeção após as despesas lançadas, inclusive as pendentes.</p>{warnings > 0 && <span className="money-sankey-warning-count"><i aria-hidden="true" />{warnings} {warnings === 1 ? 'categoria acima do teto' : 'categorias acima do teto'}</span>}</div>
    <div ref={visual} className="money-sankey-visual">
      {model.totalCents === 0 && <p className="sereno-empty money-sankey-empty">Registre entradas e despesas para planejar quanto guardar e investir neste mês.</p>}
      {layout.compact && model.totalCents > 0 && <div className="money-sankey-mobile-allocation" aria-label="Divisão das entradas">
        <div className="money-sankey-mobile-roots">{model.incomeCents === 0 && <p className="money-sankey-caption">Entradas do mês <PrivateValue>{amount(0)}</PrivateValue></p>}{model.roots.map(node => nodeButton(node, 'money-sankey-mobile-node'))}</div>
        <div className="money-sankey-mobile-branches">{model.branches.map(node => nodeButton(node, 'money-sankey-mobile-node'))}</div>
      </div>}
      {showDiagram && <div className="money-sankey-diagram" data-compact={layout.compact} style={{ height: layout.height }}>
        {layout.compact ? <span className="money-sankey-column-label" style={{ left: 0 }}>Despesas por categoria · % das despesas</span> : <>
          <span className="money-sankey-column-label" style={{ left: 8 }}>Entradas</span>
          <span className="money-sankey-column-label" style={{ left: width * .46 - 120 }}>Destinos do mês</span>
        </>}
        {!layout.compact && model.categories.length > 0 && <span className="money-sankey-column-label" style={{ left: layout.categoryX + layout.barWidth + 12 }}>Categorias · % das despesas</span>}
        <svg width={width} height={layout.height} viewBox={`0 0 ${width} ${layout.height}`} aria-hidden="true">
          <defs><clipPath id={clipId}><rect width={width} height={layout.height} className={entrance.isEntering ? 'money-sankey-reveal' : undefined} onAnimationEnd={entrance.finish} /></clipPath></defs>
          <g clipPath={`url(#${clipId})`}>{layout.links.map(categoryLane)}{layout.links.map(ribbon)}</g>
          {layout.expensePort && <rect x={layout.expensePort.x} y={layout.expensePort.y} width={layout.barWidth} height={layout.expensePort.height} rx={2} fill="var(--sereno-expense)" />}
          {layout.nodes.map(node => <rect key={node.id} x={node.x} y={node.y} width={layout.barWidth} height={node.height} rx={2} fill={node.color} />)}
        </svg>
        {layout.nodes.map(node => nodeButton(node, 'money-sankey-node', {
          top: node.rowY, minHeight: node.rowHeight,
          left: node.kind === 'category' ? node.x + layout.barWidth : node.labelX,
          width: node.labelWidth + (node.kind === 'category' ? 12 : 0),
          '--sankey-category-color': node.color,
        } as CSSProperties))}
      </div>}
      {active && <SankeyDetail node={active} id={tooltipId} onClose={closeDetails} onEditLimits={onEditLimits} onPointerEnter={cancelClose} onPointerLeave={leaveNode} style={tooltipStyle} />}
    </div>
    {model.balanceCents < 0 && <p className="money-sankey-shortfall">As despesas superam as entradas em <PrivateValue>{amount(-model.balanceCents)}</PrivateValue>. “Falta cobrir” representa essa diferença.</p>}
    {model.totalCents > 0 && model.balanceCents <= 0 && <p className="money-sankey-caption money-sankey-no-investment">As despesas comprometem todas as entradas. Projeção para guardar e investir: <PrivateValue>{amount(0)}</PrivateValue>.</p>}
  </section>;
}
