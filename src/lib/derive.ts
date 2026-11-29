import { lensById, sceneById } from './gear';
import { collectWarnings, exposureLook, meterStops, solveAv, solveManualAutoIso } from './exposure';
import { depthOfField } from './optics';
import { PRESETS, presetById, type Preset } from './presets';
import type { Settings } from './types';
import { blurLayers } from './visual';
import type { ExposureLook, Warning } from './exposure';
import type { Lens } from './gear';
import { aperturesFor } from './gear';

export interface Derived {
  settings: Settings;
  lens: Lens;
  widest: number;
  smallest: number;
  mfd: number;
  focal: number;
  aperture: number;
  shutter: number;
  iso: number;
  isoIsAuto: boolean;
  distance: number | null;
  near: number;
  far: number;
  total: number;
  hyperfocal: number;
  equivalent: number;
  meter: number;
  look: ExposureLook;
  blur: { far: number; mid: number; fg: number };
  warnings: Warning[];
  preset: Preset | null;
  apertures: number[];
  sceneLabel: string;
  sceneEv: number;
}

export function derive(settings: Settings): Derived {
  const clean: Settings = { ...settings };
  if (clean.presetId && !PRESETS.some((preset) => preset.id === clean.presetId)) clean.presetId = null;
  const lens = lensById(clean.lensId);
  const scene = sceneById(clean.scene);
  const isoIsAuto = clean.mode === 'Av' || clean.isoAuto;
  let shutter = clean.shutter;
  let iso = clean.iso;
  if (clean.mode === 'Av') {
    const solved = solveAv({
      aperture: clean.aperture,
      focal: clean.focal,
      isStops: lens.isStops,
      sceneEv: scene.ev,
      isoMax: clean.isoMax,
    });
    shutter = solved.shutter;
    iso = solved.iso;
  } else if (clean.isoAuto) {
    iso = solveManualAutoIso(clean.aperture, clean.shutter, scene.ev, clean.isoMax);
  }
  const focus = clean.distance == null ? Infinity : clean.distance;
  const dof = depthOfField(clean.focal, clean.aperture, focus);
  const meter = meterStops(scene.ev, clean.aperture, shutter, iso);
  return {
    settings: clean,
    lens,
    widest: lens.widestAt(clean.focal),
    smallest: lens.smallest,
    mfd: lens.minFocus(clean.focal),
    focal: clean.focal,
    aperture: clean.aperture,
    shutter,
    iso,
    isoIsAuto,
    distance: clean.distance,
    near: dof.near,
    far: dof.far,
    total: dof.total,
    hyperfocal: dof.hyperfocal,
    equivalent: clean.focal * 1.6,
    meter,
    look: exposureLook(meter),
    blur: blurLayers(clean.focal, clean.aperture, focus, clean.motif, clean.scene),
    warnings: collectWarnings({
      focal: clean.focal,
      shutter,
      aperture: clean.aperture,
      isStops: lens.isStops,
      scene: clean.scene,
      motif: clean.motif,
      meter,
      iso,
      isoMax: clean.isoMax,
      isoIsAuto,
    }),
    preset: presetById(clean.presetId),
    apertures: aperturesFor(lens, clean.focal),
    sceneLabel: scene.label,
    sceneEv: scene.ev,
  };
}
