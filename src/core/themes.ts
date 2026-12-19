/** Shared YuMes brand palette, sourced from YuMes-Prototype/assets/css/site.css. */
export const brand = {
  forest: '#13231d',
  ink: '#192923',
  green: '#256e4b',
  lime: '#ceef90',
  paper: '#f5f7f2',
  muted: '#61726b',
  line: '#dce3dc',
} as const;

export const themes = [
  {
    id: 'dark',
    name: 'Dark mode',
    ar: 'الوضع الداكن',
    colors: [brand.forest, brand.lime, brand.green],
    mood: {
      en: 'Forest green and signature lime.',
      ar: 'أخضر غامق مع اللون الليموني المميز.',
    },
  },
  {
    id: 'light',
    name: 'Light mode',
    ar: 'الوضع الفاتح',
    colors: [brand.paper, brand.green, brand.lime],
    mood: {
      en: 'Soft paper and fresh green.',
      ar: 'خلفية فاتحة ولمسات خضراء.',
    },
  },
] as const;
export type Theme = (typeof themes)[number]['id'];
export const isTheme = (value: unknown): value is Theme => themes.some((t) => t.id === value);
