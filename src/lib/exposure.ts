import { formatShutter } from './format';
import { clampIso, ISOS, SHUTTERS, slowestSafeShutter, snapShutter } from './stops';
import type { Motif, SceneId } from './types';

export interface ExposureLook {
  b: number;
  c: number;
  sat: number;
  veil: number;
  clip: number;
  shade: number;
}

export interface Warning {
  level: 'bad' | 'info' | 'good';
  text: string;
}

export function cameraEv(aperture: number, shutter: number, iso: number): number {
  return Math.log2((aperture * aperture) / shutter) - Math.log2(iso / 100);
}

/** Positive = overexposed, negative = underexposed, in stops. */
export function meterStops(sceneEv: number, aperture: number, shutter: number, iso: number): number {
  return sceneEv - cameraEv(aperture, shutter, iso);
}

/** Slowest hand-holdable shutter. IS multiplies the time by 2^stops. */
export function handholdLimit(focalMm: number, isStops: number): number {
  const base = 1 / (focalMm * 1.6);
  return isStops > 0 ? base * 2 ** isStops : base;
}

export function exposureLook(meter: number): ExposureLook {
  const m = Math.max(-5, Math.min(5, meter));
  if (m >= 0) {
    return {
      b: 1 + m * 0.36,
      c: 1 + m * 0.16,
      sat: Math.max(0.25, 1 - m * 0.14),
      veil: Math.min(0.78, Math.max(0, (m - 0.55) / 3)),
      clip: Math.min(0.9, Math.max(0, (m - 0.25) / 2.4)),
      shade: 0,
    };
  }
  const under = -m;
  return {
    b: 2 ** (-under * 0.8),
    c: 1 + under * 0.05,
    sat: Math.max(0.4, 1 - under * 0.08),
    veil: 0,
    clip: 0,
    shade: Math.min(0.5, under / 7),
  };
}

export interface SolveInput {
  aperture: number;
  focal: number;
  isStops: number;
  sceneEv: number;
  isoMax: number;
  /** When set, Auto ISO is off and only this ISO is used. */
  isoFixed?: number;
}

/**
 * Av + Auto ISO. Prefers a correct meter, then a shutter at or faster than
 * the hand-hold limit when that costs under about a third of a stop, then a
 * lower ISO. Never goes past the ISO cap.
 */
export function solveAv(input: SolveInput): { shutter: number; iso: number } {
  const isos = isoChoices(input);
  const safe = handholdLimit(input.focal, input.isStops);
  let best = { shutter: timeFor(input, isos[0] ?? 100), iso: isos[0] ?? 100, score: Infinity };
  for (const iso of isos) {
    const shutter = timeFor(input, iso);
    const error = Math.abs(meterStops(input.sceneEv, input.aperture, shutter, iso));
    // Under a tenth of a stop is invisible, so it should not spend ISO.
    const visible = error < 0.1 ? 0 : error;
    const slow = shutter > safe * 1.03 ? 1 : 0;
    const score = visible * 10 + slow * 3 + Math.log2(iso / 100) * 0.05;
    if (score < best.score) best = { shutter, iso, score };
  }
  return { shutter: best.shutter, iso: best.iso };
}

function isoChoices(input: { isoMax: number; isoFixed?: number }): number[] {
  if (input.isoFixed != null) return [clampIso(input.isoFixed, input.isoFixed)];
  const cap = clampIso(input.isoMax, input.isoMax);
  return ISOS.filter((iso) => iso <= cap + 1e-6);
}

