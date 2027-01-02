import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { popScale } from "../../lib/lemo/motion";
import {
  AnchoredLabel,
  CameraAt,
  HW_AMBER,
  HW_BG,
  HW_BG_DEEP,
  HW_BLOCK3_FRAMES,
  HW_BLUE,
  HW_CYAN,
  HW_FPS,
  HW_GOLD,
  HW_HEIGHT,
  HW_ICE,
  HW_ORANGE,
  HW_WIDTH,
  HawkingVortex,
  SpaceBackdrop,
  SpaceNebula,
  clamp01,
  lerp3,
  mulberry32,
  projectPoint,
  smoothstep,
} from "./hawkingParts";

export const HAWKING_BLOCK3_FRAMES = HW_BLOCK3_FRAMES;
export const HAWKING_BLOCK3_FPS = HW_FPS;
export const HAWKING_BLOCK3_WIDTH = HW_WIDTH;
export const HAWKING_BLOCK3_HEIGHT = HW_HEIGHT;

export const FADE_FRAMES = 14;
export const FADE_START_FRAME = HAWKING_BLOCK3_FRAMES - FADE_FRAMES;

// Cues estimados (~22 car/s de voz activa + pausas de 0.30 s)
const CUES: CaptionCue[] = [
  {
    startSec: -0.06,
    endSec: 2.02,
    text: "A ESO SE LE LLAMA\nRADIACIÓN DE HAWKING",
  },
  {
    startSec: 2.14,
    endSec: 4.76,
    text: "Y SIGNIFICA QUE NI SIQUIERA\nLOS AGUJEROS NEGROS\nSON ETERNOS",
  },
  {
    startSec: 4.78,
    endSec: 6.60,
    text: "SE EVAPORAN LENTAMENTE",
  },
  {
    startSec: 6.62,
    endSec: 9.02,
    text: "POR PRIMERA VEZ,\nUN FENÓMENO CÓSMICO EXTREMO",
  },
  {
    startSec: 9.04,
    endSec: 10.94,
    text: "PUDO PROBARSE...\nSOBRE UNA MESA",
  },
];

const BH_POS: [number, number, number] = [0, 1.08, 0];
const BH_RADIUS = 0.62;
const DISSOLVE_T = 9.42;
const DISSOLVE_LIFE = 1.5;
const PULSE_FIRST = -0.26;
const PULSE_PERIOD = 0.76;
const PULSE_COUNT = 13;

// ---------------------------------------------------------------------------
// Cámara: zoom-out suave desde el agujero negro hasta la mesa óptica
// ---------------------------------------------------------------------------
function block3Camera(t: number): {
  pos: [number, number, number];
  look: [number, number, number];
} {
  const total = HAWKING_BLOCK3_FRAMES / HW_FPS;
  const u = smoothstep(clamp01(t / 6.0));
  const drift = clamp01((t - 6.0) / Math.max(0.01, total - 6.0));
  const pos = lerp3([0.55, 1.42, 4.55], [3.15, 3.35, 10.35], u);
  pos[0] += 0.16 * drift * Math.sin(t * 0.3);
  pos[2] -= 0.2 * drift;
  const look = lerp3([0, 0.98, 0], [0, 0.42, 0], u);
  return { pos, look };
}

// ---------------------------------------------------------------------------
// Mesa óptica de laboratorio estilizada
// ---------------------------------------------------------------------------
const HOLE_POSITIONS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let ix = 0; ix < 9; ix++) {
    for (let iz = 0; iz < 5; iz++) {
      out.push([-1.6 + ix * 0.4, -1.0 + iz * 0.5]);
    }
  }
  return out;
})();

