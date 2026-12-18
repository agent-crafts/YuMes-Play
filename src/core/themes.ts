export const themes = [
  { id: 'midnight', name: 'Midnight Neon', ar: 'نيون ليلي', colors: ['#10101b','#a78bfa','#37e5df'], mood: {en:'Electric purple, dark and cinematic.',ar:'بنفسجي وسماوي بتجربة ألعاب سينمائية.'} },
  { id: 'solar', name: 'Solar Pop', ar: 'ألوان شمسية', colors: ['#fff7e9','#ec4d5b','#ffca63'], mood: {en:'Bright, inviting, warm and playful.',ar:'فاتح ومبهج بألوان مرحة ودافئة.'} },
  { id: 'pixel', name: 'Pixel Lab', ar: 'بيكسل لاب', colors: ['#10180e','#d4ff62','#83e8ab'], mood: {en:'Retro arcade, bold lime and sharp edges.',ar:'طابع أركيد كلاسيكي وألوان ليمونيّة.'} },
  { id: 'ocean', name: 'Deep Orbit', ar: 'المدار العميق', colors: ['#071b31','#38bdf8','#75f4c7'], mood: {en:'A sleek blue and teal futuristic world.',ar:'عالم مستقبلي بالأزرق والتركواز.'} },
] as const;
export type Theme = typeof themes[number]['id'];
export const isTheme = (value: unknown): value is Theme => themes.some(t => t.id === value);
