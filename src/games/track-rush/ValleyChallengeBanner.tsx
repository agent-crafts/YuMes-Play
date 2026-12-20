import type { ValleyAnimal, ValleyChallengeKind, ValleyNotice } from './valleyChallenges';

const labels: Record<ValleyChallengeKind, [string, string]> = {
  pedestrians: ['معبر مشاة', 'Pedestrian crossing'],
  deer: ['غزلان تعبر الطريق', 'Deer crossing'],
  signal: ['إشارة مرور', 'Traffic light'],
  rail: ['مزلقان القطار', 'Rail crossing'],
};

const animalLabels: Record<ValleyAnimal, [string, string]> = {
  deer: ['قطيع غزلان', 'Deer herd'],
  sheep: ['قطيع أغنام', 'Sheep flock'],
  goats: ['قطيع ماعز', 'Goat herd'],
};

export function ValleyChallengeBanner({ notice, ar }: { notice: ValleyNotice; ar: boolean }) {
  if (!notice.kind && !notice.rewarded && !notice.points) return null;
  const title = notice.rewarded
    ? ar
      ? 'أحسنت! قيادة آمنة +10'
      : 'Safe driving +10'
    : notice.kind
      ? notice.kind === 'deer' && notice.animal
        ? animalLabels[notice.animal][ar ? 0 : 1]
        : labels[notice.kind][ar ? 0 : 1]
      : ar
        ? 'قيادة آمنة'
        : 'Safe driving';
  const detail =
    notice.rewarded || !notice.kind
      ? ''
      : notice.blocked
        ? ar
          ? 'قف قبل الخط وانتظر'
          : 'Stop before the line and wait'
        : ar
          ? 'الطريق مفتوح، تقدر تكمل'
          : 'Road clear, you may continue';
  return (
    <div
      role="status"
      aria-live="polite"
      dir={ar ? 'rtl' : 'ltr'}
      style={{
        position: 'fixed',
        zIndex: 1002,
        top: 'max(70px, calc(env(safe-area-inset-top) + 58px))',
        left: '50%',
        transform: 'translateX(-50%)',
        pointerEvents: 'none',
        width: 'max-content',
        maxWidth: 'calc(100vw - 32px)',
        padding: '8px 14px',
        borderRadius: 12,
        color: 'white',
        textAlign: 'center',
        background: notice.blocked && !notice.rewarded ? '#673b16e8' : '#174a31e8',
        border: '1px solid #ffffff66',
        boxShadow: '0 3px 12px #0004',
      }}
    >
      <strong style={{ display: 'block', fontSize: 15 }}>{title}</strong>
      {detail && <span style={{ display: 'block', fontSize: 12 }}>{detail}</span>}
      <small style={{ display: 'block', fontSize: 11, opacity: 0.9 }}>
        {ar ? 'نقاط الأمان' : 'Safety points'} {notice.points}
        {notice.kind && !notice.rewarded ? ` · ${notice.meters} ${ar ? 'م' : 'm'}` : ''}
      </small>
    </div>
  );
}
