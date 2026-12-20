import { Check } from 'lucide-react';

export function ColorSwatches({ colors, value, onChange }: {
  colors: { value: string; label: string }[]; value: string; onChange: (value: string) => void;
}) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '14px 0' }}>
    {colors.map(color => <button key={color.value} type="button" title={color.label}
      aria-label={color.label} aria-pressed={value.toLowerCase() === color.value.toLowerCase()}
      onClick={() => onChange(color.value)} style={{
        width: 34, height: 34, borderRadius: '50%', background: color.value,
        border: '2px solid #82948a88', display: 'grid', placeItems: 'center', cursor: 'pointer',
        color: ['#e6e9ed', '#e9a11b'].includes(color.value.toLowerCase()) ? '#202820' : '#fff',
      }}>
      {value.toLowerCase() === color.value.toLowerCase() && <Check size={18} />}
    </button>)}
  </div>;
}