const OpticalTable: React.FC = () => (
  <group>
    {/* Tablero */}
    <mesh position={[0, -0.12, 0]}>
      <boxGeometry args={[3.8, 0.24, 2.5]} />
      <meshStandardMaterial
        color="#1c2c4a"
        emissive="#0b1730"
        emissiveIntensity={0.35}
        roughness={0.9}
        flatShading
      />
    </mesh>
    {/* Canto frontal iluminado */}
    <mesh position={[0, -0.04, 1.255]}>
      <boxGeometry args={[3.82, 0.035, 0.03]} />
      <meshStandardMaterial
        color={HW_CYAN}
        emissive={HW_CYAN}
        emissiveIntensity={0.95}
        transparent
        opacity={0.72}
        roughness={0.9}
        flatShading
      />
    </mesh>
    {/* Agujeros de la mesa (paneles ópticos) */}
    {HOLE_POSITIONS.map(([x, z], i) => (
      <mesh key={i} position={[x, 0.012, z]}>
        <cylinderGeometry args={[0.045, 0.045, 0.03, 6]} />
        <meshStandardMaterial
          color="#0a1224"
          emissive="#070f1e"
          emissiveIntensity={0.3}
          roughness={0.9}
          flatShading
        />
      </mesh>
    ))}
    {/* Patas */}
    {[
      [-1.55, -0.92],
      [1.55, -0.92],
      [-1.55, 0.92],
      [1.55, 0.92],
    ].map(([x, z], i) => (
      <mesh key={`leg${i}`} position={[x, -1.33, z]}>
        <boxGeometry args={[0.2, 2.4, 0.2]} />
        <meshStandardMaterial
          color="#14233f"
          emissive="#0b1730"
          emissiveIntensity={0.3}
          roughness={0.9}
          flatShading
        />
      </mesh>
    ))}
    {/* Travesaños inferiores */}
    {[-0.92, 0.92].map((z, i) => (
      <mesh key={`bar${i}`} position={[0, -1.95, z]}>
        <boxGeometry args={[3.1, 0.08, 0.08]} />
        <meshStandardMaterial
          color="#1b2d4e"
          emissive="#0b1730"
          emissiveIntensity={0.3}
          roughness={0.9}
          flatShading
        />
      </mesh>
    ))}
    {/* Prisma low-poly sobre soporte (izquierda) */}
    <mesh position={[-1.35, 0.08, 0.62]}>
      <cylinderGeometry args={[0.085, 0.11, 0.1, 6]} />
      <meshStandardMaterial
        color="#2b4168"
        emissive="#10213d"
        emissiveIntensity={0.45}
        roughness={0.9}
        flatShading
      />
    </mesh>
    <mesh position={[-1.35, 0.3, 0.62]} rotation={[0.12, 0.5, 0.06]} scale={[0.9, 1.25, 0.9]}>
      <octahedronGeometry args={[0.17, 0]} />
      <meshStandardMaterial
        color="#8fe8ff"
        emissive={HW_CYAN}
        emissiveIntensity={0.65}
        roughness={0.9}
        flatShading
      />
    </mesh>
    {/* Emisor óptico (derecha) */}
    <mesh position={[1.35, 0.27, -0.45]}>
      <boxGeometry args={[0.42, 0.3, 0.55]} />
      <meshStandardMaterial
        color="#263e66"
        emissive="#10213d"
        emissiveIntensity={0.5}
        roughness={0.9}
        flatShading
      />
    </mesh>
    <mesh position={[1.35, 0.27, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.085, 0.085, 0.08, 6]} />
      <meshStandardMaterial
        color={HW_ICE}
        emissive={HW_CYAN}
        emissiveIntensity={1.1}
        roughness={0.9}
        flatShading
      />
    </mesh>
    {/* Detector ámbar (izquierda atrás) */}
    <mesh position={[-1.32, 0.22, -0.58]}>
      <cylinderGeometry args={[0.05, 0.06, 0.4, 6]} />
      <meshStandardMaterial
        color="#334b78"
        emissive="#10213d"
        emissiveIntensity={0.45}
        roughness={0.9}
        flatShading
      />
    </mesh>
    <mesh position={[-1.32, 0.48, -0.58]} rotation={[0.2, 0.4, 0]}>
      <octahedronGeometry args={[0.12, 0]} />
      <meshStandardMaterial
        color={HW_GOLD}
        emissive={HW_AMBER}
        emissiveIntensity={0.95}
        roughness={0.9}
        flatShading
      />
    </mesh>
    {/* Postes ópticos */}
    {[
      [0.95, 0.78],
      [0.55, -0.82],
    ].map(([x, z], i) => (
      <group key={`post${i}`} position={[x, 0, z]}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.045, 0.055, 0.36, 6]} />
          <meshStandardMaterial
            color="#2b4168"
            emissive="#10213d"
            emissiveIntensity={0.4}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.4, 0]} rotation={[0.3, 0.6, 0.2]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial
            color={i === 0 ? HW_CYAN : HW_BLUE}
            emissive={i === 0 ? HW_CYAN : HW_BLUE}
            emissiveIntensity={0.95}
            roughness={0.9}
            flatShading
          />
        </mesh>
      </group>
    ))}
  </group>
);