/** Tv: the shutter stays, aperture and (unless fixed) ISO move to meet the light. */
export function solveTv(input: {
  shutter: number;
  sceneEv: number;
  isoMax: number;
  apertures: readonly number[];
  isoFixed?: number;
}): { aperture: number; iso: number } {
  const isos = isoChoices(input);
  let best = { aperture: input.apertures[0] ?? 8, iso: isos[0] ?? 100, score: Infinity };
  for (const iso of isos) {
    const ideal = Math.sqrt(input.shutter * 2 ** input.sceneEv * (iso / 100));
    const aperture = nearestAperture(input.apertures, ideal);
    const error = Math.abs(meterStops(input.sceneEv, aperture, input.shutter, iso));
    const visible = error < 0.1 ? 0 : error;
    const score = visible * 10 + Math.log2(iso / 100) * 0.05;
    if (score < best.score) best = { aperture, iso, score };
  }
  return { aperture: best.aperture, iso: best.iso };
}

/**
 * P and A+, and Fv when abertura and velocidad are both Auto.
 * `freeze` (A+) spends a little ISO to stay at 1/250 or faster.
 */
export function solveProgram(input: {
  focal: number;
  isStops: number;
  sceneEv: number;
  isoMax: number;
  apertures: readonly number[];
  isoFixed?: number;
  bias: 'balanced' | 'freeze';
}): { aperture: number; shutter: number; iso: number } {
  const isos = isoChoices(input);
  const safe = handholdLimit(input.focal, input.isStops);
  const fastest = SHUTTERS[SHUTTERS.length - 1];
  const slowest = SHUTTERS[0];
  let best = {
    aperture: input.apertures[0] ?? 8,
    shutter: 1 / 125,
    iso: isos[0] ?? 100,
    score: Infinity,
  };
  for (const iso of isos) {
    for (const aperture of input.apertures) {
      const ideal = ((aperture * aperture) / 2 ** input.sceneEv) * (100 / iso);
      const shutter = snapShutter(Math.min(slowest, Math.max(fastest, ideal)));
      const error = Math.abs(meterStops(input.sceneEv, aperture, shutter, iso));
      const visible = error < 0.1 ? 0 : error;
      const slow = shutter > safe * 1.03 ? 1 : 0;
      const motion = input.bias === 'freeze' && shutter > 1 / 250 ? 1 : 0;
      const fromSweet = Math.abs(Math.log2(aperture / 8));
      const score = visible * 10 + slow * 3 + motion * 1.5 + fromSweet * 0.35 + Math.log2(iso / 100) * 0.05;
      if (score < best.score) best = { aperture, shutter, iso, score };
    }
  }
  return { aperture: best.aperture, shutter: best.shutter, iso: best.iso };
}

function nearestAperture(apertures: readonly number[], ideal: number): number {
  let best = apertures[0] ?? 8;
  let bestScore = Infinity;
  const target = Math.max(ideal, 0.1);
  for (const aperture of apertures) {
    const score = Math.abs(Math.log(aperture) - Math.log(target));
    if (score < bestScore) {
      best = aperture;
      bestScore = score;
    }
  }
  return best;
}

export function solveManualAutoIso(
  aperture: number,
  shutter: number,
  sceneEv: number,
  isoMax: number,
): number {
  const ideal = 100 * 2 ** (Math.log2((aperture * aperture) / shutter) - sceneEv);
  return clampIso(ideal, isoMax);
}

function timeFor(input: SolveInput, iso: number): number {
  const ideal = ((input.aperture * input.aperture) / 2 ** input.sceneEv) * (100 / iso);
  const fastest = SHUTTERS[SHUTTERS.length - 1];
  const slowest = SHUTTERS[0];
  return snapShutter(Math.min(slowest, Math.max(fastest, ideal)));
}

