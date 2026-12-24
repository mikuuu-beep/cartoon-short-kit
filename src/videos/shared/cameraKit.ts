import * as THREE from "three";

export function shotCut(
  cam: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  from: [number, number, number],
  to: [number, number, number],
  lookFrom: [number, number, number],
  lookTo: [number, number, number],
  t: number
) {
  const c = Math.max(0, Math.min(1, t));
  const e = c * c * (3 - 2 * c);
  cam.position.set(
    THREE.MathUtils.lerp(from[0], to[0], e),
    THREE.MathUtils.lerp(from[1], to[1], e),
    THREE.MathUtils.lerp(from[2], to[2], e)
  );
  target.set(
    THREE.MathUtils.lerp(lookFrom[0], lookTo[0], e),
    THREE.MathUtils.lerp(lookFrom[1], lookTo[1], e),
    THREE.MathUtils.lerp(lookFrom[2], lookTo[2], e)
  );
}
