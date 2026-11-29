import { APERTURES } from './stops';
import type { LensId, SceneId } from './types';

export const CAMERA = {
  name: 'Canon EOS R10',
  sensor: '22,3 × 14,9 mm',
  crop: 1.6,
  cocMm: 0.019,
  isoMin: 100,
  isoMax: 32000,
} as const;

export interface Lens {
  id: LensId;
  short: string;
  name: string;
  focalMin: number;
  focalMax: number;
  /** Smallest opening, as an f-number (f/22 or f/32). */
  smallest: number;
  /** CIPA-style stabilization, stops. The R10 body has no IBIS. */
  isStops: number;
  widestAt: (focal: number) => number;
  minFocus: (focal: number) => number;
}

/**
 * Widest aperture the body reports, in third-stop steps.
 * RF-S 18-45: 18–21 f/4.5, 22–29 f/5, 30–36 f/5.6, 37–45 f/6.3.
 */
export function widestKit(focal: number): number {
  if (focal < 22) return 4.5;
  if (focal < 30) return 5;
  if (focal < 37) return 5.6;
  return 6.3;
}

/**
 * RF 75-300: f/4 at 75 mm, f/4.5 around 100–135, f/5 around 150–200, f/5.6 by 240–300.
 */
export function widestTele(focal: number): number {
  if (focal < 90) return 4;
  if (focal < 140) return 4.5;
  if (focal < 230) return 5;
  return 5.6;
}

/** 0.20 m at 18 mm to 0.35 m at 45 mm. */
export function minFocusKit(focal: number): number {
  const clamped = Math.min(45, Math.max(18, focal));
  const t = (clamped - 18) / (45 - 18);
  return Math.round((0.2 + t * 0.15) * 100) / 100;
}

export const LENSES: Record<LensId, Lens> = {
  kit: {
    id: 'kit',
    short: 'RF-S 18-45',
    name: 'RF-S 18-45mm f/4.5-6.3 IS STM',
    focalMin: 18,
    focalMax: 45,
    smallest: 22,
    isStops: 4,
    widestAt: widestKit,
    minFocus: minFocusKit,
  },
  tele: {
    id: 'tele',
    short: 'RF 75-300',
    name: 'RF 75-300mm f/4-5.6',
    focalMin: 75,
    focalMax: 300,
    smallest: 32,
    isStops: 0,
    widestAt: widestTele,
    minFocus: () => 1.5,
  },
};

export function lensById(id: LensId): Lens {
  return LENSES[id];
}

export function aperturesFor(lens: Lens, focal: number): number[] {
  const wide = lens.widestAt(focal);
  return APERTURES.filter((aperture) => aperture + 1e-6 >= wide && aperture <= lens.smallest + 1e-6);
}

export function clampAperture(lens: Lens, focal: number, aperture: number): number {
  const allowed = aperturesFor(lens, focal);
  let best = allowed[0];
  let bestScore = Infinity;
  const target = Math.max(aperture, 0.1);
  for (const value of allowed) {
    const score = Math.abs(Math.log(value) - Math.log(target));
    if (score < bestScore) {
      best = value;
      bestScore = score;
    }
  }
  return best;
}

export interface SceneLight {
  id: SceneId;
  label: string;
  short: string;
  /** Scene luminance as EV at ISO 100. */
  ev: number;
}

export const SCENES: readonly SceneLight[] = [
  { id: 'sol', label: 'Sol fuerte', short: 'Sol', ev: 15 },
  { id: 'nublado', label: 'Nublado', short: 'Nublado', ev: 13 },
  { id: 'sombra', label: 'Sombra', short: 'Sombra', ev: 12 },
  { id: 'atardecer', label: 'Atardecer', short: 'Atardecer', ev: 10 },
  { id: 'interior', label: 'Interior', short: 'Interior', ev: 7 },
  { id: 'noche', label: 'Noche', short: 'Noche', ev: -4.5 },
];

export function sceneById(id: SceneId): SceneLight {
  return SCENES.find((scene) => scene.id === id) ?? SCENES[0];
}
