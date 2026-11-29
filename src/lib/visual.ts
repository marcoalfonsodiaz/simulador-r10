import { circleOfConfusionMm } from './optics';
import type { Motif, SceneId } from './types';

export function layerPlan(motif: Motif, scene: SceneId): { far: number; mid: number; fg: number } {
  if (scene === 'interior') return { far: 40, mid: 4, fg: 0.6 };
  switch (motif) {
    case 'retrato':
      return { far: 16, mid: 5.5, fg: 0.45 };
    case 'calle':
      return { far: 50, mid: 9, fg: 0.85 };
    case 'viaje':
      return { far: 800, mid: 18, fg: 1.4 };
    case 'motor':
      return { far: 180, mid: 45, fg: 5 };
    case 'objeto':
      return { far: 30, mid: 4.5, fg: 0.45 };
    case 'estrellas':
      return { far: 5000, mid: 40, fg: 3 };
    case 'interior':
      return { far: 40, mid: 4, fg: 0.6 };
  }
}

/** Gaussian stdDeviation in viewBox units. Zero while the blur circle is acceptable. */
export function blurSigma(cocMm: number): number {
  const x = cocMm / 0.019;
  if (x <= 1) return 0;
  return Math.min(18, (x - 1) ** 0.62 * 1.35);
}

export function blurLayers(
  focal: number,
  aperture: number,
  focusM: number,
  motif: Motif,
  scene: SceneId,
): { far: number; mid: number; fg: number } {
  const plan = layerPlan(motif, scene);
  const at = (distance: number) => blurSigma(circleOfConfusionMm(focal, aperture, focusM, distance));
  return { far: at(plan.far), mid: at(plan.mid), fg: at(plan.fg) };
}
