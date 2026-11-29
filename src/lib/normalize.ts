import { aperturesFor, clampAperture, lensById, sceneById } from './gear';
import { clampIso, snapIso, snapShutter } from './stops';
import { MODES, MOTIFS, type LensId, type Mode, type Motif, type SceneId, type Settings } from './types';

export function normalize(input: Settings): Settings {
  const lensId: LensId = input.lensId === 'tele' ? 'tele' : 'kit';
  const lens = lensById(lensId);
  const focal = clamp(Math.round(Number.isFinite(input.focal) ? input.focal : lens.focalMin), lens.focalMin, lens.focalMax);
  const aperture = clampAperture(lens, focal, Number.isFinite(input.aperture) ? input.aperture : lens.widestAt(focal));
  const mfd = lens.minFocus(focal);
  let distance: number | null = null;
  if (typeof input.distance === 'number' && Number.isFinite(input.distance) && input.distance > 0) {
    distance = input.distance < mfd ? mfd : input.distance;
  }
  const mode: Mode = MODES.includes(input.mode) ? input.mode : 'Av';
  const scene: SceneId = sceneById(input.scene).id;
  const motif: Motif = MOTIFS.includes(input.motif) ? input.motif : 'viaje';
  const shutter = snapShutter(Number.isFinite(input.shutter) && input.shutter > 0 ? input.shutter : 1 / 125);
  const iso = snapIso(Number.isFinite(input.iso) ? input.iso : 100);
  const isoMax = clampIso(Number.isFinite(input.isoMax) ? input.isoMax : 6400, 32000);
  return {
    mode,
    lensId,
    focal,
    aperture,
    shutter,
    iso,
    isoAuto: Boolean(input.isoAuto),
    apertureAuto: Boolean(input.apertureAuto),
    shutterAuto: Boolean(input.shutterAuto),
    isoMax,
    distance,
    scene,
    motif,
    presetId: typeof input.presetId === 'string' ? input.presetId : null,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function aperturesNow(settings: Settings): number[] {
  const lens = lensById(settings.lensId);
  return aperturesFor(lens, settings.focal);
}
