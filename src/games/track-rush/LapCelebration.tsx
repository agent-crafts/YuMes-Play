import type { CSSProperties } from 'react';
import { RUSH_CONFIG } from './config';

export function LapCelebration({ lap, finished, ar }: { lap: number; finished: boolean; ar: boolean }) {
  const colors = ['#b9ec77', '#f9d66b', '#83d5ff', '#ffffff'];
  return (
    <div className="rush-celebration" role="status" aria-live="polite" dir={ar ? 'rtl' : 'ltr'}>
      <style>{`
        .rush-celebration{position:fixed;inset:0;z-index:1004;overflow:hidden;pointer-events:none}
        .rush-celebration .rush-banner{position:absolute;top:max(17%, env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:9px 20px;border:1px solid #d8ff9b;border-radius:14px;background:#183c2be8;color:#fff;text-align:center;box-shadow:0 4px 18px #10251c66;white-space:nowrap}
        .rush-celebration .rush-banner strong{display:block;font-size:clamp(18px,4vw,28px);line-height:1.2}
        .rush-celebration .rush-banner small{display:block;color:#d4f6aa;font-size:13px;margin-top:3px}
        .rush-celebration .rush-confetti{position:absolute;top:-12px;width:7px;height:12px;border-radius:2px;animation:rush-confetti-fall 1.35s ease-out both}
        @keyframes rush-confetti-fall{0%{transform:translate3d(0,-12px,0) rotate(0);opacity:0}10%{opacity:1}80%{opacity:1}100%{transform:translate3d(var(--drift),65vh,0) rotate(var(--turn));opacity:0}}
        @media(prefers-reduced-motion:reduce){.rush-celebration .rush-confetti{display:none;animation:none}}
      `}</style>
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          aria-hidden="true"
          className="rush-confetti"
          style={{
            left: ((i * 37) % 100) + '%',
            background: colors[i % colors.length],
            animationDelay: ((i % 6) * 0.035) + 's',
            '--drift': ((i % 2 ? 1 : -1) * (25 + (i % 5) * 13)) + 'px',
            '--turn': ((i % 2 ? 1 : -1) * (180 + (i % 4) * 90)) + 'deg',
          } as CSSProperties}
        />
      ))}
      <div className="rush-banner">
        <strong>{finished ? (ar ? '🏆 اكتملت الجولة!' : '🏆 Race complete!') : (ar ? 'أحسنت! خلصت لفة' : 'Lap complete!')}</strong>
        <small>{ar ? `لفة ${lap} من ${RUSH_CONFIG.laps}` : `Lap ${lap} of ${RUSH_CONFIG.laps}`}</small>
      </div>
    </div>
  );
}
