/** Third-stop shutter speeds available on the R10, slow to fast. Seconds. */
export const SHUTTERS: readonly number[] = [
  30, 25, 20, 15, 13, 10, 8, 6, 5, 4, 3.2, 2.5, 2, 1.6, 1.3, 1, 0.8, 0.6, 0.5, 0.4, 0.3,
  1 / 4, 1 / 5, 1 / 6, 1 / 8, 1 / 10, 1 / 13, 1 / 15, 1 / 20, 1 / 25, 1 / 30, 1 / 40, 1 / 50,
  1 / 60, 1 / 80, 1 / 100, 1 / 125, 1 / 160, 1 / 200, 1 / 250, 1 / 320, 1 / 400, 1 / 500,
  1 / 640, 1 / 800, 1 / 1000, 1 / 1250, 1 / 1600, 1 / 2000, 1 / 2500, 1 / 3200, 1 / 4000,
  1 / 5000, 1 / 6400, 1 / 8000, 1 / 10000, 1 / 12800, 1 / 16000,
];

/** Native ISO range of the EOS R10, third stops. */
export const ISOS: readonly number[] = [
  100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000,
  5000, 6400, 8000, 10000, 12800, 16000, 20000, 25600, 32000,
];

/** Third-stop f-numbers that either zoom can land on. */
export const APERTURES: readonly number[] = [
  4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32,
];

/** Caps offered for Auto ISO. */
export const ISO_CAPS: readonly number[] = ISOS.filter((iso) => iso >= 200);

export function nearestLog(values: readonly number[], target: number): number {
  const safe = Math.max(target, 1e-12);
  let best = values[0];
  let bestScore = Infinity;
  for (const value of values) {
    const score = Math.abs(Math.log(value) - Math.log(safe));
    if (score < bestScore) {
      best = value;
      bestScore = score;
    }
  }
  return best;
}

export function nearestIndex(values: readonly number[], target: number): number {
  const picked = nearestLog(values, target);
  return Math.max(0, values.findIndex((value) => value === picked));
}

export function snapShutter(seconds: number): number {
  return nearestLog(SHUTTERS, seconds);
}

export function snapIso(value: number): number {
  return nearestLog(ISOS, value);
}

/** Slowest shutter that is still as fast as `limitSeconds` (or the fastest one). */
export function slowestSafeShutter(limitSeconds: number): number {
  for (const speed of SHUTTERS) {
    if (speed <= limitSeconds + 1e-9) return speed;
  }
  return SHUTTERS[SHUTTERS.length - 1];
}

export function clampIso(value: number, isoMax: number): number {
  const cap = nearestLog(ISOS, Math.min(Math.max(isoMax, ISOS[0]), ISOS[ISOS.length - 1]));
  const choices = ISOS.filter((iso) => iso <= cap + 1e-6);
  return nearestLog(choices, Math.min(value, cap));
}
