import { Check } from 'lucide-react';
import { themes, type Theme } from '../core/themes';
import type { Locale } from '../core/preferences';
import type { Copy } from '../core/i18n';

interface ThemePickerProps {
  theme: Theme;
  locale: Locale;
  t: Copy;
  onChange: (theme: Theme) => void;
}

export function ThemePicker({ theme, locale, t, onChange }: ThemePickerProps) {
  return (
    <div className="theme-picker">
      {themes.map((item) => {
        const selected = theme === item.id;
        return (
          <button
            key={item.id}
            className={'theme-choice ' + (selected ? 'chosen' : '')}
            onClick={() => onChange(item.id)}
            aria-pressed={selected}
          >
            <div className="theme-mini" style={{ background: item.colors[0] }}>
              <span style={{ background: item.colors[1] }} />
              <div>
                <i style={{ background: item.colors[2] }} />
                <i style={{ background: item.colors[1] }} />
              </div>
            </div>
            <span className="theme-description">
              <strong>{locale === 'ar' ? item.ar : item.name}</strong>
              <small>{item.mood[locale]}</small>
            </span>
            {selected && (
              <span aria-label={t.selected} className="choice-check">
                <Check size={19} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
