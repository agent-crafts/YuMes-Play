import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_CAR_COLOR } from './carColor';
import { TrackRush } from './TrackRush';
import { ColorPickerDialog } from '../../components/ColorPickerDialog';
import { ColorSwatches } from '../../components/ColorSwatches';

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
  const [selected, setSelected] = useState(color);
  const choose = (value: string) => {
    setSelected(value);
    onChange(value);
  };
  return (
    <ColorPickerDialog title={ar ? 'لون العربية' : 'Car color'} closeLabel={ar ? 'إغلاق' : 'Close'}
      onClose={onClose} dir={ar ? 'rtl' : 'ltr'}>
      <div style={{ background: 'linear-gradient(#b5dceb, #c8d9b0)', borderRadius: 14, margin: '12px 0', overflow: 'hidden', aspectRatio: '480 / 250', border: '1px solid #82948a55' }}>
        <TrackRush ar={ar} onExit={() => {}} preview carPreviewColor={selected} />
      </div>
      <ColorSwatches value={selected} onChange={choose}
        colors={colors.map(([value, en, arabic]) => ({ value, label: ar ? arabic : en }))} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, gap: 8 }}>
        <button type="button" onClick={() => choose(DEFAULT_CAR_COLOR)}
          style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'transparent', color: 'inherit', border: 0, cursor: 'pointer' }}>
          <RotateCcw size={15} />{ar ? 'اللون الافتراضي' : 'Reset'}
        </button>
        <button type="button" onClick={onClose} style={{ background: '#b9ec77', color: '#193e2a', border: 0, borderRadius: 9, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>{ar ? 'تم' : 'Done'}</button>
      </div>
    </ColorPickerDialog>
  );
}
