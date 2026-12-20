import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { DEFAULT_CAR_COLOR } from './carColor';
import { TrackRush } from './TrackRush';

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
      style={{ width: 'min(92vw, 440px)', maxHeight: '90vh', overflow: 'auto', border: '1px solid #82948a66', borderRadius: 18, padding: 18, color: 'inherit', background: 'var(--surface, #e8f0e8)' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h2 id="car-color-title" style={{ fontSize: 20, margin: 0 }}>{ar ? 'لون العربية' : 'Car color'}</h2>
        <button type="button" onClick={onClose} aria-label={ar ? 'إغلاق' : 'Close'} style={{ border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 6 }}><X size={20} /></button>
      </div>
      <div style={{ background: 'linear-gradient(#b5dceb, #c8d9b0)', borderRadius: 14, margin: '12px 0', overflow: 'hidden', aspectRatio: '480 / 250', border: '1px solid #82948a55' }}>
        <TrackRush ar={ar} onExit={() => {}} preview carPreviewColor={selected} />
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
