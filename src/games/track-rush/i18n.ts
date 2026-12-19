export const trackRushIdentity = {
  title: 'Track Rush',
  titleAr: 'تحدي المسار',
  description: {
    en: 'Drive through colorful 3D worlds and discover new roads.',
    ar: 'انطلق في عوالم ثلاثية الأبعاد واستكشف طرقًا جديدة.',
  },
};

export const trackTranslations = {
  "km/h": "كم/س",
  "m": "م",
  "Mute sound": "كتم الصوت",
  "Enable sound": "تشغيل الصوت",
  "TIME": "الوقت",
  "SPEED": "السرعة",
  "LAP": "اللفة",
  "Resume": "استكمال",
  "Pause": "إيقاف مؤقت",
  "🏆 Race complete!": "🏆 اكتمل السباق!",
  "Time is up": "انتهى الوقت",
  "Paused": "توقف مؤقت",
  "Best distance": "أفضل مسافة",
  "max": "أقصى سرعة",
  "laps": "لفات",
  "Play again": "العب مجددًا",
  "Exit": "خروج",
  "Brake": "الفرامل",
  "Accelerator": "البنزين",
  "Save game": "حفظ اللعبة",
  "Little roads. Big adventures. Explore colorful 3D worlds.": "طرق صغيرة، مغامرات كبيرة. استكشف الطبيعة ثلاثية الأبعاد.",
  "Adventure & exploration": "مغامرات واستكشاف",
  "3D": "ثلاثية الأبعاد",
  "Single player": "لاعب واحد",
  "Play": "العب",
  "Choose Your Adventure": "اختر مغامرتك",
  "Nature": "الطبيعة",
  "6 adventures available": "٦ مغامرات متاحة",
  "Available": "متاح",
  "Coming soon": "قريبًا",
  "Adventure": "مغامرة",
  "Cities, villages and cultures": "مدن وقرى وثقافات مختلفة",
  "Adventures beyond reality": "مغامرات خارج حدود الواقع"
} as const;
export type TrackTextKey = keyof typeof trackTranslations;
export function trackText(ar: boolean, key: TrackTextKey): string {
  return ar ? trackTranslations[key] : key;
}
