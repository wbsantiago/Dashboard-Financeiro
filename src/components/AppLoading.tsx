interface Props {
  startup?: boolean;
  busy?: boolean;
  error?: boolean;
  message?: string;
}

export function AppLoading({ startup = false, busy = true, error = false, message = 'Carregando seu planejamento…' }: Props) {
  return <main className={`app-loading${startup ? ' app-loading--startup' : ''}`} role={error ? 'alert' : 'status'} aria-busy={busy} aria-live={error ? 'assertive' : 'polite'}>
    <div className="app-loading-content">
      <span className="app-loading-logo" aria-hidden="true" />
      <h2 className="app-loading-title">Mês de Boa</h2>
      <p className="app-loading-message">{message}</p>
    </div>
  </main>;
}
