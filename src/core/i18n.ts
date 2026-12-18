import type { Locale } from './preferences';
const en = {
  home:'Home', games:'Games', journey:'Journey', profile:'Profile', saved:'Saved', explore:'Explore games',
  tagline:'One link. Endless fun.', welcome:'Your next challenge awaits.', hero:'Play your way.', heroSub:'Quick games. Big challenges. Discover a new way to play.',
  progress:'Your progress', level:'Level', xp:'XP', coins:'Coins', startProgress:'Your XP starts with your first game.',
  gameLibrary:'Game library', librarySub:'Find your next favorite.', allGames:'All games', arcade:'Arcade', memory:'Memory', reflex:'Reflex',
  comingSoon:'Coming soon', inDevelopment:'In development', upcoming:'Upcoming games', viewAll:'View all', preview:'Game preview',
  noSaved:'No saved games yet.', savedSub:'Save games you want to keep an eye on.', saveGame:'Save game', unsaveGame:'Remove from saved',
  daily:'Daily challenge', dailySub:'A new challenge will unlock when the first game launches.', journeyTitle:'Every level is a new adventure.',
  journeySub:'Play different games, earn XP and unlock the next challenge.', firstWorld:'World 01 · Launchpad', locked:'Locked', notAvailable:'Not available yet',
  profileTitle:'Your player profile', guest:'Guest player', local:'Your profile and preferences live on this device.', achievements:'Achievements',
  achievementsSub:'Achievements will unlock as you play.', language:'Language', install:'Install YuMes', installTitle:'Take YuMes with you',
  installSub:'Add YuMes Play to your home screen for a full-screen app experience.', installed:'App mode', close:'Close',
  installHelp:'Open the browser menu and choose Install app or Add to Home Screen. On iOS, use Share → Add to Home Screen.',
  theme:'Visual theme', themeSub:'Explore four visual directions for YuMes Play.', selected:'Selected', settings:'Settings', offline:'Offline', update:'An update is ready.', reload:'Update', appReady:'YuMes is ready for offline use.',
  detailSub:'The game is being built. Save it to your library and come back for the first playable release.',
  noResults:'No games in this category.', goLibrary:'Browse games', back:'Back', mainNav:'Main navigation', next:'Next unlock',
  watch:'Save for later', savedLabel:'Saved to library', privacy:'Local progress', privacySub:'No account, server, or database is required.',
} as const;
type Dictionary = { [K in keyof typeof en]: string };
const ar: Dictionary = {
  home:'الرئيسية', games:'الألعاب', journey:'الرحلة', profile:'ملفي', saved:'المحفوظة', explore:'استكشف الألعاب',
  tagline:'لينك واحد. متعة بلا حدود.', welcome:'تحديك القادم في انتظارك.', hero:'العب بطريقتك.', heroSub:'ألعاب سريعة وتحديات كبيرة. اكتشف طريقة جديدة للعب.',
  progress:'تقدمك', level:'المستوى', xp:'نقاط الخبرة', coins:'العملات', startProgress:'تبدأ نقاط خبرتك مع أول لعبة.',
  gameLibrary:'مكتبة الألعاب', librarySub:'اكتشف لعبتك المفضلة القادمة.', allGames:'كل الألعاب', arcade:'أكشن', memory:'ذاكرة', reflex:'تركيز',
  comingSoon:'قريباً', inDevelopment:'قيد التطوير', upcoming:'الألعاب القادمة', viewAll:'عرض الكل', preview:'معاينة اللعبة',
  noSaved:'مفيش ألعاب محفوظة لسه.', savedSub:'احفظ الألعاب التي ترغب في متابعتها.', saveGame:'احفظ اللعبة', unsaveGame:'إزالة من المحفوظة',
  daily:'التحدي اليومي', dailySub:'يتاح تحدي جديد مع إطلاق اللعبة الأولى.', journeyTitle:'كل مستوى مغامرة جديدة.',
  journeySub:'العب ألعاباً مختلفة واكسب نقاط الخبرة وافتح التحدي التالي.', firstWorld:'العالم 01 · الانطلاق', locked:'مغلق', notAvailable:'غير متاح بعد',
  profileTitle:'ملف اللاعب', guest:'لاعب ضيف', local:'ملفك وإعداداتك محفوظة على هذا الجهاز.', achievements:'الإنجازات',
  achievementsSub:'تُفتح الإنجازات أثناء اللعب.', language:'اللغة', install:'ثبّت YuMes', installTitle:'خد YuMes معاك',
  installSub:'أضف YuMes Play إلى شاشتك الرئيسية لتجربة تطبيق بملء الشاشة.', installed:'وضع التطبيق', close:'إغلاق',
  installHelp:'افتح قائمة المتصفح واختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية. على iOS استخدم مشاركة ← إضافة إلى الشاشة الرئيسية.',
  theme:'الهوية البصرية', themeSub:'جرّب أربع هويات بصرية مختلفة لـ YuMes Play.', selected:'مختار', settings:'الإعدادات', offline:'بدون إنترنت', update:'يتوفر تحديث جديد.', reload:'تحديث', appReady:'YuMes جاهز للعمل بدون إنترنت.',
  detailSub:'اللعبة قيد التطوير. احفظها في مكتبتك وارجع لأول إصدار قابل للعب.',
  noResults:'لا توجد ألعاب في هذه الفئة.', goLibrary:'تصفح الألعاب', back:'رجوع', mainNav:'التنقل الرئيسي', next:'المستوى التالي',
  watch:'احفظها لوقت لاحق', savedLabel:'تم الحفظ في المكتبة', privacy:'تقدم محلي', privacySub:'لا يحتاج التطبيق إلى حساب أو خادم أو قاعدة بيانات.',
};
export const copy = (locale:Locale):Dictionary => locale==='ar'?ar:en;
export type Copy = Dictionary;
