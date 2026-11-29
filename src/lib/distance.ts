import { formatMeters } from './format';

const SLIDER_MAX = 1000;
const INFINITY_AT = 985;

export function distanceToSlider(distance: number | null, mfd: number): number {
  if (distance == null || !Number.isFinite(distance)) return SLIDER_MAX;
  const max = 1000;
  const near = Math.min(mfd, max - 1);
  const clamped = Math.min(max, Math.max(near, distance));
  const u = Math.log(clamped / near) / Math.log(max / near);
  return Math.round(Math.min(1, Math.max(0, u)) * 970);
}

export function sliderToDistance(t: number, mfd: number): number | null {
  if (t >= INFINITY_AT) return null;
  const max = 1000;
  const near = Math.min(mfd, max - 1);
  const u = Math.min(1, Math.max(0, t / 970));
  const distance = Math.exp(Math.log(near) + u * Math.log(max / near));
  return softDistance(Math.min(max, Math.max(mfd, distance)));
}

function softDistance(distance: number): number {
  if (distance < 2) return Math.round(distance * 100) / 100;
  if (distance < 10) return Math.round(distance * 10) / 10;
  if (distance < 100) return Math.round(distance);
  return Math.round(distance / 5) * 5;
}

const MARKS = [0.3, 0.4, 0.5, 0.7, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 7, 10, 15, 20, 30, 40, 60, 80, 120, 200, 300, 500, 800];

export function stepDistance(current: number | null, dir: -1 | 1, mfd: number): number | null {
  const marks = MARKS.filter((mark) => mark >= mfd - 1e-6);
  if (dir > 0) {
    if (current == null) return null;
    return marks.find((mark) => mark > current + 1e-6) ?? null;
  }
  if (current == null) return marks[marks.length - 1] ?? mfd;
  const previous = [...marks].reverse().find((mark) => mark < current - 1e-6);
  return previous ?? mfd;
}

export function distanceEnds(mfd: number): { min: string; max: string } {
  return { min: formatMeters(mfd), max: '∞' };
}
