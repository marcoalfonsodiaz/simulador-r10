import { exposureFlags } from './dials';
import { lensById, sceneById, aperturesFor, type Lens } from './gear';
import { collectWarnings, exposureLook, meterStops, solveAv, solveManualAutoIso, solveProgram, solveTv } from './exposure';
import { depthOfField } from './optics';
import { PRESETS, presetById, type Preset } from './presets';
import type { Settings } from './types';
import { blurLayers } from './visual';
import type { ExposureLook, Warning } from './exposure';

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
  apertureIsAuto: boolean;
  shutterIsAuto: boolean;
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
  const flags = exposureFlags(clean);
  const apertures = aperturesFor(lens, clean.focal);
  let aperture = clean.aperture;
  let shutter = clean.shutter;
  let iso = clean.iso;
  if (flags.apertureAuto && flags.shutterAuto) {
    const solved = solveProgram({
      focal: clean.focal,
      isStops: lens.isStops,
      sceneEv: scene.ev,
      isoMax: clean.isoMax,
      apertures,
      isoFixed: flags.isoAuto ? undefined : clean.iso,
      bias: clean.mode === 'A+' ? 'freeze' : 'balanced',
    });
    aperture = solved.aperture;
    shutter = solved.shutter;
    iso = solved.iso;
  } else if (flags.apertureAuto) {
    const solved = solveTv({
      shutter: clean.shutter,
      sceneEv: scene.ev,
      isoMax: clean.isoMax,
      apertures,
      isoFixed: flags.isoAuto ? undefined : clean.iso,
    });
    aperture = solved.aperture;
    iso = solved.iso;
  } else if (flags.shutterAuto) {
    const solved = solveAv({
      aperture: clean.aperture,
      focal: clean.focal,
      isStops: lens.isStops,
      sceneEv: scene.ev,
      isoMax: clean.isoMax,
      isoFixed: flags.isoAuto ? undefined : clean.iso,
    });
    shutter = solved.shutter;
    iso = solved.iso;
  } else if (flags.isoAuto) {
    iso = solveManualAutoIso(clean.aperture, clean.shutter, scene.ev, clean.isoMax);
  }
  const focus = clean.distance == null ? Infinity : clean.distance;
  const dof = depthOfField(clean.focal, aperture, focus);
  const meter = meterStops(scene.ev, aperture, shutter, iso);
  return {
    settings: clean,
    lens,
    widest: lens.widestAt(clean.focal),
    smallest: lens.smallest,
    mfd: lens.minFocus(clean.focal),
    focal: clean.focal,
    aperture,
    shutter,
    iso,
    isoIsAuto: flags.isoAuto,
    apertureIsAuto: flags.apertureAuto,
    shutterIsAuto: flags.shutterAuto,
    distance: clean.distance,
    near: dof.near,
    far: dof.far,
    total: dof.total,
    hyperfocal: dof.hyperfocal,
    equivalent: clean.focal * 1.6,
    meter,
    look: exposureLook(meter),
    blur: blurLayers(clean.focal, aperture, focus, clean.motif, clean.scene),
    warnings: collectWarnings({
      focal: clean.focal,
      shutter,
      aperture,
      isStops: lens.isStops,
      scene: clean.scene,
      motif: clean.motif,
      meter,
      iso,
      isoMax: clean.isoMax,
      isoIsAuto: flags.isoAuto,
    }),
    preset: presetById(clean.presetId),
    apertures,
    sceneLabel: scene.label,
    sceneEv: scene.ev,
  };
}
