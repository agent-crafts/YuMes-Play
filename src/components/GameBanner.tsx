import type { ReactNode } from 'react';

export function GameBanner({ title, detail, meta, positive = false, dir = 'ltr' }: {
  title: ReactNode; detail?: ReactNode; meta?: ReactNode; positive?: boolean; dir?: 'rtl' | 'ltr';
}) {
  return <div role="status" aria-live="polite" dir={dir} style={{
    position: 'fixed', zIndex: 1002, top: 'max(70px, calc(env(safe-area-inset-top) + 58px))',
    left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none',
    width: 'max-content', maxWidth: 'calc(100vw - 32px)', padding: '8px 14px',
    borderRadius: 12, color: 'white', textAlign: 'center',
    background: positive ? '#174a31e8' : '#673b16e8',
    border: '1px solid #ffffff66', boxShadow: '0 3px 12px #0004',
  }}>
    <strong style={{ display: 'block', fontSize: 15 }}>{title}</strong>
    {detail && <span style={{ display: 'block', fontSize: 12 }}>{detail}</span>}
    {meta && <small style={{ display: 'block', fontSize: 11, opacity: .9 }}>{meta}</small>}
  </div>;
}
