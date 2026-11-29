import { depthOfField } from './optics';
import { normalize } from './normalize';
import type { Motif, Settings } from './types';

export interface Preset {
  id: string;
  label: string;
  title: string;
  motif: Motif;
  tips: readonly string[];
  settings: Settings;
  /** When set, focus distance is computed from the preset's focal length and aperture. */
  distanceMode?: 'hyperfocal' | 'infinity';
}

const base = {
  isoAuto: true,
  apertureAuto: false,
  shutterAuto: true,
  isoMax: 6400,
  presetId: null,
} satisfies Partial<Settings>;

export const PRESETS: readonly Preset[] = [
  {
    id: 'retrato',
    label: 'Retrato',
    title: 'Retrato',
    motif: 'retrato',
    tips: ['Deja varios metros de fondo para separarlo.', 'Ojos al punto AF y abre del todo.'],
    settings: {
      ...base,
      mode: 'Av',
      lensId: 'tele',
      focal: 85,
      aperture: 4,
      shutter: 1 / 250,
      iso: 100,
      distance: 2,
      scene: 'sombra',
      motif: 'retrato',
    },
  },
  {
    id: 'calle',
    label: 'Calle',
    title: 'Calle',
    motif: 'calle',
    tips: ['A f/8 y 3 m la zona nítida es ancha.', 'En sol saldrá cerca de 1/500: congela el paso.'],
    settings: {
      ...base,
      mode: 'Av',
      lensId: 'kit',
      focal: 24,
      aperture: 8,
      shutter: 1 / 500,
      iso: 100,
      distance: 3,
      scene: 'sol',
      motif: 'calle',
    },
  },
  {
    id: 'viaje',
    label: 'Viaje',
    title: 'Viaje / paisaje',
    motif: 'viaje',
    tips: ['Toca Hiperfocal: nítido desde ~1 m hasta ∞.', 'f/8 rinde más que cerrar a f/22.'],
    distanceMode: 'hyperfocal',
    settings: {
      ...base,
      mode: 'Av',
      lensId: 'kit',
      focal: 18,
      aperture: 8,
      shutter: 1 / 500,
      iso: 100,
      distance: 2,
      scene: 'sol',
      motif: 'viaje',
    },
  },
  {
    id: 'motor',
    label: 'Motor',
    title: 'Motor / acción',
    motif: 'motor',
    tips: ['C1: 1/1000, f/5.6, ISO Auto tope 6400.', 'Parte de 200 mm; a 300 mm la máxima es f/5.6.'],
    settings: {
      ...base,
      mode: 'M',
      lensId: 'tele',
      focal: 200,
      aperture: 5.6,
      shutter: 1 / 1000,
      iso: 100,
      isoAuto: true,
      apertureAuto: false,
      shutterAuto: false,
      isoMax: 6400,
      distance: 25,
      scene: 'sol',
      motif: 'motor',
    },
  },
  {
    id: 'fotogrametria',
    label: 'Fotogrametría',
    title: 'Fotogrametría',
    motif: 'objeto',
    tips: ['C2: no cambies focal ni foco entre tomas.', 'En interior prueba ISO 400–800 y 1/60.'],
    settings: {
      ...base,
      mode: 'M',
      lensId: 'kit',
      focal: 45,
      aperture: 8,
      shutter: 1 / 125,
      iso: 100,
      isoAuto: false,
      distance: 3,
      scene: 'nublado',
      motif: 'objeto',
    },
  },
  {
    id: 'estrellas',
    label: 'Estrellas',
    title: 'Noche / estrellas',
    motif: 'estrellas',
    tips: ['Regla 500: unos 17 s a 18 mm, con trípode.', 'Enfoca a ∞ de día y no gires el anillo.'],
    distanceMode: 'infinity',
    settings: {
      ...base,
      mode: 'M',
      lensId: 'kit',
      focal: 18,
      aperture: 4.5,
      shutter: 15,
      iso: 3200,
      isoAuto: false,
      distance: null,
      scene: 'noche',
      motif: 'estrellas',
    },
  },
  {
    id: 'interior',
    label: 'Interior',
    title: 'Interior',
    motif: 'interior',
    tips: ['El IS aguanta; si hay gente no bajes de 1/60.', 'Si el fotómetro cae, sube ISO.'],
    settings: {
      ...base,
      mode: 'M',
      lensId: 'kit',
      focal: 18,
      aperture: 4.5,
      shutter: 1 / 60,
      iso: 1000,
      isoAuto: false,
      distance: 2.5,
      scene: 'interior',
      motif: 'interior',
    },
  },
];

export function presetById(id: string | null): Preset | null {
  if (!id) return null;
  return PRESETS.find((preset) => preset.id === id) ?? null;
}

export function customMode(which: 'C1' | 'C2'): Settings {
  if (which === 'C1') {
    const ready = presetSettings('motor');
    return { ...ready, mode: 'C1', apertureAuto: false, shutterAuto: false, isoAuto: true };
  }
  const ready = presetSettings('fotogrametria');
  return { ...ready, mode: 'C2', apertureAuto: false, shutterAuto: false, isoAuto: false };
}

export function presetSettings(id: string): Settings {
  const preset = presetById(id) ?? PRESETS[2];
  const ready = normalize({
    ...preset.settings,
    presetId: preset.id,
    motif: preset.motif,
    distance: preset.distanceMode === 'infinity' ? null : preset.settings.distance,
  });
  if (preset.distanceMode === 'hyperfocal') {
    ready.distance = depthOfField(ready.focal, ready.aperture, 10).hyperfocal;
  }
  return ready;
}
