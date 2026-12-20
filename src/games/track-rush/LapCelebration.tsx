import { Celebration } from '../../components/Celebration';
import { RUSH_CONFIG } from './config';

export function LapCelebration({ lap, finished, ar }: { lap: number; finished: boolean; ar: boolean }) {
  return <Celebration dir={ar ? 'rtl' : 'ltr'}
    title={finished ? (ar ? '🏆 اكتملت الجولة!' : '🏆 Race complete!') : (ar ? 'أحسنت! خلصت لفة' : 'Lap complete!')}
    subtitle={ar ? `لفة ${lap} من ${RUSH_CONFIG.laps}` : `Lap ${lap} of ${RUSH_CONFIG.laps}`} />;
}
