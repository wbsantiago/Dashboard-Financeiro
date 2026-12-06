import { GitFork, PieChart } from 'lucide-react';
import type { OverviewChart } from './AppSettings';
import './OverviewChartSwitch.css';

export function OverviewChartSwitch({ value, onChange }: { value: OverviewChart; onChange: (value: OverviewChart) => void }) {
  const choose = (next: OverviewChart) => {
    onChange(next);
    requestAnimationFrame(() => document.getElementById(`overview-chart-${next}`)?.focus({ preventScroll: true }));
  };
  return <div className="overview-chart-switch" role="group" aria-label="Visualização dos gastos">
    <button id="overview-chart-sankey" type="button" aria-pressed={value === 'sankey'} aria-controls="middle-dashboard-layout" onClick={() => choose('sankey')} title="Fluxo das entradas, despesas e valor para guardar"><GitFork size={16} aria-hidden="true" />Fluxo</button>
    <button id="overview-chart-pie" type="button" aria-pressed={value === 'pie'} aria-controls="middle-dashboard-layout" onClick={() => choose('pie')} title="Pizza por categoria e barras dos limites"><PieChart size={16} aria-hidden="true" />Pizza e limites</button>
  </div>;
}
