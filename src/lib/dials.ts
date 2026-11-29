import type { Mode, Settings } from './types';

export interface DialMode {
  id: Mode;
  label: string;
  note: string;
}

/** Order matches the R10 stills dial: A+, Fv, P, Tv, Av, M, then the two custom slots. */
export const DIALS: readonly DialMode[] = [
  { id: 'A+', label: 'A+', note: 'A+ elige abertura, velocidad e ISO según la luz.' },
  { id: 'Fv', label: 'Fv', note: 'Fv: cada valor puede ir en Auto o fijo.' },
  { id: 'P', label: 'P', note: 'P elige la pareja abertura y velocidad.' },
  { id: 'Tv', label: 'Tv', note: 'Tv mantiene tu velocidad y calcula la abertura.' },
  { id: 'Av', label: 'Av', note: 'Av mantiene tu abertura y calcula la velocidad.' },
  { id: 'M', label: 'M', note: 'M: abertura, velocidad e ISO a mano.' },
  { id: 'C1', label: 'C1', note: 'C1 · AI Servo · ráfaga H+ · C-RAW+L' },
  { id: 'C2', label: 'C2', note: 'C2 · WB fijo · One-Shot · JPG L' },
];

export function dialById(id: string): DialMode | null {
  return DIALS.find((dial) => dial.id === id) ?? null;
}

/** Which of the three exposure values the dial leaves on Auto. */
export function exposureFlags(settings: Pick<Settings, 'mode' | 'apertureAuto' | 'shutterAuto' | 'isoAuto'>): {
  apertureAuto: boolean;
  shutterAuto: boolean;
  isoAuto: boolean;
} {
  switch (settings.mode) {
    case 'A+':
    case 'P':
      return { apertureAuto: true, shutterAuto: true, isoAuto: true };
    case 'Tv':
      return { apertureAuto: true, shutterAuto: false, isoAuto: true };
    case 'Av':
      return { apertureAuto: false, shutterAuto: true, isoAuto: true };
    case 'Fv':
      return {
        apertureAuto: settings.apertureAuto,
        shutterAuto: settings.shutterAuto,
        isoAuto: settings.isoAuto,
      };
    default:
      return { apertureAuto: false, shutterAuto: false, isoAuto: settings.isoAuto };
  }
}
