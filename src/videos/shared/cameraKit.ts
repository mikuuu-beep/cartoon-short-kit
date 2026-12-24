import * as THREE from "three";

/** Mantiene compatibilidad con cortes simples (from -> to) */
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

export type CameraStop = {
  /** Segundo exacto en que la cámara llega a este punto */
  t: number;
  /** Posición de la cámara [x, y, z] */
  p: [number, number, number];
  /** Punto al que mira [x, y, z] (usa y = 1.2 - 1.35 para dejar espacio a subtítulos) */
  look: [number, number, number];
  /** Campo de visión (68–72 es ideal para 9:16 con sensación cinematográfica) */
  fov?: number;
  /** Duración del vuelo hacia este punto en segundos (0 = corte seco) */
  move?: number;
  /** Empuje lento hacia el sujeto en m/s después de llegar (negativo = alejarse) */
  creep?: number;
  /** Inclinación lateral sutil en radianes (hasta ±0.03) */
  roll?: number;
  /** Punto intermedio para curvar la trayectoria alrededor de un personaje */
  via?: [number, number, number];
  /** Curva de aceleración */
  ease?: "soft" | "linear" | "back";
};

function applyEase(u: number, ease: CameraStop["ease"]): number {
  const c = Math.max(0, Math.min(1, u));
  if (ease === "linear") return c;
  if (ease === "back") {
    const s = 1.70158;
    return 1 + (s + 1) * Math.pow(c - 1, 3) + s * Math.pow(c - 1, 2);
  }
  // "soft" (smoothstep cúbico)
  return c * c * (3 - 2 * c);
}

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _dir = new THREE.Vector3();

function evalStopWithCreep(stop: CameraStop, timeSec: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  outPos.set(stop.p[0], stop.p[1], stop.p[2]);
  outLook.set(stop.look[0], stop.look[1], stop.look[2]);
  const creep = stop.creep ?? 0;
  if (creep !== 0 && timeSec > stop.t) {
    _dir.subVectors(outLook, outPos).normalize();
    outPos.addScaledVector(_dir, creep * (timeSec - stop.t));
  }
}

/**
 * Port de cameraPath() de cartoon-shorts:
 * Descansa/empuja (creep) y vuela al siguiente encuadre en `move` segundos,
 * opcionalmente curvando la ruta por `via` y aplicando `roll` sutil.
 */
export function evalCameraPath(
  stops: CameraStop[],
  timeSec: number,
  cam: THREE.PerspectiveCamera,
  target: THREE.Vector3
) {
  if (stops.length === 0) return;

  let activeIdx = 0;
  for (let i = 1; i < stops.length; i++) {
    const startMove = stops[i].t - (stops[i].move ?? 0);
    if (timeSec >= startMove) activeIdx = i;
    else break;
  }

  const curr = stops[activeIdx];
  const prev = activeIdx > 0 ? stops[activeIdx - 1] : curr;
  const moveDur = curr.move ?? 0;
  const moveStart = curr.t - moveDur;

  if (activeIdx === 0 || moveDur <= 0 || timeSec >= curr.t) {
    evalStopWithCreep(curr, timeSec, cam.position, target);
    cam.fov = curr.fov ?? 70;
    cam.updateProjectionMatrix();
    cam.lookAt(target);
    if (curr.roll) cam.rotation.z += curr.roll;
    return;
  }

  // En medio de un vuelo desde prev -> curr
  const u = applyEase((timeSec - moveStart) / moveDur, curr.ease ?? "soft");
  evalStopWithCreep(prev, moveStart, _p0, target);
  _p2.set(curr.p[0], curr.p[1], curr.p[2]);

  if (curr.via) {
    // Curva cuadrática de Bézier alrededor de `via`
    _p1.set(curr.via[0], curr.via[1], curr.via[2]);
    const inv = 1 - u;
    cam.position.set(
      inv * inv * _p0.x + 2 * inv * u * _p1.x + u * u * _p2.x,
      inv * inv * _p0.y + 2 * inv * u * _p1.y + u * u * _p2.y,
      inv * inv * _p0.z + 2 * inv * u * _p1.z + u * u * _p2.z
    );
  } else {
    cam.position.lerpVectors(_p0, _p2, u);
  }

  target.set(
    THREE.MathUtils.lerp(prev.look[0], curr.look[0], u),
    THREE.MathUtils.lerp(prev.look[1], curr.look[1], u),
    THREE.MathUtils.lerp(prev.look[2], curr.look[2], u)
  );

  cam.fov = THREE.MathUtils.lerp(prev.fov ?? 70, curr.fov ?? 70, u);
  cam.updateProjectionMatrix();
  cam.lookAt(target);

  const roll = THREE.MathUtils.lerp(prev.roll ?? 0, curr.roll ?? 0, u);
  if (roll !== 0) cam.rotation.z += roll;
}

/** Sacudida de cámara tras un golpe o susto (fórmula exacta de directing.md) */
export function applyShake(cam: THREE.PerspectiveCamera, timeSec: number, hitTimeSec: number, amp = 0.04) {
  if (timeSec < hitTimeSec) return;
  const dt = timeSec - hitTimeSec;
  const decay = Math.exp(-6 * dt);
  if (decay < 0.005) return;
  cam.position.x += amp * Math.sin(47 * timeSec) * decay;
  cam.position.y += amp * 0.7 * Math.cos(53 * timeSec) * decay;
}
