export type GameCategory = 'arcade' | 'memory' | 'reflex';
export interface Game {
  id: string; title: string; category: GameCategory; description: {en: string; ar: string};
}
export const games: Game[] = [
 {id:'yumes-adventure',title:'YuMes Adventure',category:'arcade',description:{en:'Explore Emerald Forest with Mesk.',ar:'استكشف غابة الزمرد مع مسك.'}},
  {id: 'neon-rush', title:'Neon Rush', category:'arcade', description:{en:'Dodge the obstacles and find your rhythm in a world of neon.', ar:'تفادَ العقبات وانطلق في عالم من أضواء النيون.'}},
  {id: 'mind-flip', title:'Mind Flip', category:'memory', description:{en:'Flip the cards, match the pairs and sharpen your memory.', ar:'اقلب البطاقات وطابق الأزواج واختبر ذاكرتك.'}},
  {id: 'color-panic', title:'Color Panic', category:'reflex', description:{en:'Think fast, tap the right color and test your reaction speed.', ar:'فكر بسرعة واضغط على اللون الصحيح واختبر سرعة رد فعلك.'}},
];
