import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { clamp01 } from "../../lib/lemo/motion";

export { clamp01 };

// ---------------------------------------------------------------------------
// Constantes del Short "Hawking" (vertical 1080x1920 @ 30 fps)
// ---------------------------------------------------------------------------
export const HW_WIDTH = 1080;
export const HW_HEIGHT = 1920;
export const HW_FPS = 30;

// Duraciones estimadas (deben coincidir con scripts/hawking_audio.py y Root.tsx)
export const HW_BLOCK1_FRAMES = 244;
export const HW_BLOCK2_FRAMES = 378;
export const HW_BLOCK3_FRAMES = 344;

// Paleta: azul profundo / grafito / cian frío + ámbar para la radiación.
// Nunca negro puro: se usan azules/grafito muy oscuros para el contraste.
export const HW_BG = "#060c1e";
export const HW_BG_DEEP = "#03060f";
export const HW_NAVY = "#0b1730";
export const HW_GRAPHITE = "#141c30";
export const HW_STEEL = "#2b4168";
export const HW_CYAN = "#6fe3ff";
export const HW_ICE = "#c8efff";
export const HW_BLUE = "#3f8cff";
export const HW_TEAL = "#47d7d1";
export const HW_VIOLET = "#8c8cff";
export const HW_AMBER = "#ffb347";
export const HW_GOLD = "#ffd36b";
export const HW_ORANGE = "#ff8a3d";
export const HW_WHITE = "#FFFDF7";

export const HW_FONT =
  "'Inter', 'Arial Black', 'Segoe UI', system-ui, sans-serif";
export const HW_SHADOW =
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
  width = HW_WIDTH,
  height = HW_HEIGHT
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
// Vórtice / agujero negro low-poly reutilizable (Bloques 1, 2 y 3)
// ---------------------------------------------------------------------------
export interface HawkingVortexProps {
  t: number;
  radius?: number;
  /** Brillo del halo cian (0 = sin halo). */
  haloStrength?: number;
  /** Intensidad del destello ámbar en el borde (0 = oculto). */
  amberGlint?: number;
  /** Velocidad de giro del disco de acreción. */
  spin?: number;
  /** Multiplicador de opacidad/visibilidad del núcleo y halo (0 = disuelto). */
  visibility?: number;
  /** Escala independiente del núcleo oscuro (para contraerse). */
  coreScale?: number;
  /** Mostrar anillo de acreción inclinado (false = esquema más limpio). */
  showAccretion?: boolean;
}

const ACCRETION_ARMS = [0, 1, 2, 3, 4];

