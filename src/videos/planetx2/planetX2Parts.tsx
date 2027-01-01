import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { clamp01 } from "../../lib/lemo/motion";

export { clamp01 };

// ---------------------------------------------------------------------------
// Constantes del Short "Planeta X2" (vertical 1080x1920 @ 30 fps)
// ---------------------------------------------------------------------------
export const PX_WIDTH = 1080;
export const PX_HEIGHT = 1920;
export const PX_FPS = 30;

// Paleta espacial: azul profundo / cian helado / ámbar; nunca negro puro.
export const PX_BG = "#070d1f";
export const PX_BG_DEEP = "#040812";
export const PX_NAVY = "#0c1730";
export const PX_CYAN = "#6fe3ff";
export const PX_ICE = "#bfe9ff";
export const PX_BLUE = "#3f8cff";
export const PX_TEAL = "#47d7d1";
export const PX_VIOLET = "#9a8cff";
export const PX_AMBER = "#ffb347";
export const PX_ORANGE = "#ff8a3d";
export const PX_SUN = "#ffd36b";
export const PX_X2 = "#6c8db6";
export const PX_X2_LIGHT = "#8fb4d6";
export const PX_X2_ICE = "#c3deef";
export const PX_X2_DEEP = "#3f5f87";
export const PX_WHITE = "#FFFDF7";

export const PX_FONT =
  "'Inter', 'Arial Black', 'Segoe UI', system-ui, sans-serif";
export const PX_SHADOW =
  "0 4px 18px rgba(8, 24, 48, 0.55), 0 2px 6px rgba(8, 24, 48, 0.45), 0 1px 2px rgba(8, 24, 48, 0.5)";

// ---------------------------------------------------------------------------
// Matemáticas determinísticas
// ---------------------------------------------------------------------------
export function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerp3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ScreenPoint {
  x: number;
  y: number;
  z: number;
}