export function collectWarnings(input: {
  focal: number;
  shutter: number;
  aperture: number;
  isStops: number;
  scene: SceneId;
  motif: Motif;
  meter: number;
  iso: number;
  isoMax: number;
  isoIsAuto: boolean;
}): Warning[] {
  const bad: Warning[] = [];
  const good: Warning[] = [];
  const info: Warning[] = [];
  const base = handholdLimit(input.focal, 0);
  const compensated = handholdLimit(input.focal, input.isStops);

  if (input.shutter > compensated * 1.05) {
    const limit = formatShutter(slowestSafeShutter(compensated));
    if (input.shutter >= 1) {
      const extra =
        input.isStops > 0 ? ` Ni con el IS (límite ${limit}).` : ` A pulso el límite es ${limit}.`;
      bad.push({ level: 'bad', text: `Trepidación: ${formatShutter(input.shutter)} pide trípode.${extra}` });
    } else {
      const who = input.isStops > 0 ? 'incluso con el IS' : `para ${input.focal} mm`;
      bad.push({
        level: 'bad',
        text: `Trepidación: ${formatShutter(input.shutter)} es lenta ${who}. Mejor ${limit} o más rápida.`,
      });
    }
  } else if (input.isStops > 0 && input.shutter > base * 1.05) {
    good.push({
      level: 'good',
      text: `IS: el 18-45 cubre ${formatShutter(input.shutter)} (sin él, límite ${formatShutter(slowestSafeShutter(base))}).`,
    });
  }

  const motion = motionWarning(input);
  if (motion?.level === 'bad') bad.push(motion);
  else if (motion) info.push(motion);

  const fastest = SHUTTERS[SHUTTERS.length - 1];
  const slowest = SHUTTERS[0];
  if (input.shutter >= slowest * 0.98 && input.meter < -0.7) {
    bad.push({ level: 'bad', text: 'A 30″ sigue faltando luz. Abre o sube el tope ISO.' });
  } else if (input.shutter <= fastest * 1.05 && input.meter > 0.7) {
    bad.push({ level: 'bad', text: 'En la velocidad máxima sigue sobrando luz. Cierra el diafragma.' });
  } else if (
    input.isoIsAuto &&
    input.iso >= input.isoMax - 1e-6 &&
    input.meter < -0.7 &&
    input.shutter < 20
  ) {
    bad.push({ level: 'bad', text: `ISO al tope ${input.isoMax} y el fotómetro sigue corto.` });
  }

  if (input.shutter < 1 / 4000 - 1e-8) {
    info.push({ level: 'info', text: 'Electrónico: pasa de 1/4000. Actívalo en la R10.' });
  }
  if (input.aperture >= 16) {
    const label = Number.isInteger(input.aperture) ? String(input.aperture) : String(input.aperture);
    info.push({ level: 'info', text: `Difracción: a f/${label} el R10 pierde detalle fino.` });
  }

  const picked: Warning[] = [...bad];
  if (picked.length < 3 && good.length) picked.push(good[0]);
  if (picked.length < 3 && info.length) picked.push(info[0]);
  return picked.slice(0, 3);
}

function motionWarning(input: { shutter: number; focal: number; scene: SceneId; motif: Motif }): Warning | null {
  if (input.scene === 'noche' && input.shutter >= 1) {
    const limit = 500 / (input.focal * 1.6);
    if (input.shutter > limit * 1.08) {
      return {
        level: 'bad',
        text: `Estrellas: pasas la regla 500 (máx. ~${Math.round(limit)}″). Habrá trazas.`,
      };
    }
    return null;
  }
  const cares =
    input.motif === 'retrato' ||
    input.motif === 'calle' ||
    input.motif === 'motor' ||
    input.motif === 'interior' ||
    input.motif === 'estrellas';
  if (!cares && input.shutter <= 1 / 30) return null;
  if (input.shutter > 1 / 30) {
    return { level: 'bad', text: 'Movimiento: casi todo lo que se mueva saldrá borroso.' };
  }
  if (!cares) return null;
  if (input.shutter > 1 / 125) {
    return { level: 'bad', text: 'Movimiento: alguien al paso puede salir movido.' };
  }
  if (input.shutter > 1 / 1000 && (input.motif === 'motor' || input.motif === 'calle')) {
    return {
      level: input.motif === 'motor' ? 'bad' : 'info',
      text: 'Movimiento: un sujeto rápido puede salir borroso.',
    };
  }
  return null;
}
