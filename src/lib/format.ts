export function formatShutter(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds >= 0.3 - 1e-4) {
    const rounded = Math.round(seconds * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
    return `${text}″`;
  }
  return `1/${Math.round(1 / seconds)}`;
}

export function formatAperture(n: number): string {
  const text = Number.isInteger(n) ? String(n) : String(n);
  return `f/${text}`;
}

export function formatIso(iso: number): string {
  return String(Math.round(iso));
}

export function formatMeters(m: number): string {
  if (!Number.isFinite(m)) return '∞';
  if (m < 1) return `${Math.round(m * 100)} cm`;
  if (m < 10) return `${trim(m, 2)} m`;
  if (m < 100) return `${trim(m, 1)} m`;
  return `${Math.round(m)} m`;
}

export function formatEquiv(focalMm: number): string {
  const eq = focalMm * 1.6;
  const text = Number.isInteger(eq) ? eq.toFixed(0) : trim(eq, 1);
  return `${text} mm`;
}

export function formatMeter(stops: number): string {
  const rounded = Math.round(stops * 10) / 10;
  if (Math.abs(rounded) < 0.05) return '0,0';
  const abs = Math.abs(rounded).toFixed(1).replace('.', ',');
  return `${rounded > 0 ? '+' : '−'}${abs}`;
}

function trim(value: number, digits: number): string {
  let text = value.toFixed(digits);
  if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');
  return text.replace('.', ',');
}