const LabFloor: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, -2.66, 0]}>
      <cylinderGeometry args={[4.9, 5.2, 0.18, 12]} />
      <meshStandardMaterial
        color="#0a1428"
        emissive="#071022"
        emissiveIntensity={0.35}
        roughness={0.9}
        flatShading
      />
    </mesh>
    <mesh position={[0, -2.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[3.05, 0.028, 4, 48]} />
      <meshStandardMaterial
        color={HW_CYAN}
        emissive={HW_CYAN}
        emissiveIntensity={0.85}
        transparent
        opacity={0.32 + 0.08 * Math.sin(t * 1.4)}
        roughness={0.9}
        flatShading
      />
    </mesh>
  </group>
);

// ---------------------------------------------------------------------------
// Pulsos de partículas ámbar emitidos por el agujero negro
// ---------------------------------------------------------------------------
interface PulseSpec {
  dx: number;
  dy: number;
  dz: number;
  speed: number;
  size: number;
  color: string;
  spin: number;
}

const PULSE_LIFE = 1.55;

const Pulse: React.FC<{
  t: number;
  start: number;
  index: number;
  shrink: number;
}> = ({ t, start, index, shrink }) => {
  const specs = useMemo<PulseSpec[]>(() => {
    const rng = mulberry32(9100 + index * 131);
    const palette = [HW_AMBER, HW_GOLD, HW_ORANGE];
    return Array.from({ length: 12 }).map((_, j) => {
      const phi = rng() * Math.PI * 2;
      const elev = (rng() * 2 - 1) * 1.05;
      const ce = Math.cos(elev);
      return {
        dx: Math.cos(phi) * ce,
        dy: Math.sin(elev) * 0.9 + 0.08,
        dz: Math.sin(phi) * ce * 0.75,
        speed: 0.55 + rng() * 0.85,
        size: 0.05 + rng() * 0.042,
        color: palette[j % palette.length],
        spin: rng() * 6.28,
      };
    });
  }, [index]);

  const age = t - start;
  if (age < 0 || age > PULSE_LIFE) return null;
  const u = clamp01(age / PULSE_LIFE);
  const ringR = BH_RADIUS * 1.15 * shrink + 1.55 * Math.pow(u, 0.8);
  const pop = popScale(t, start);

  return (
    <group>
      {/* Anillo de pulso expansivo */}
      <mesh position={BH_POS} rotation={[0.55, 0.12, 0]}>
        <torusGeometry args={[ringR, 0.03 + 0.02 * (1 - u), 5, 40]} />
        <meshStandardMaterial
          color={HW_AMBER}
          emissive={HW_AMBER}
          emissiveIntensity={1.45}
          transparent
          opacity={0.62 * Math.pow(1 - u, 1.5)}
          roughness={0.9}
          flatShading
          depthWrite={false}
        />
      </mesh>
      {/* Chispas ámbar del pulso */}
      {specs.map((s, j) => {
        const dist = 0.34 + s.speed * age * 0.95;
        const scale = s.size * pop * (1 - 0.72 * u);
        if (scale <= 0.001) return null;
        const opacity = 1 - smoothstep(clamp01((u - 0.48) / 0.52));
        return (
          <mesh
            key={j}
            position={[
              BH_POS[0] + s.dx * dist,
              BH_POS[1] + s.dy * dist + 0.12 * u * u,
              BH_POS[2] + s.dz * dist,
            ]}
            rotation={[s.spin + age * 0.8, s.spin + age * 0.6, 0]}
            scale={[scale, scale, scale]}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={s.color}
              emissive={s.color}
              emissiveIntensity={1.4}
              transparent
              opacity={opacity}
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
// Disolución final en chispas de luz
// ---------------------------------------------------------------------------
interface SparkSpec {
  dx: number;
  dy: number;
  dz: number;
  dist: number;
  size: number;
  color: string;
  delay: number;
  elongated: boolean;
  spin: number;
}

const DissolveBurst: React.FC<{ t: number }> = ({ t }) => {
  const specs = useMemo<SparkSpec[]>(() => {
    const rng = mulberry32(4242);
    const palette = [HW_AMBER, HW_GOLD, HW_ORANGE, HW_CYAN, HW_ICE, "#FFFDF7"];
    return Array.from({ length: 58 }).map((_, i) => {
      const phi = rng() * Math.PI * 2;
      const elev = (rng() * 2 - 1) * 0.95;
      const ce = Math.cos(elev);
      return {
        dx: Math.cos(phi) * ce,
        dy: Math.sin(elev) * 0.9 + 0.1,
        dz: Math.sin(phi) * ce * 0.8,
        dist: 0.65 + Math.pow(rng(), 0.75) * 1.65,
        size: 0.05 + Math.pow(rng(), 1.4) * 0.1,
        color: palette[i % palette.length],
        delay: rng() * 0.22,
        elongated: rng() > 0.72,
        spin: rng() * 6.28,
      };
    });
  }, []);

  if (t < DISSOLVE_T) return null;
  const flashU = clamp01((t - DISSOLVE_T) / 0.62);
  const globalU = clamp01((t - DISSOLVE_T) / DISSOLVE_LIFE);
  if (globalU >= 1) return null;

  return (
    <group>
      {flashU < 1 && (
        <group position={BH_POS}>
          <mesh
            scale={[
              0.55 + 1.25 * Math.sin(Math.PI * flashU),
              0.55 + 1.25 * Math.sin(Math.PI * flashU),
              0.55 + 1.25 * Math.sin(Math.PI * flashU),
            ]}
          >
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color={HW_GOLD}
              emissive={HW_AMBER}
              emissiveIntensity={1.5}
              transparent
              opacity={0.55 * Math.pow(1 - flashU, 1.4)}
              roughness={0.9}
              flatShading
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh scale={0.26 + 0.4 * Math.sin(Math.PI * flashU)}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color="#FFFDF7"
              emissive={HW_GOLD}
              emissiveIntensity={1.8}
              transparent
              opacity={0.85 * (1 - flashU)}
              roughness={0.9}
              flatShading
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {specs.map((s, j) => {
        const localT = t - DISSOLVE_T - s.delay;
        const life = DISSOLVE_LIFE - 0.22;
        const lu = clamp01(localT / life);
        if (localT <= 0 || lu >= 1) return null;
        const easeL = 1 - Math.pow(1 - lu, 2.1);
        const dist = 0.24 + s.dist * easeL;
        const sc =
          s.size *
          (0.35 + 0.65 * popScale(lu, 0)) *
          Math.pow(1 - lu, 1.1);
        if (sc <= 0.001) return null;
        const opacity = 1 - smoothstep(clamp01((lu - 0.52) / 0.48));
        return (
          <mesh
            key={j}
            position={[
              BH_POS[0] + s.dx * dist,
              BH_POS[1] + s.dy * dist + 0.16 * lu * lu,
              BH_POS[2] + s.dz * dist,
            ]}
            rotation={[s.spin + lu * 1.2, s.spin + lu * 0.9, 0]}
            scale={
              s.elongated ? [sc * 0.75, sc * 2.3, sc * 0.75] : [sc, sc, sc]
            }
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={s.color}
              emissive={s.color}
              emissiveIntensity={1.55}
              transparent
              opacity={opacity}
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
// Escena 3D
// ---------------------------------------------------------------------------
const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cam = block3Camera(t);
  const shrink = 1 - 0.46 * smoothstep(clamp01((t - 0.5) / 8.5));
  const dissolve = smoothstep(clamp01((t - DISSOLVE_T) / 0.75));
  const vis = 1 - dissolve;
  const pulsePhase = Math.sin(t * 4.4);
  const amberGlint = 0.72 + 0.26 * pulsePhase;

  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={0.9} color="#22375e" />
      <directionalLight color={HW_CYAN} intensity={2.0} position={[-5, 4, 6]} />
      <directionalLight color="#fff1d6" intensity={1.6} position={[4, 6, 5]} />
      <directionalLight color={HW_BLUE} intensity={0.7} position={[5, -2, -5]} />
      <pointLight
        color={HW_AMBER}
        intensity={1.1 + 0.35 * pulsePhase}
        position={[BH_POS[0], BH_POS[1] + 0.2, BH_POS[2] + 0.8]}
      />

      <SpaceNebula t={t} seed={8} scale={1.1} />
      <SpaceBackdrop t={t} seed={53} count={3200} spin={0.005} />

      <LabFloor t={t} />
      <OpticalTable />

      {/* Agujero negro que se encoge y termina disolviéndose */}
      <group position={BH_POS} scale={[shrink, shrink, shrink]}>
        <HawkingVortex
          t={t}
          radius={BH_RADIUS}
          haloStrength={1.0}
          amberGlint={amberGlint}
          spin={0.55}
          visibility={vis}
          coreScale={1 - 0.82 * dissolve}
        />
      </group>

      {/* Pulsos ámbar periódicos */}
      {Array.from({ length: PULSE_COUNT }).map((_, k) => (
        <Pulse
          key={k}
          t={t}
          start={PULSE_FIRST + k * PULSE_PERIOD}
          index={k}
          shrink={shrink}
        />
      ))}

      {/* Estallido de chispas al disolverse */}
      <DissolveBurst t={t} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Overlay 2D: etiqueta + subtítulos + fade-out final
// ---------------------------------------------------------------------------
export const HawkingBlock3: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / HW_FPS;
  const cam = block3Camera(t);

  const bhAnchor = projectPoint(
    [BH_POS[0], BH_POS[1] + BH_RADIUS * 0.95, BH_POS[2]],
    cam.pos,
    cam.look,
    42
  );
  const labelX = Math.min(700, Math.max(280, bhAnchor.x - 16));
  const labelY = Math.max(430, Math.min(1120, bhAnchor.y - 285));
  const labelScale = popScale(t, 0.35);

  const fade =
    frame >= FADE_START_FRAME
      ? clamp01((frame - FADE_START_FRAME) / (FADE_FRAMES - 1))
      : 0;

  return (
    <AbsoluteFill style={{ background: HW_BG }}>
      <ThreeCanvas
        width={HW_WIDTH}
        height={HW_HEIGHT}
        camera={{ fov: 42, near: 0.1, far: 400, position: [0.55, 1.42, 4.55] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[HW_BG]} />
        <Scene t={t} />
      </ThreeCanvas>

      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <AnchoredLabel
          anchor={bhAnchor}
          dx={labelX - bhAnchor.x}
          dy={labelY - bhAnchor.y}
          text={"RADIACIÓN DE HAWKING"}
          accent={HW_AMBER}
          fontSize={38}
          scale={labelScale}
          showAnchor
          textShadow="0 3px 14px rgba(3,8,20,0.95), 0 1px 4px rgba(3,8,20,0.95)"
          backdrop="rgba(4,9,22,0.76)"
        />
      </div>

      <CleanCaption cues={CUES} bottom={240} fontSize={48} />

      {/* Fade-out limpio a azul-negro profundo (últimos 14 frames) */}
      {fade > 0 && (
        <AbsoluteFill
          style={{
            background: HW_BG_DEEP,
            opacity: fade,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};
