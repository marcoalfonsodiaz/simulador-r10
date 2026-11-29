import { CAMERA } from './gear';

const COC = CAMERA.cocMm;

export interface DofResult {
  near: number;
  far: number;
  total: number;
  hyperfocal: number;
}

/** Hyperfocal distance in meters. H = f²/(N·c) + f. */
export function hyperfocalMeters(focalMm: number, aperture: number): number {
  const hMm = (focalMm * focalMm) / (aperture * COC) + focalMm;
  return hMm / 1000;
}

/**
 * Near/far limits in meters for a focus distance in meters.
 * Infinity focus (non-finite distance) is sharp from the hyperfocal out.
 */
export function depthOfField(focalMm: number, aperture: number, focusM: number): DofResult {
  const hyperfocal = hyperfocalMeters(focalMm, aperture);
  const f = focalMm / 1000;
  if (!Number.isFinite(focusM)) {
    return { near: hyperfocal, far: Infinity, total: Infinity, hyperfocal };
  }
  const focus = Math.max(focusM, f + 0.0001);
  const near = (focus * (hyperfocal - f)) / (hyperfocal + focus - 2 * f);
  if (focus >= hyperfocal) {
    return { near, far: Infinity, total: Infinity, hyperfocal };
  }
  const far = (focus * (hyperfocal - f)) / (hyperfocal - focus);
  return { near, far, total: Math.max(0, far - near), hyperfocal };
}

/** Blur-circle diameter in millimeters at `distanceM` when focused at `focusM`. */
export function circleOfConfusionMm(
  focalMm: number,
  aperture: number,
  focusM: number,
  distanceM: number,
): number {
  const f = focalMm;
  const distance = distanceM * 1000;
  if (distance <= f) return 0;
  if (!Number.isFinite(focusM)) {
    return (f * f) / (aperture * distance);
  }
  const focus = focusM * 1000;
  if (focus <= f || Math.abs(focus - distance) < 0.5) return 0;
  return (f * f * Math.abs(focus - distance)) / (aperture * distance * (focus - f));
}
