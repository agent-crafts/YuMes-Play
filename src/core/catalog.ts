import { trackRushIdentity } from '../games/track-rush/i18n';

export type GameCategory = 'arcade' | 'memory' | 'reflex';

export interface Game {
  id: string;
  available?: boolean;
  title: string;
  titleAr?: string;
  category: GameCategory;
  description: {
    en: string;
    ar: string;
  };
}

export const games: Game[] = [
  {
    id: 'neon-rush',
    available: true,
    ...trackRushIdentity,
    category: 'arcade',
  },
  {
    id: 'mind-flip',
    title: 'Mind Flip',
    category: 'memory',
    description: {
      en: 'Flip the cards, match the pairs and sharpen your memory.',
      ar: 'اقلب البطاقات وطابق الأزواج واختبر ذاكرتك.',
    },
  },
  {
    id: 'color-panic',
    title: 'Color Panic',
    category: 'reflex',
    description: {
      en: 'Think fast, tap the right color and test your reaction speed.',
      ar: 'فكر بسرعة واضغط على اللون الصحيح واختبر سرعة رد فعلك.',
    },
  },
];
