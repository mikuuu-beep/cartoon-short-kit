// Helpers determinísticos de movimiento (Lemo-Opuscar) para shorts 9:16.
// Todas las funciones dependen solo de sus argumentos: mismo frame -> mismo valor.

/** Limita x al intervalo [0, 1]. */
export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

/**
 * Escala de aparición con "pop" y ligero overshoot.
 * Fórmula: 1 - exp(-k*s) * cos(omega*s), con s = max(0, t - start).
 * Entrada: t y start en segundos. Devuelve ~1 (con rebote > 1) tras asentarse.
 */
export function popScale(
  t: number,
  start: number,
  k = 6.5,
  omega = 13
): number {
  const s = Math.max(0, t - start);
  return 1 - Math.exp(-k * s) * Math.cos(omega * s);
}

/**
 * Subida con ease cúbico hacia fuera + seno amortiguado (rebote suave).
 * 0 antes de start; 1 al completar `duration` (segundos) y después.
 */
export function riseBounce(t: number, start: number, duration = 0.55): number {
  const s = t - start;
  if (s <= 0) return 0;
  const dur = Math.max(duration, 1e-4);
  const x = Math.min(1, s / dur);
  const ease = 1 - Math.pow(1 - x, 3);
  const wobble =
    0.14 * Math.sin(x * Math.PI * 2) * Math.exp(-3 * x) * (1 - x);
  return ease + wobble;
}

export type Scale3 = [number, number, number];

/**
 * Squash-and-stretch al aterrizar, conservando volumen (sx * sy * sz = 1).
 * Justo en landTime (segundos) comprime en Y a 1 - amount y rebota amortiguado.
 * Devuelve [sx, sy, sz] listo para `scale` en R3F/Three.
 */
export function squashOnLand(
  t: number,
  landTime: number,
  amount = 0.22
): Scale3 {
  const s = t - landTime;
  if (s <= 0) return [1, 1, 1];
  const decay = Math.exp(-6 * s);
  const sy = Math.max(0.2, 1 - amount * decay * Math.cos(14 * s));
  const lateral = 1 / Math.sqrt(sy); // volumen constante: lateral^2 * sy = 1
  return [lateral, sy, lateral];
}
