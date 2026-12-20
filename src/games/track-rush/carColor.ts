export const DEFAULT_CAR_COLOR = '#0c61d4';
const STORAGE_KEY = 'rush-car-color';

export function readCarColor(): string {
  try {
    const color = localStorage.getItem(STORAGE_KEY);
    return color && /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_CAR_COLOR;
  } catch {
    return DEFAULT_CAR_COLOR;
  }
}

export function saveCarColor(color: string): void {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  try {
    localStorage.setItem(STORAGE_KEY, color);
  } catch {
    // The game remains usable when storage is unavailable.
  }
}

export function carColorRgb(color: string): [number, number, number] {
  const value = parseInt(color.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
