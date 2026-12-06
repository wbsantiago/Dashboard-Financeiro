import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { useBackHandler } from '../hooks/useBackHandler';

export function SummaryInfo() {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 16, top: 16, width: 280 });
  const trigger = useRef<HTMLButtonElement>(null), timer = useRef<number | null>(null), id = useId();
  const cancel = () => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = null; };
  const show = () => { cancel(); setOpen(true); };
  const hide = () => { cancel(); setOpen(false); };
  const leave = () => { cancel(); if (document.activeElement !== trigger.current) timer.current = window.setTimeout(() => setOpen(false), 160); };
  useBackHandler(open, hide, 50);
  useEffect(() => cancel, []);
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const place = () => {
      const box = trigger.current!.getBoundingClientRect(), width = Math.min(310, window.innerWidth - 32);
      setPosition({ width, left: Math.max(16, Math.min(window.innerWidth - width - 16, box.right - width)), top: box.bottom + 280 < window.innerHeight ? box.bottom + 8 : Math.max(16, box.top - 280) });
    };
    place(); window.addEventListener('resize', place); window.addEventListener('scroll', hide, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', hide, true); };
  }, [open]);
  return <span className="summary-info" onPointerEnter={event => { if (event.pointerType === 'mouse') show(); }} onPointerLeave={event => { if (event.pointerType === 'mouse') leave(); }}>
    <button ref={trigger} type="button" aria-label="Como o resumo é calculado" aria-describedby={open ? id : undefined} onFocus={show} onBlur={leave} onClick={show} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); hide(); } }}><Info size={14} aria-hidden="true" /></button>
    {open && <span id={id} role="tooltip" className="summary-info-tooltip" style={position} onPointerEnter={show} onPointerLeave={event => { if (event.pointerType === 'mouse') leave(); }}>
      <span><b>Saldo:</b> entradas menos despesas.</span>
      <span><b>Meta:</b> percentual escolhido sobre as entradas reais.</span>
      <span><b>Limite mensal:</b> entradas menos a meta para guardar.</span>
      <span><b>Margem:</b> limite menos despesas, incluindo as pendentes.</span>
      <span>Parcelas futuras são compromissos dos próximos meses. O saldo não é uma consulta ao banco.</span>
    </span>}
  </span>;
}
