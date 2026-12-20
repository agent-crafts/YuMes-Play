export const trackRushIdentity = {
  title: 'Joyride',
  titleAr: 'لفّة',
  description: {
    en: 'Drive your car and discover new roads and worlds.',
    ar: 'لف بعربيتك، واكتشف طرق وعوالم جديدة',
  },
};

export const trackTranslations = {
  'km/h': 'كم/س',
  m: 'م',
  'Mute sound': 'كتم الصوت',
  'Enable sound': 'تشغيل الصوت',
  TIME: 'الوقت',
  SPEED: 'السرعة',
  LAP: 'اللفة',
  Resume: 'استكمال',
  Pause: 'إيقاف مؤقت',
  '🏆 Race complete!': '🏆 اكتمل السباق!',
  'Time is up': 'انتهى الوقت',
  Paused: 'توقف مؤقت',
  'Best distance': 'أفضل مسافة',
  max: 'أقصى سرعة',
  laps: 'لفات',
  'Play again': 'العب مجددًا',
  Exit: 'خروج',
  Brake: 'الفرامل',
  Accelerator: 'البنزين',
  'Save game': 'حفظ اللعبة',
  'Drive your car and discover new roads and worlds.':
    'لف بعربيتك، واكتشف طرق وعوالم جديدة',
  'Adventure & exploration': 'مغامرات واستكشاف',
  '3D': 'ثلاثية الأبعاد',
  'Single player': 'لاعب واحد',
  Play: 'العب',
  'Choose Your Adventure': 'اختر مغامرتك',
  Nature: 'الطبيعة',
  '6 adventures available': '٦ مغامرات متاحة',
  Available: 'متاح',
  'Coming soon': 'قريبًا',
  Adventure: 'مغامرة',
  'Cities, villages and cultures': 'مدن وقرى وثقافات مختلفة',
  'Adventures beyond reality': 'مغامرات خارج حدود الواقع',
} as const;
export type TrackTextKey = keyof typeof trackTranslations;
export function trackText(ar: boolean, key: TrackTextKey): string {
  return ar ? trackTranslations[key] : key;
}
