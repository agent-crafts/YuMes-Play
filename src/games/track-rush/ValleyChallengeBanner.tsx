import { GameBanner } from '../../components/GameBanner';
import type { ValleyChallengeKind, ValleyNotice } from './valleyChallenges';

const labels: Record<ValleyChallengeKind, [string, string]> = {
  pedestrians: ['معبر مشاة', 'Pedestrian crossing'],
  deer: ['غزلان تعبر الطريق', 'Deer crossing'],
  signal: ['إشارة مرور', 'Traffic light'],
  rail: ['مزلقان القطار', 'Rail crossing'],
};

export function ValleyChallengeBanner({ notice, ar, world = 'valley' }: { notice: ValleyNotice; ar: boolean; world?: string }) {
  if (!notice.kind && !notice.rewarded && !notice.points) return null;
  const themed = ['space','future','magic','candy','sky'].includes(world);
  const title = notice.rewarded
    ? ar
      ? 'أحسنت! قيادة آمنة +10'
      : 'Safe driving +10'
    : notice.kind
      ? notice.kind === 'deer' && notice.animal
        ? themed ? (ar ? 'عناصر تعبر المسار' : 'Objects crossing')
          : (ar ? 'مجموعة حيوانات تعبر الطريق' : 'Wildlife crossing')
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
  return <GameBanner dir={ar ? 'rtl' : 'ltr'} title={title} detail={detail}
    positive={!notice.blocked || notice.rewarded}
    meta={`${ar ? 'نقاط الأمان' : 'Safety points'} ${notice.points}` +
      (notice.kind && !notice.rewarded ? ` · ${notice.meters} ${ar ? 'م' : 'm'}` : '')} />;
}
