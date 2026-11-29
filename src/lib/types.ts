export type LensId = 'kit' | 'tele';
export type Mode = 'M' | 'Av';
export type SceneId = 'sol' | 'nublado' | 'sombra' | 'atardecer' | 'interior' | 'noche';
export type Motif =
  | 'retrato'
  | 'calle'
  | 'viaje'
  | 'motor'
  | 'objeto'
  | 'estrellas'
  | 'interior';

export interface Settings {
  mode: Mode;
  lensId: LensId;
  focal: number;
  aperture: number;
  /** Manual shutter, seconds. Av shows a computed speed and leaves this stored. */
  shutter: number;
  /** Manual ISO. Ignored while Auto ISO is active. */
  iso: number;
  isoAuto: boolean;
  isoMax: number;
  /** Focus distance in meters. null means infinity. */
  distance: number | null;
  scene: SceneId;
  motif: Motif;
  presetId: string | null;
}

export const MOTIFS: readonly Motif[] = [
  'retrato',
  'calle',
  'viaje',
  'motor',
  'objeto',
  'estrellas',
  'interior',
];
