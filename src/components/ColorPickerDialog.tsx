import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function ColorPickerDialog({ title, closeLabel, onClose, dir, children }: {
  title: string; closeLabel: string; onClose: () => void; dir?: 'rtl' | 'ltr'; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} dir={dir} aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    style={{ width: 'min(92vw, 440px)', maxHeight: '90vh', overflow: 'auto',
      border: '1px solid #82948a66', borderRadius: 18, padding: 18,
      color: 'inherit', background: 'var(--surface, #e8f0e8)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <h2 id={heading} style={{ fontSize: 20, margin: 0 }}>{title}</h2>
      <button type="button" onClick={onClose} aria-label={closeLabel}
        style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 6 }}>
        <X size={20} />
      </button>
    </div>
    {children}
  </dialog>;
}