export const HawkingVortex: React.FC<HawkingVortexProps> = ({
  t,
  radius = 1,
  haloStrength = 1,
  amberGlint = 0,
  spin = 0.45,
  visibility = 1,
  coreScale = 1,
  showAccretion = true,
}) => {
  const vis = clamp01(visibility);
  const core = Math.max(0.001, radius * coreScale);
  const halo = Math.max(0, haloStrength) * vis;

  return (
    <group>
      {/* Halo cian: anillo principal + capa aditiva suave */}
      {halo > 0.001 && (
        <group rotation={[0.14, 0.08, 0]}>
          <mesh>
            <torusGeometry args={[radius * 1.2, radius * 0.05, 6, 64]} />
            <meshStandardMaterial
              color={HW_CYAN}
              emissive={HW_CYAN}
              emissiveIntensity={1.55}
              transparent
              opacity={0.82 * halo}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh>
            <torusGeometry args={[radius * 1.44, radius * 0.17, 6, 48]} />
            <meshStandardMaterial
              color={HW_BLUE}
              emissive={HW_CYAN}
              emissiveIntensity={1.0}
              transparent
              opacity={0.13 * halo}
              roughness={0.9}
              flatShading
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh scale={radius * 1.62}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color={HW_CYAN}
              emissive={HW_CYAN}
              emissiveIntensity={0.8}
              transparent
              opacity={0.055 * halo}
              roughness={0.9}
              flatShading
              side={THREE.BackSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}

      {/* Disco de acreción inclinado con brazos low-poly */}
      {showAccretion && vis > 0.001 && (
        <group rotation={[1.03, 0.2, t * spin]}>
          <mesh>
            <torusGeometry args={[radius * 1.42, radius * 0.05, 5, 44]} />
            <meshStandardMaterial
              color={HW_ICE}
              emissive={HW_CYAN}
              emissiveIntensity={1.15}
              transparent
              opacity={0.78 * vis}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh>
            <torusGeometry args={[radius * 1.82, radius * 0.028, 4, 36]} />
            <meshStandardMaterial
              color={HW_BLUE}
              emissive={HW_BLUE}
              emissiveIntensity={1.0}
              transparent
              opacity={0.48 * vis}
              roughness={0.9}
              flatShading
            />
          </mesh>
          {ACCRETION_ARMS.map((i) => {
            const a = (i / ACCRETION_ARMS.length) * Math.PI * 2 + t * spin * 0.8;
            const rr = radius * (1.6 + 0.08 * Math.sin(i * 1.7 + t * 1.4));
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * rr, Math.sin(a) * rr, 0]}
                rotation={[i, a, 0]}
                scale={[0.09 * radius, 0.055 * radius, 0.055 * radius]}
              >
                <octahedronGeometry args={[1, 0]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? HW_ICE : HW_CYAN}
                  emissive={i % 2 === 0 ? HW_CYAN : HW_BLUE}
                  emissiveIntensity={1.25}
                  transparent
                  opacity={0.8 * vis}
                  roughness={0.9}
                  flatShading
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Núcleo oscuro facetado (grafito/azul muy oscuro, nunca #000) */}
      {vis > 0.001 && (
        <group scale={[core, core, core]}>
          <mesh rotation={[0.24 + t * 0.1, t * 0.16, 0.08]} scale={[1, 1, 0.86]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color="#111a30"
              emissive="#0a1327"
              emissiveIntensity={0.42}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh rotation={[0.5 - t * 0.14, 0.7 + t * 0.2, 0.2]} scale={[0.86, 0.86, 0.74]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#0b1326"
              emissive="#070f20"
              emissiveIntensity={0.35}
              roughness={0.9}
              flatShading
            />
          </mesh>
          {/* Borde de absorción */}
          <mesh rotation={[0.14, 0.08, 0]}>
            <torusGeometry args={[1.015, 0.035, 5, 48]} />
            <meshStandardMaterial
              color="#22385f"
              emissive={HW_BLUE}
              emissiveIntensity={0.55}
              transparent
              opacity={0.7 * vis}
              roughness={0.9}
              flatShading
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Destello ámbar tenue en el borde del vórtice */}
      {amberGlint > 0.001 && vis > 0.001 && (
        <group
          position={[radius * 0.96, radius * 0.6, radius * 0.5]}
          scale={[radius * 0.9, radius * 0.9, radius * 0.9]}
        >
          <mesh rotation={[0.2, 0.3, t * 0.8]}>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial
              color={HW_GOLD}
              emissive={HW_AMBER}
              emissiveIntensity={1.7}
              transparent
              opacity={Math.min(1, amberGlint) * vis}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh scale={2.6}>
            <icosahedronGeometry args={[0.1, 1]} />
            <meshStandardMaterial
              color={HW_AMBER}
              emissive={HW_AMBER}
              emissiveIntensity={1.2}
              transparent
              opacity={0.3 * Math.min(1, amberGlint) * vis}
              roughness={0.9}
              flatShading
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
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
  textShadow?: string;
  backdrop?: string;
}

export const AnchoredLabel: React.FC<AnchoredLabelProps> = ({
  anchor,
  dx,
  dy,
  text,
  accent = HW_CYAN,
  color = HW_WHITE,
  fontSize = 36,
  scale = 1,
  opacity = 1,
  showAnchor = true,
  line = true,
  textShadow = HW_SHADOW,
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
          width={HW_WIDTH}
          height={HW_HEIGHT}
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
          border: backdrop ? "1px solid rgba(111,227,255,0.24)" : undefined,
          boxShadow: backdrop ? "0 12px 34px rgba(4,8,18,0.45)" : undefined,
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
            fontFamily: HW_FONT,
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