/** Proyecta un punto 3D a píxeles (misma cámara que CameraAt) para etiquetas 2D. */
export function projectPoint(
  point: readonly [number, number, number],
  camPos: readonly [number, number, number],
  look: readonly [number, number, number],
  fov = 42,
  width = PX_WIDTH,
  height = PX_HEIGHT
): ScreenPoint {
  const cam = new THREE.PerspectiveCamera(fov, width / height, 0.1, 400);
  cam.position.set(camPos[0], camPos[1], camPos[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const v = new THREE.Vector3(point[0], point[1], point[2]).project(cam);
  return {
    x: (v.x * 0.5 + 0.5) * width,
    y: (-v.y * 0.5 + 0.5) * height,
    z: v.z,
  };
}

// ---------------------------------------------------------------------------
// Cámara 3D
// ---------------------------------------------------------------------------
export interface CameraAtProps {
  position: readonly [number, number, number];
  look: readonly [number, number, number];
  fov?: number;
  near?: number;
  far?: number;
}

export const CameraAt: React.FC<CameraAtProps> = ({
  position,
  look,
  fov = 42,
  near = 0.1,
  far = 400,
}) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = fov;
  cam.near = near;
  cam.far = far;
  cam.position.set(position[0], position[1], position[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateProjectionMatrix();
  return null;
};

// ---------------------------------------------------------------------------
// Campo de estrellas low-poly (instanced, sin texturas)
// ---------------------------------------------------------------------------
interface StarLayerProps {
  count: number;
  seed: number;
  rMin: number;
  rMax: number;
  color: string;
  emissive: string;
  sizeMin: number;
  sizeMax: number;
}

const StarLayer: React.FC<StarLayerProps> = ({
  count,
  seed,
  rMin,
  rMax,
  color,
  emissive,
  sizeMin,
  sizeMax,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const rng = mulberry32(seed);
    const out: { p: [number, number, number]; s: number; rot: [number, number, number] }[] = [];
    for (let i = 0; i < count; i++) {
      const u = rng() * 2 - 1;
      const phi = rng() * Math.PI * 2;
      const r = rMin + Math.pow(rng(), 0.7) * (rMax - rMin);
      const ring = Math.sqrt(Math.max(0, 1 - u * u));
      out.push({
        p: [r * ring * Math.cos(phi), r * u, r * ring * Math.sin(phi)],
        s: sizeMin + Math.pow(rng(), 2) * (sizeMax - sizeMin),
        rot: [rng() * 6.28, rng() * 6.28, rng() * 6.28],
      });
    }
    return out;
  }, [count, seed, rMin, rMax, sizeMin, sizeMax]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    items.forEach((it, i) => {
      e.set(it.rot[0], it.rot[1], it.rot[2]);
      q.setFromEuler(e);
      pos.set(it.p[0], it.p[1], it.p[2]);
      scl.set(it.s, it.s, it.s);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
  }, [items]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={0.95}
        roughness={0.9}
        flatShading
      />
    </instancedMesh>
  );
};

export interface SpaceBackdropProps {
  t: number;
  seed?: number;
  count?: number;
  spin?: number;
}

/** Fondo estelar sutil + granos de nebulosa tenue (sin saturar). */
export const SpaceBackdrop: React.FC<SpaceBackdropProps> = ({
  t,
  seed = 7,
  count = 2200,
  spin = 0.006,
}) => {
  const cWhite = Math.round(count * 0.6);
  const cCyan = Math.round(count * 0.28);
  const cAmber = count - cWhite - cCyan;
  return (
    <group rotation={[0, t * spin, 0]}>
      <StarLayer
        count={cWhite}
        seed={seed}
        rMin={26}
        rMax={58}
        color="#e8f5ff"
        emissive="#d6efff"
        sizeMin={0.1}
        sizeMax={0.34}
      />
      <StarLayer
        count={cCyan}
        seed={seed + 101}
        rMin={24}
        rMax={56}
        color="#9fe3ff"
        emissive="#6fe3ff"
        sizeMin={0.12}
        sizeMax={0.36}
      />
      <StarLayer
        count={cAmber}
        seed={seed + 211}
        rMin={24}
        rMax={54}
        color="#ffd08a"
        emissive="#ffb347"
        sizeMin={0.12}
        sizeMax={0.32}
      />
    </group>
  );
};

export interface SpaceNebulaProps {
  t: number;
  seed?: number;
  /** Escala general (1 = bloques 1/2, 1.1 = bloque 3). */
  scale?: number;
}

/** Nebulosa muy tenue: grandes blobs low-poly translúcidos, sin texturas. */
export const SpaceNebula: React.FC<SpaceNebulaProps> = ({
  t,
  seed = 1,
  scale = 1,
}) => {
  const rng = useMemo(() => mulberry32(seed * 977 + 13), [seed]);
  const blobs = useMemo(() => {
    const colors = ["#1d3f7a", "#265c8a", "#3a2d72", "#1b4f7a"];
    return colors.map((color, i) => {
      const px = (rng() * 2 - 1) * 28;
      const py = 4 + (rng() * 2 - 1) * 16;
      const pz = -34 - rng() * 10;
      return {
        color,
        pos: [px, py, pz] as [number, number, number],
        scale: [
          (11 + rng() * 8) * scale,
          (7 + rng() * 5) * scale,
          (4 + rng() * 2) * scale,
        ] as [number, number, number],
        rot: [rng() * 3, rng() * 3, rng() * 3] as [number, number, number],
        opacity: 0.07 + rng() * 0.05 + (i === 3 ? 0.02 : 0),
        phase: rng() * 6.28,
      };
    });
  }, [rng, scale]);

  return (
    <group>
      {blobs.map((b, i) => {
        const breathe = 1 + 0.025 * Math.sin(t * 0.32 + b.phase);
        return (
          <mesh
            key={i}
            position={b.pos}
            rotation={b.rot}
            scale={[b.scale[0] * breathe, b.scale[1] * breathe, b.scale[2]]}
            renderOrder={-2}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={b.color}
              emissive={b.color}
              emissiveIntensity={0.55}
              transparent
              opacity={b.opacity}
              roughness={0.9}
              flatShading
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Planeta X2: esfera low-poly azul-gris con casquetes helados y facetas
// ---------------------------------------------------------------------------
export function makePlanetGeometry(
  detail = 2,
  bump = 0.035,
  seed = 1
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail); // no indexada
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cache = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let k = cache.get(key);
    if (k === undefined) {
      k = 1 + bump * (hash01(x * 13.1 + y * 7.7 + z * 3.3 + seed * 17.0) * 2 - 1);
      cache.set(key, k);
    }
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();

  // Color por faceta: océano azul-gris, hielo claro y casquetes polares.
  const palette = [
    new THREE.Color(PX_X2),
    new THREE.Color(PX_X2_LIGHT),
    new THREE.Color(PX_X2_ICE),
    new THREE.Color(PX_X2_DEEP),
    new THREE.Color(PX_ICE),
  ];
  const colors = new Float32Array(pos.count * 3);
  for (let f = 0; f < pos.count; f += 3) {
    const cx = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3;
    const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3;
    const cz = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const len = Math.hypot(cx, cy, cz) || 1;
    const ny = cy / len;
    const h = hash01(cx * 23.1 + cy * 11.7 + cz * 5.9 + seed * 31.0);
    let idx: number;
    if (Math.abs(ny) > 0.8) idx = 2;
    else if (Math.abs(ny) > 0.62 && h > 0.42) idx = 4;
    else if (h < 0.26) idx = 1;
    else if (h < 0.48) idx = 3;
    else idx = 0;
    const c = palette[idx];
    for (let j = 0; j < 3; j++) {
      const o = (f + j) * 3;
      colors[o] = c.r;
      colors[o + 1] = c.g;
      colors[o + 2] = c.b;
    }
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

export interface PlanetX2Props {
  t: number;
  radius?: number;
  position?: readonly [number, number, number];
  spin?: number;
  emissiveIntensity?: number;
  atmosphereOpacity?: number;
  detail?: number;
  seed?: number;
  bump?: number;
  tilt?: number;
  initialRotation?: number;
}

export const PlanetX2: React.FC<PlanetX2Props> = ({
  t,
  radius = 1.05,
  position = [0, 0, 0],
  spin = 0.13,
  emissiveIntensity = 0.5,
  atmosphereOpacity = 0.1,
  detail = 3,
  seed = 1,
  bump = 0.04,
  tilt = 0.2,
  initialRotation = 0.4,
}) => {
  const geo = useMemo(
    () => makePlanetGeometry(detail, bump, seed),
    [detail, bump, seed]
  );
  const shellGeo = useMemo(
    () => new THREE.IcosahedronGeometry(1, Math.min(detail, 2)),
    [detail]
  );

  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh
        geometry={geo}
        rotation={[tilt, t * spin + initialRotation, 0.1]}
        scale={[radius, radius, radius]}
      >
        <meshStandardMaterial
          vertexColors
          color="#ffffff"
          emissive="#17406e"
          emissiveIntensity={emissiveIntensity}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {atmosphereOpacity > 0.001 && (
        <mesh scale={[radius * 1.085, radius * 1.085, radius * 1.085]}>
          <primitive object={shellGeo} attach="geometry" />
          <meshStandardMaterial
            color={PX_CYAN}
            emissive={PX_CYAN}
            emissiveIntensity={0.85}
            transparent
            opacity={atmosphereOpacity}
            roughness={0.9}
            flatShading
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Etiquetas 2D ancladas a puntos 3D (popScale desde motion.ts)
// ---------------------------------------------------------------------------
export interface AnchoredLabelProps {
  anchor: ScreenPoint | null;
  dx: number;
  dy: number;
  text: string;
  accent?: string;
  color?: string;
  fontSize?: number;
  scale?: number;
  opacity?: number;
  showAnchor?: boolean;
  line?: boolean;
  /** Sombra de texto opcional (por defecto PX_SHADOW). */
  textShadow?: string;
  /** Respaldo oscuro opcional detrás del texto (p.ej. "rgba(5,10,24,0.58)"). */
  backdrop?: string;
}

export const AnchoredLabel: React.FC<AnchoredLabelProps> = ({
  anchor,
  dx,
  dy,
  text,
  accent = PX_CYAN,
  color = PX_WHITE,
  fontSize = 36,
  scale = 1,
  opacity = 1,
  showAnchor = true,
  line = true,
  textShadow = PX_SHADOW,
  backdrop,
}) => {
  if (!anchor || opacity <= 0.001 || scale <= 0.001) return null;
  const lx = anchor.x + dx;
  const ly = anchor.y + dy;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const trim = Math.min(dist * 0.55, text.includes("\n") ? 86 : 64);
  const ex = lx - ux * trim;
  const ey = ly - uy * trim;

  return (
    <>
      {showAnchor && dist > 8 && (
        <svg
          width={PX_WIDTH}
          height={PX_HEIGHT}
          style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none", opacity }}
        >
          {line && (
            <line
              x1={anchor.x}
              y1={anchor.y}
              x2={ex}
              y2={ey}
              stroke={accent}
              strokeWidth={2.5}
              strokeDasharray="4 8"
              strokeLinecap="round"
              opacity={0.8}
            />
          )}
          <circle cx={anchor.x} cy={anchor.y} r={5} fill={accent} opacity={0.95} />
          <circle
            cx={anchor.x}
            cy={anchor.y}
            r={12}
            fill="none"
            stroke={accent}
            strokeWidth={2.5}
            opacity={0.55}
          />
        </svg>
      )}
      <div
        style={{
          position: "absolute",
          left: lx,
          top: ly,
          transform: `translate(-50%, -50%) scale(${scale})`,
          opacity,
          pointerEvents: "none",
          display: "flex",
          flexDirection: "column",
          alignItems: text.includes("\n") ? "flex-start" : "center",
          background: backdrop,
          padding: backdrop ? "10px 18px 11px" : undefined,
          borderRadius: backdrop ? 16 : undefined,
          border: backdrop ? "1px solid rgba(111,227,255,0.22)" : undefined,
          boxShadow: backdrop ? "0 12px 34px rgba(4,8,18,0.4)" : undefined,
        }}
      >
        <span
          style={{
            width: 36,
            height: 4,
            borderRadius: 2,
            background: accent,
            boxShadow: `0 0 12px ${accent}`,
            marginBottom: 8,
            alignSelf: text.includes("\n") ? "flex-start" : "center",
          }}
        />
        <span
          style={{
            color,
            fontFamily: PX_FONT,
            fontWeight: 800,
            fontSize,
            letterSpacing: 1.6,
            lineHeight: 1.08,
            whiteSpace: "pre-line",
            textAlign: text.includes("\n") ? "left" : "center",
            textShadow,
          }}
        >
          {text}
        </span>
      </div>
    </>
  );
};
