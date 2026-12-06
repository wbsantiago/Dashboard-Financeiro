import { PrivateValue } from './PrivateValue';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { formatCurrency, getInstallmentInfo, formatMonthName } from '../utils/format';
import { Expense } from '../types';
import { calculateMonthlyPlan } from '../utils/monthlyPlan';
import { useBackHandler } from '../hooks/useBackHandler';
import './FinancialSummary.css';
import { SummaryInfo } from './SummaryInfo';

interface KpiCardsProps {
  totalSpent: number;
  targetSavingsPercentage: number;
  extraIncome: number; // Freelance / Outros adicionais
  selectedMonth: string;
  futureInstallmentsDebt?: number;
  expenses?: Expense[];
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  totalSpent,
  targetSavingsPercentage,
  extraIncome,
  selectedMonth,
  futureInstallmentsDebt = 0,
  expenses = [],
}) => {
  const [showDebtDetails, setShowDebtDetails] = useState(false);
  const debtDialog = useRef<HTMLDivElement>(null);
  useBackHandler(showDebtDetails, () => setShowDebtDetails(false), 120);
  useEffect(() => {
    if (!showDebtDetails) return;
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    debtDialog.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [showDebtDetails]);
  const totalRevenue = extraIncome; // O rendimento do mês é estritamente a somatória de todas as entradas reais cadastradas
  const balance = totalRevenue - totalSpent;

  const plan = calculateMonthlyPlan(targetSavingsPercentage, totalRevenue, totalSpent);

  // Filtra as despesas do mês selecionado que contribuem para a dívida futura
  const expensesInMonth = expenses.filter(e => e.month === selectedMonth);

  const debtBreakdown = expensesInMonth.map(exp => {
    const info = getInstallmentInfo(exp);
    const isInst = info.hasInfo || exp.isInstallment;
    if (isInst && info.remaining > 0) {
      return {
        id: exp.id,
        title: exp.title,
        value: exp.value,
        remaining: info.remaining,
        total: info.total,
        current: info.current,
        totalRemainingDebt: exp.value * info.remaining,
        date: exp.date,
        category: exp.category
      };
    }
    return null;
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="sereno-kpis" id="kpi-cards-grid">
      <section className="sereno-totals financial-summary" id="monthly-totals" aria-label="Resumo do mês">
        <div className="financial-summary-main"><p>Entradas do mês</p><PrivateValue as="strong" className="privacy-value">{formatCurrency(totalRevenue)}</PrivateValue></div>
        <div className="financial-summary-main"><p>Despesas lançadas</p><PrivateValue as="strong" className="privacy-value">{formatCurrency(totalSpent)}</PrivateValue></div>
        <div className="financial-summary-main"><p className="financial-summary-balance-label">Saldo do mês <SummaryInfo /></p><PrivateValue as="strong" className={'privacy-value ' + (balance < 0 ? 'sereno-danger-text' : 'sereno-good-text')}>{formatCurrency(balance)}</PrivateValue></div>
        <div className="financial-summary-planning" aria-label="Metas e compromissos">
          <div data-summary="savings"><p>Meta para guardar ({targetSavingsPercentage}%)</p><PrivateValue as="strong">{formatCurrency(plan.plannedSavings)}</PrivateValue></div>
          <div data-summary="limit"><p>Limite do mês</p><PrivateValue as="strong">{formatCurrency(plan.spendingLimit)}</PrivateValue></div>
          <div data-summary="margin"><p>{plan.margin < 0 ? 'Acima do limite' : 'Margem no limite'}</p><PrivateValue as="strong" className={plan.margin < 0 ? 'sereno-danger-text' : undefined}>{formatCurrency(Math.abs(plan.margin))}</PrivateValue></div>
          <div data-summary="installments"><p>Parcelas futuras</p><button type="button" className="financial-summary-debt" aria-label="Ver parcelas dos próximos meses" onClick={() => setShowDebtDetails(true)}><PrivateValue>{formatCurrency(futureInstallmentsDebt)}</PrivateValue><span aria-hidden="true">›</span></button></div>
        </div>
      </section>
      {/* MODAL DE DETALHAMENTO DA DÍVIDA FUTURA */}
      {showDebtDetails && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div ref={debtDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Detalhamento da dívida futura" onKeyDown={e => {
            if (e.key === 'Escape') { e.stopPropagation(); setShowDebtDetails(false); }
            if (e.key === 'Tab') {
              const controls = [...(debtDialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || [])];
              const first = controls[0], last = controls[controls.length - 1];
              if (e.shiftKey && (document.activeElement === first || document.activeElement === debtDialog.current)) { e.preventDefault(); last?.focus(); }
              else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
            }
          }} className="bg-[#141414] border border-white/5 max-w-2xl w-full rounded-2xl p-6 shadow-2xl flex flex-col gap-4 max-h-[85vh]">
            <div className="flex justify-between items-center pb-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Detalhamento da Dívida Futura (Cartão)
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fechar parcelas futuras"
                onClick={() => setShowDebtDetails(false)}
                className="p-1 hover:bg-white/5 text-slate-450 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed bg-[#1c1c1c] p-3 rounded-xl border border-white/5">
              <p>
                <strong>Como funciona o cálculo?</strong> Para cada despesa parcelada ativa observada neste mês de <strong>{formatMonthName(selectedMonth)}</strong>, calculamos o valor restante somando as prestações dos meses subsequentes.
              </p>
              <p className="mt-1">
                Fórmula: <code className="bg-[#0a0a0a] px-1.5 py-0.5 rounded font-mono text-indigo-400">Valor da Parcela × Parcelas Restantes</code>. 
                Isso representa o montante total de dívida que já foi assumido no cartão para os próximos meses mas ainda não foi pago.
              </p>
            </div>

            <div className="overflow-y-auto flex-1 min-h-[150px] max-h-[300px] border border-white/5 rounded-xl bg-zinc-950">
              {debtBreakdown.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-550">
                  Nenhuma despesa parcelada ativa com parcelas restantes identificada neste mês.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/5 bg-[#121212] text-slate-300 font-bold">
                      <th className="py-2.5 px-3">Lançamento</th>
                      <th className="py-2.5 px-3">Categoria</th>
                      <th className="py-2.5 px-3 text-right">Prestação</th>
                      <th className="py-2.5 px-3 text-center">Progresso</th>
                      <th className="py-2.5 px-3 text-center">Restam</th>
                      <th className="py-2.5 px-3 text-right">Dívida Futura</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debtBreakdown.map((item) => (
                      <tr key={item.id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                        <td className="py-2 px-3 font-semibold text-white">{item.title}</td>
                        <td className="py-2 px-3 text-slate-400">{item.category}</td>
                        <td className="py-2 px-3 text-right text-slate-300 font-mono"><PrivateValue as="span" className="privacy-value">{formatCurrency(item.value)}</PrivateValue></td>
                        <td className="py-2 px-3 text-center text-[10px] text-slate-500 font-mono">
                          {item.current}/{item.total}
                        </td>
                        <td className="py-2 px-3 text-center text-indigo-300 font-semibold font-mono">
                          {item.remaining}
                        </td>
                        <td className="py-2 px-3 text-right text-indigo-400 font-bold font-mono">
                          <PrivateValue as="span" className="privacy-value">{formatCurrency(item.totalRemainingDebt)}</PrivateValue>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-white/5 text-xs">
              <span className="text-slate-400">Total acumulado de parcelas subsequentes:</span>
              <span className="text-base font-extrabold text-indigo-400 font-mono">
                <PrivateValue as="span" className="privacy-value">{formatCurrency(futureInstallmentsDebt)}</PrivateValue>
              </span>
            </div>

            <div className="flex justify-end gap-2 mt-1">
              <button
                type="button"
                onClick={() => setShowDebtDetails(false)}
                className="px-4 py-2 bg-[#1c1c1c] hover:bg-[#252525] text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Fechar Detalhes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
