import type { CSSProperties, ReactNode } from 'react';

export function GameDialog({ children, panelStyle, dir, label }: {
  children: ReactNode; panelStyle?: CSSProperties; dir?: 'rtl' | 'ltr'; label: string;
}) {
  return <div dir={dir} style={{
    position: 'fixed', inset: 0, zIndex: 1003, display: 'grid',
    placeItems: 'center', background: '#0004',
  }}>
    <section role="dialog" aria-modal="true" aria-label={label} style={{
      padding: 24, textAlign: 'center', minWidth: 220, ...panelStyle,
    }}>{children}</section>
  </div>;
}
