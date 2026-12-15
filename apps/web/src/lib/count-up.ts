/** Expo-out easing (the `--ease-expo` curve's feel) for count-up numbers. */
export function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/** The value to show `elapsed` ms into a count from 0 to `target` over `duration` ms. */
export function countUpValue(target: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) return target;
  const progress = easeOutExpo(Math.max(0, elapsed) / duration);
  return Math.round(target * progress);
}
