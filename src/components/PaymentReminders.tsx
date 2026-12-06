import React, { useState } from 'react';
import type { usePaymentReminders } from '../hooks/usePaymentReminders';
import './PaymentReminders.css';

type State = ReturnType<typeof usePaymentReminders>;
export function ReminderSettings({ reminders, demo }: { reminders: State; demo: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function action(fn: () => Promise<void>) {
    setBusy(true); setMessage('');
    try { await fn(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível alterar os lembretes.'); }
    finally { setBusy(false); }
  }
  return <div className="payment-reminder-settings">
    <p className="settings-description">Vencimentos de cartões e contas por boleto ou Pix que ainda não foram marcados como pagos. Cadastre as datas em Orçamento do mês e nos lançamentos.</p>
    <div className="settings-action"><div><h4>Quando os avisos aparecem</h4><p>No sino do topo: um lembrete 3 dias antes e outro no dia do vencimento. Não há uma lista de pendências na página principal. Marcar como lido não marca a conta como paga.</p></div></div>
    <label className="settings-check"><div><h4>Notificações neste Android</h4><p>{demo ? 'A demonstração não agenda notificações reais.' : reminders.supported ? 'Receba também os dois lembretes na barra do Android, sem nomes de contas ou valores. Você autoriza o envio ao ativar.' : 'Disponível no aplicativo Android instalado. No navegador, consulte os avisos pelo sino do topo ao abrir o painel.'}</p></div>
      <input type="checkbox" aria-label="Ativar lembretes de vencimento" disabled={busy || !reminders.loaded || !reminders.supported} checked={reminders.preferences.enabled} onChange={e => { const enabled = e.target.checked; void action(() => reminders.save({ ...reminders.preferences, enabled })); }} /></label>
    <div className="payment-form-grid">
      <label>Horário aproximado<input type="time" disabled={busy || !reminders.loaded || !reminders.supported} value={reminders.preferences.time} onChange={e => { const time = e.target.value; if (time) void action(() => reminders.save({ ...reminders.preferences, time })); }} /></label>
    </div>
    {reminders.supported && <div className="settings-action"><div><h4>Conferir no celular</h4><p>Envia somente uma notificação de teste, sem alterar seus lançamentos.</p></div><button type="button" className="settings-secondary" disabled={busy} onClick={() => void action(async () => { await reminders.testNotification(); setMessage('Teste enviado ao Android e registrado no sino. Confira a barra de notificações.'); })}>Testar notificação</button></div>}
    {(message || reminders.error) && <p role="status" className="settings-description">{message || reminders.error}</p>}
    {reminders.supported && reminders.permission === 'denied' && <p className="settings-error">Notificações bloqueadas. Permita em Configurações do Android → Aplicativos → Mês de Boa → Notificações.</p>}
    <p className="settings-description">Os alertas usam os dados carregados neste aparelho e são atualizados ao abrir o app ou alterar o planejamento. Marcar como pago, excluir ou alterar um vencimento atualiza os próximos avisos. Mudanças feitas em outro aparelho precisam sincronizar aqui. São preparados até 90 dias de alertas, renovados ao abrir o app.</p>
    <p className="settings-description">O Android pode atrasar os avisos por economia de bateria, aparelho desligado ou restrições do sistema. Não há confirmação bancária automática de pagamento; mantenha as pendências atualizadas.</p>
  </div>;
}
