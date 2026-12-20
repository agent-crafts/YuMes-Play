import { Check, Globe2 } from 'lucide-react';
import type { Locale } from '../core/preferences';
import type { Copy } from '../core/i18n';

const languages: { id: Locale; name: string }[] = [
  { id: 'ar', name: 'العربية' },
  { id: 'en', name: 'English' },
];

interface LanguagePickerProps {
  locale: Locale;
  t: Copy;
  onChange: (locale: Locale) => void;
}

export function LanguagePicker({ locale, t, onChange }: LanguagePickerProps) {
  return (
    <div className="theme-picker">
      {languages.map(({ id, name }) => {
        const selected = locale === id;
        return (
          <button
            key={id}
            className={'theme-choice ' + (selected ? 'chosen' : '')}
            onClick={() => onChange(id)}
            aria-pressed={selected}
          >
            <Globe2 size={22} aria-hidden="true" />
            <span className="theme-description">
              <strong lang={id} dir={id === 'ar' ? 'rtl' : 'ltr'}>{name}</strong>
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
