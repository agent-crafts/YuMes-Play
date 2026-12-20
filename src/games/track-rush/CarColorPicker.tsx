import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { DEFAULT_CAR_COLOR } from './carColor';

const colors = [
  ['#0c61d4', 'Blue', 'أزرق'],
  ['#dc3434', 'Red', 'أحمر'],
  ['#22a06b', 'Green', 'أخضر'],
  ['#e9a11b', 'Gold', 'ذهبي'],
  ['#8847ce', 'Purple', 'بنفسجي'],
  ['#ed6eaa', 'Pink', 'وردي'],
  ['#e6e9ed', 'Silver', 'فضي'],
  ['#343b47', 'Graphite', 'رمادي داكن'],
];

function shade(hex: string, factor: number): string {
  const value = parseInt(hex.slice(1), 16);
  const channel = (n: number) => Math.min(255, Math.round(n * factor));
  return '#' + [channel((value >> 16) & 255), channel((value >> 8) & 255), channel(value & 255)]
    .map((n) => n.toString(16).padStart(2, '0')).join('');
}

function CarPreview({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 320 160" role="img" aria-label="Car color preview" style={{ width: '100%', display: 'block' }}>
      <ellipse cx="160" cy="133" rx="121" ry="13" fill="#183429" opacity=".2" />
      <g stroke="#26343d" strokeWidth="2" strokeLinejoin="round">
        <path d="M38 83 102 57 236 58 286 82 221 111 68 110Z" fill={shade(color, 1.18)} />
        <path d="M38 83 68 98 221 99 286 82 278 110 220 130 69 124 40 106Z" fill={shade(color, .8)} />
        <path d="M47 84 105 63 162 68 105 91Z" fill="#33434b" />
        <path d="M49 81 104 61 110 65 55 86Z" fill={color} />
        <path d="M104 69 124 34 188 31 219 61 166 80Z" fill={color} />
        <path d="M124 34 150 46 205 43 188 31Z" fill={shade(color, 1.25)} />
        <path d="M109 67 126 40 147 50 161 74Z" fill="#294454" />
        <path d="M154 51 201 47 214 62 168 75Z" fill="#345366" />
        <path d="M174 57 198 51 206 60 181 66Z" fill="#7296a7" stroke="none" />
        <path d="M165 79 220 63 283 82 222 102Z" fill={shade(color, 1.12)} />
        <path d="M228 105 280 88 277 103 225 122Z" fill={shade(color, .68)} />
        <path d="M237 105 254 99 253 105 235 112Z" fill="#ffdc7e" />
        <path d="M262 96 277 91 276 97 260 103Z" fill="#ffdc7e" />
        <path d="M40 94 53 100 54 108 41 102Z" fill="#f45242" />
        {[91, 211].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="119" rx="18" ry="20" fill="#252b31" />
            <ellipse cx={x} cy="119" rx="9" ry="12" fill="#aab5bf" />
            <ellipse cx={x} cy="119" rx="4" ry="6" fill="#56636d" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function CarColorPicker({
  color,
  ar,
  onChange,
  onClose,
}: {
  color: string;
  ar: boolean;
  onChange: (color: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(color);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const choose = (value: string) => {
    setSelected(value);
    onChange(value);
  };
  return (
    <dialog
      ref={dialog}
      dir={ar ? 'rtl' : 'ltr'}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      aria-labelledby="car-color-title"
      style={{ width: 'min(92vw, 390px)', maxHeight: '90vh', overflow: 'auto', border: '1px solid #82948a66', borderRadius: 18, padding: 18, color: 'inherit', background: 'var(--surface, #e8f0e8)' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h2 id="car-color-title" style={{ fontSize: 20, margin: 0 }}>{ar ? 'لون العربية' : 'Car color'}</h2>
        <button type="button" onClick={onClose} aria-label={ar ? 'إغلاق' : 'Close'} style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 6 }}><X size={20} /></button>
      </div>
      <div style={{ background: 'linear-gradient(#b5dceb, #c8d9b0)', borderRadius: 12, margin: '12px 0', overflow: 'hidden' }}>
        <CarPreview color={selected} />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '14px 0' }}>
        {colors.map(([value, en, arabic]) => (
          <button key={value} type="button" title={ar ? arabic : en} aria-label={ar ? arabic : en}
            aria-pressed={selected.toLowerCase() === value}
            onClick={() => choose(value)}
            style={{ width: 34, height: 34, borderRadius: '50%', background: value, border: '2px solid #82948a88', display: 'grid', placeItems: 'center', cursor: 'pointer', color: ['#e6e9ed', '#e9a11b'].includes(value) ? '#202820' : '#fff' }}>
            {selected.toLowerCase() === value && <Check size={18} />}
          </button>
        ))}
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
        {ar ? 'لون مخصص' : 'Custom color'}
        <input type="color" value={selected} onChange={(event) => choose(event.target.value)}
          style={{ width: 38, height: 30, padding: 0, cursor: 'pointer' }} />
      </label>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, gap: 8 }}>
        <button type="button" onClick={() => choose(DEFAULT_CAR_COLOR)}
          style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'transparent', color: 'inherit', border: 0, cursor: 'pointer' }}>
          <RotateCcw size={15} />{ar ? 'اللون الافتراضي' : 'Reset'}
        </button>
        <button type="button" onClick={onClose} style={{ background: '#b9ec77', color: '#193e2a', border: 0, borderRadius: 9, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>{ar ? 'تم' : 'Done'}</button>
      </div>
    </dialog>
  );
}
