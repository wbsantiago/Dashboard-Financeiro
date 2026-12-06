import type { CSSProperties } from 'react';
import { X } from 'lucide-react';
import type { MoneyFlowNode } from '../utils/sankey';
import { flowLimitStatus } from '../utils/sankey';
import { formatCurrency } from '../utils/format';
import { PrivateValue } from './PrivateValue';

interface Props { node: MoneyFlowNode; id: string; style: CSSProperties; onClose: () => void; onEditLimits: () => void; onPointerEnter?: () => void; onPointerLeave?: () => void }
const amount = (cents: number) => formatCurrency(cents / 100);

export function SankeyDetail({ node, id, style, onClose, onEditLimits, onPointerEnter, onPointerLeave }: Props) {
  const usage = node.kind === 'category' ? flowLimitStatus(node) : null;
  return <div id={id} className="money-sankey-tooltip" style={style} role="region" aria-label={`Detalhes de ${node.label}`} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} onFocusCapture={onPointerEnter}>
    <div className="money-sankey-tooltip-heading"><strong>{node.label}{node.archived ? ' (arquivada)' : ''}</strong><button type="button" aria-label="Fechar detalhes da categoria" onClick={onClose}><X size={16} /></button></div>
    <dl>
      <div><dt>{usage ? 'Gasto lançado' : node.kind === 'expenses' ? 'Despesas lançadas' : node.kind === 'investment' ? 'Destinação prevista' : node.kind === 'shortfall' ? 'Falta cobrir' : 'Entradas registradas'}</dt><dd><PrivateValue>{amount(node.cents)}</PrivateValue></dd></div>
      {node.kind === 'expenses' && node.shareOfIncome !== undefined && <div><dt>Das entradas do mês</dt><dd>{node.shareOfIncome.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</dd></div>}
      {node.shareOfExpenses !== undefined && <div><dt>Das despesas do mês</dt><dd>{node.shareOfExpenses.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</dd></div>}
      {usage && <>
        <div><dt>Teto da categoria</dt><dd><PrivateValue>{amount(node.limitCents || 0)}</PrivateValue></dd></div>
        <div><dt>Uso do teto</dt><dd data-exceeded={usage.exceeded || undefined} data-severe={usage.severe || undefined}>{usage.percentage === null ? 'Teto zerado excedido' : `${Math.round(usage.percentage)}%`}</dd></div>
        {(node.limitCents || 0) > 0 && <div><dt>{usage.exceeded ? 'Acima do teto' : 'Margem no teto'}</dt><dd data-exceeded={usage.exceeded || undefined}><PrivateValue>{amount(Math.abs((node.limitCents || 0) - node.cents))}</PrivateValue></dd></div>}
      </>}
      {node.breakdown?.map(row => <div key={row.label}><dt>{row.label}</dt><dd><PrivateValue>{amount(row.cents)}</PrivateValue></dd></div>)}
      {node.kind === 'investment' && <>
        <div><dt>Das entradas do mês</dt><dd>{(node.shareOfIncome || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</dd></div>
        <div><dt>Meta para guardar</dt><dd><PrivateValue>{amount(node.targetCents || 0)}</PrivateValue></dd></div>
        <div><dt>{node.cents > (node.targetCents || 0) ? 'Acima da meta' : node.cents < (node.targetCents || 0) ? 'Falta para a meta' : 'Meta atingida'}</dt><dd><PrivateValue>{amount(Math.abs(node.cents - (node.targetCents || 0)))}</PrivateValue></dd></div>
      </>}
    </dl>
    {usage && <button type="button" className="money-sankey-edit-limit" onClick={onEditLimits}>Editar limites</button>}
    {node.kind === 'investment' && <p className="money-sankey-projection-note">Valor previsto a partir das entradas e despesas do mês. Não confirma um aporte realizado.</p>}
  </div>;
}
