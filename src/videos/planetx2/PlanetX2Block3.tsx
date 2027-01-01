import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { popScale } from "../../lib/lemo/motion";
import {
  AnchoredLabel,
  CameraAt,
  PX_AMBER,
  PX_BG,
  PX_BG_DEEP,
  PX_CYAN,
  PX_FPS,
  PX_HEIGHT,
  PX_ICE,
  PX_WIDTH,
  PlanetX2,
  SpaceBackdrop,
  SpaceNebula,
  clamp01,
  lerp,
  lerp3,
  mulberry32,
  projectPoint,
  smoothstep,
} from "./planetX2Parts";

export const PLANETX2_BLOCK3_FRAMES = 416;
export const PLANETX2_BLOCK3_FPS = PX_FPS;
export const PLANETX2_BLOCK3_WIDTH = PX_WIDTH;
export const PLANETX2_BLOCK3_HEIGHT = PX_HEIGHT;

// v2: cues sincronizados con la voz (mismos tiempos internos; cola recortada)
const CUES: CaptionCue[] = [
  {
    startSec: -0.06,
    endSec: 2.85,
    text: "ESTÁ TAN LEJOS QUE\nCASI NO REFLEJA LUZ",
  },
  {
    startSec: 2.9,
    endSec: 5.3,
    text: "HA ESTADO OCULTO\nDURANTE SIGLOS",
  },
  {
    startSec: 5.35,
    endSec: 9.68,
    text: "EL OBSERVATORIO\nVERA C. RUBIN YA SE\nPREPARA PARA CAZARLO",
  },
  {
    startSec: 9.72,
    endSec: 11.05,
    text: "SI APARECE...",
  },
  {
    startSec: 11.06,
    endSec: 13.7,
    text: "TENDREMOS QUE REESCRIBIR\nTODOS LOS MAPAS",
  },
];

// Cortes y fases (a 30 fps)
export const OBS_CUT_FRAME = 110;
export const ZOOM_START_FRAME = 250;
const ZOOM_FRAMES = 66;
// v2: fade-out limpio de 14 f (frames 402–415) tras la voz recortada
export const FADE_START_FRAME = 402;
const FADE_FRAMES = 14;

const BRIGHT_POS: [number, number, number] = [1.3, 2.4, -10];
const OBS_ANCHOR: [number, number, number] = [0.25, 0.88, 0.15];

const OBS_START_POS: [number, number, number] = [0.6, 0.55, 7.6];
const OBS_END_POS: [number, number, number] = [0.42, 0.4, 6.7];
const OBS_START_LOOK: [number, number, number] = [0.18, 0.26, 0];
const OBS_END_LOOK: [number, number, number] = [0.14, 0.22, 0];
const ZOOM_END_POS: [number, number, number] = [1.12, 2.1, -3.4];

function block3Camera(frame: number): {
  pos: [number, number, number];
  look: [number, number, number];
} {
  if (frame < OBS_CUT_FRAME) {
    const push = smoothstep(clamp01(frame / OBS_CUT_FRAME));
    return {
      pos: [0.1, -0.5, 7.1 - 0.25 * push],
      look: [0.02, -0.45, 0],
    };
  }
  if (frame < ZOOM_START_FRAME) {
    const u = smoothstep(clamp01((frame - OBS_CUT_FRAME) / 140));
    return {
      pos: lerp3(OBS_START_POS, OBS_END_POS, u),
      look: lerp3(OBS_START_LOOK, OBS_END_LOOK, u),
    };
  }
  const zU = smoothstep(clamp01((frame - ZOOM_START_FRAME) / ZOOM_FRAMES));
  const holdFrames = Math.max(
    1,
    PLANETX2_BLOCK3_FRAMES - (ZOOM_START_FRAME + ZOOM_FRAMES) - 2
  );
  const hold = clamp01((frame - (ZOOM_START_FRAME + ZOOM_FRAMES)) / holdFrames);
  const pos = lerp3(OBS_END_POS, ZOOM_END_POS, zU);
  const look = lerp3(OBS_END_LOOK, BRIGHT_POS, zU);
  pos[0] += 0.1 * zU * hold;
  pos[1] += 0.08 * zU * hold;
  pos[2] -= 0.95 * hold;
  return { pos, look };
}

// ---------------------------------------------------------------------------
// Fase 1 (0–110): X2 se oscurece lentamente en penumbra
// ---------------------------------------------------------------------------
const PenumbraScene: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame;
  const t = local / PX_FPS;
  const d = smoothstep(clamp01(local / OBS_CUT_FRAME));
  const cam = block3Camera(frame);

  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={lerp(0.5, 0.22, d)} color="#3c5d8f" />
      <directionalLight
        color="#fff1d6"
        intensity={lerp(2.2, 0.3, d)}
        position={[-6, 5, 7]}
      />
      <directionalLight
        color={PX_CYAN}
        intensity={lerp(2.6, 0.24, d)}
        position={[5, 2.5, -6.5]}
      />
      <directionalLight
        color="#7fb6ff"
        intensity={lerp(0.5, 0.08, d)}
        position={[6, -3, 5]}
      />

      <SpaceNebula t={t} seed={4} />
      <SpaceBackdrop t={t} seed={41} count={2200} spin={0.006} />

      <PlanetX2
        t={t + 13}
        radius={1.05}
        spin={0.1}
        emissiveIntensity={lerp(0.55, 0.05, d)}
        atmosphereOpacity={lerp(0.12, 0.012, d)}
        detail={3}
        seed={1}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// Fase 2/3 (110–450): Observatorio Vera C. Rubin + zoom al punto brillante
// ---------------------------------------------------------------------------
const BrightBeacon: React.FC<{ t: number }> = ({ t }) => {
  const tw = 0.76 + 0.16 * Math.sin(t * 8.2) + 0.08 * Math.sin(t * 13.7 + 1.3);
  const flare = 1 + 0.26 * Math.sin(t * 5.1);
  const halo = 0.8 + 0.2 * Math.sin(t * 6.4);
  return (
    <group position={BRIGHT_POS}>
      {/* Núcleo blanco */}
      <mesh scale={[0.15 * tw, 0.15 * tw, 0.15 * tw]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#fffdf7"
          emissive="#fff6dd"
          emissiveIntensity={1.9}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Halos aditivos (brillo sin oscurecer el fondo) */}
      <mesh scale={[0.32 * tw, 0.32 * tw, 0.32 * tw]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#fff1c8"
          emissive="#ffe9b0"
          emissiveIntensity={1.2}
          transparent
          opacity={0.34}
          roughness={0.9}
          flatShading
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={[0.62 * tw * halo, 0.62 * tw * halo, 0.62 * tw * halo]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color={PX_CYAN}
          emissive={PX_CYAN}
          emissiveIntensity={0.9}
          transparent
          opacity={0.16}
          roughness={0.9}
          flatShading
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={[1.05 * tw * halo, 1.05 * tw * halo, 1.05 * tw * halo]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#4fb8ff"
          emissive="#4fb8ff"
          emissiveIntensity={0.7}
          transparent
          opacity={0.07}
          roughness={0.9}
          flatShading
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Destello en cruz (v2): barra diagonal fina + perpendicular más fina y tenue */}
      <mesh
        rotation={[0, 0, Math.PI / 4]}
        scale={[0.018, 1.34 * tw * flare, 0.018]}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#fffdf7"
          emissive="#fff2cf"
          emissiveIntensity={1.65}
          transparent
          opacity={0.92}
          roughness={0.9}
          flatShading
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh
        rotation={[0, 0, -Math.PI / 4]}
        scale={[1.02 * tw * flare, 0.009, 0.009]}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#ffeccd"
          emissive="#ffe3b0"
          emissiveIntensity={1.35}
          transparent
          opacity={0.42}
          roughness={0.9}
          flatShading
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

interface TwinkleStarSpec {
  pos: [number, number, number];
  base: number;
  speed: number;
  phase: number;
  color: string;
  emissive: string;
}

const TWINKLE_STARS: TwinkleStarSpec[] = (() => {
  const rng = mulberry32(9182);
  const out: TwinkleStarSpec[] = [];
  const palette = [
    { color: "#e8f5ff", emissive: "#d6efff" },
    { color: "#9fe3ff", emissive: PX_CYAN },
    { color: "#ffd08a", emissive: PX_AMBER },
  ];
  // Cercanas al punto brillante (visibles en el zoom)
  for (let i = 0; i < 16; i++) {
    const dx = (rng() * 2 - 1) * 4.2;
    const dy = (rng() * 2 - 1) * 3.4;
    const dz = -1 - rng() * 5;
    if (Math.abs(dx) < 0.55 && Math.abs(dy) < 0.5) continue;
    const c = palette[i % palette.length];
    out.push({
      pos: [BRIGHT_POS[0] + dx, BRIGHT_POS[1] + dy, BRIGHT_POS[2] + dz],
      base: 0.05 + rng() * 0.07,
      speed: 2.2 + rng() * 4.5,
      phase: rng() * 6.28,
      color: c.color,
      emissive: c.emissive,
    });
  }
  // Repartidas por el cielo del observatorio
  for (let i = 0; i < 12; i++) {
    const c = palette[i % palette.length];
    out.push({
      pos: [(rng() * 2 - 1) * 9, 0.5 + rng() * 8, -12 - rng() * 10],
      base: 0.045 + rng() * 0.055,
      speed: 1.8 + rng() * 3.8,
      phase: rng() * 6.28,
      color: c.color,
      emissive: c.emissive,
    });
  }
  return out;
})();

const TwinkleField: React.FC<{ t: number }> = ({ t }) => (
  <>
    {TWINKLE_STARS.map((s, i) => {
      const tw = 0.62 + 0.38 * Math.sin(t * s.speed + s.phase);
      const sc = s.base * (0.72 + 0.5 * Math.abs(tw));
      return (
        <mesh key={i} position={s.pos} scale={[sc, sc, sc]} rotation={[i, i * 0.7, 0]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={s.color}
            emissive={s.emissive}
            emissiveIntensity={0.75 + 0.55 * Math.abs(tw)}
            roughness={0.9}
            flatShading
          />
        </mesh>
      );
    })}
  </>
);

const ScanCone: React.FC<{ obsT: number }> = ({ obsT }) => {
  const sweep = 0.92 * Math.sin((obsT / 3.2) * Math.PI * 2);
  const H = 7.4;
  return (
    <group position={[0.25, 0.42, 0.67]} rotation={[-0.5, 0, 0]}>
      <group rotation={[0, 0, sweep]}>
        {/* Cono exterior ancho */}
        <mesh rotation={[Math.PI, 0, 0]} position={[0, H * 0.5, 0]}>
          <coneGeometry args={[1.65, H, 9, 1, true]} />
          <meshStandardMaterial
            color="#7fe6ff"
            emissive="#55d8ff"
            emissiveIntensity={1.25}
            transparent
            opacity={0.16}
            roughness={0.9}
            flatShading
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Cono interior más brillante */}
        <mesh rotation={[Math.PI, 0, 0]} position={[0, (H * 0.93) * 0.5, 0]}>
          <coneGeometry args={[0.6, H * 0.93, 8, 1, true]} />
          <meshStandardMaterial
            color={PX_ICE}
            emissive={PX_CYAN}
            emissiveIntensity={1.6}
            transparent
            opacity={0.26}
            roughness={0.9}
            flatShading
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Punto de escaneo al final del haz */}
        <mesh position={[0, H * 0.95, 0]}>
          <icosahedronGeometry args={[0.16, 1]} />
          <meshStandardMaterial
            color={PX_ICE}
            emissive={PX_CYAN}
            emissiveIntensity={1.7}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0, H * 0.95, 0]} scale={2.4}>
          <icosahedronGeometry args={[0.16, 1]} />
          <meshStandardMaterial
            color={PX_CYAN}
            emissive={PX_CYAN}
            emissiveIntensity={0.95}
            transparent
            opacity={0.24}
            roughness={0.9}
            flatShading
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
};

const ObservatoryScene: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / PX_FPS;
  const obsT = (frame - OBS_CUT_FRAME) / PX_FPS;
  const cam = block3Camera(frame);
  const beaconPulse = 0.8 + 0.5 * Math.sin(t * 4.2);
  const slitPulse = 0.85 + 0.35 * Math.sin(t * 3.1);

  const domeGeometry = useMemo(
    () => new THREE.SphereGeometry(0.72, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    []
  );

  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={1.05} color="#22375e" />
      <hemisphereLight args={["#33589a", "#0d1830", 0.7]} />
      <directionalLight color={PX_CYAN} intensity={2.1} position={[-5, 4, -6]} />
      <directionalLight color="#a9c2e6" intensity={0.85} position={[4, 2.5, 5]} />
      <directionalLight color={PX_AMBER} intensity={0.35} position={[-4, -1, 4]} />

      <SpaceNebula t={t} seed={6} scale={1.1} />
      <SpaceBackdrop t={t} seed={63} count={3600} spin={0.004} />
      <TwinkleField t={t} />
      <BrightBeacon t={t} />

      {/* Cordillera low-poly en silueta */}
      <group>
        <mesh position={[0, -2.7, -0.4]} rotation={[0.08, 0.5, 0.04]} scale={[3.8, 2.1, 2.4]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#12203c"
            emissive="#0a1730"
            emissiveIntensity={0.3}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[-3.4, -3.05, -0.9]} rotation={[0.1, 0.9, 0.06]} scale={[2.7, 1.55, 2.0]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#0f1b34"
            emissive="#081326"
            emissiveIntensity={0.25}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[3.6, -3.1, -1.0]} rotation={[0.06, 1.3, -0.05]} scale={[2.9, 1.45, 2.1]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#101d38"
            emissive="#081326"
            emissiveIntensity={0.25}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0.25, -0.64, 0.15]}>
          <cylinderGeometry args={[1.35, 1.7, 0.3, 8]} />
          <meshStandardMaterial
            color="#162642"
            emissive="#0a1730"
            emissiveIntensity={0.3}
            roughness={0.9}
            flatShading
          />
        </mesh>
      </group>

      {/* Observatorio Vera C. Rubin */}
      <group position={[0.25, -0.5, 0.15]}>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.82, 0.86, 0.14, 10]} />
          <meshStandardMaterial
            color="#4d6285"
            emissive="#162a49"
            emissiveIntensity={0.35}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <cylinderGeometry args={[0.7, 0.78, 0.62, 10]} />
          <meshStandardMaterial
            color="#7f97b8"
            emissive="#1c3357"
            emissiveIntensity={0.35}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh geometry={domeGeometry} position={[0, 0.62, 0]}>
          <meshStandardMaterial
            color="#c9dcf2"
            emissive="#2c5285"
            emissiveIntensity={0.55}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.72, 0.035, 6, 24]} />
          <meshStandardMaterial
            color="#5d7396"
            emissive="#1c3357"
            emissiveIntensity={0.4}
            roughness={0.9}
            flatShading
          />
        </mesh>
        {/* Ranura oscura del domo */}
        <mesh position={[0, 0.93, 0.54]} rotation={[-0.42, 0, 0]}>
          <boxGeometry args={[0.25, 0.78, 0.12]} />
          <meshStandardMaterial
            color="#0c1730"
            emissive="#091326"
            emissiveIntensity={0.3}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.93, 0.6]} rotation={[-0.42, 0, 0]}>
          <boxGeometry args={[0.11, 0.62, 0.05]} />
          <meshStandardMaterial
            color={PX_CYAN}
            emissive={PX_CYAN}
            emissiveIntensity={slitPulse * 1.4}
            roughness={0.9}
            flatShading
          />
        </mesh>
        {/* Anexo */}
        <mesh position={[-0.95, 0.26, 0.05]}>
          <boxGeometry args={[0.9, 0.52, 0.75]} />
          <meshStandardMaterial
            color="#667d9f"
            emissive="#162a49"
            emissiveIntensity={0.35}
            roughness={0.9}
            flatShading
          />
        </mesh>
        {/* Antena con baliza ámbar */}
        <mesh position={[0.5, 1.15, -0.1]}>
          <cylinderGeometry args={[0.025, 0.02, 1.0, 5]} />
          <meshStandardMaterial
            color="#8ea6c6"
            emissive="#1c3357"
            emissiveIntensity={0.4}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh position={[0.5, 1.68, -0.1]}>
          <icosahedronGeometry args={[0.065, 0]} />
          <meshStandardMaterial
            color={PX_AMBER}
            emissive={PX_AMBER}
            emissiveIntensity={beaconPulse * 1.3}
            roughness={0.9}
            flatShading
          />
        </mesh>
      </group>

      {/* Haz de escaneo cian barriendo en arco */}
      <ScanCone obsT={obsT} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Overlay 2D: etiquetas + penumbra + fundido final
// ---------------------------------------------------------------------------
export const PlanetX2Block3: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / PX_FPS;
  const cam = block3Camera(frame);

  const planetScr = projectPoint([0, 0, 0], cam.pos, cam.look, 42);
  const obsScr = projectPoint(OBS_ANCHOR, cam.pos, cam.look, 42);

  const planetLabelOpacity =
    frame < OBS_CUT_FRAME ? 1 - smoothstep(clamp01((frame - 68) / 40)) : 0;
  const obsLabelScale = popScale(t, 4.0);
  const obsLabelOpacity =
    frame >= OBS_CUT_FRAME
      ? 1 - smoothstep(clamp01((frame - ZOOM_START_FRAME) / 18))
      : 0;

  const penumbra = smoothstep(clamp01(frame / OBS_CUT_FRAME));
  const fade =
    frame >= FADE_START_FRAME
      ? clamp01((frame - FADE_START_FRAME) / (FADE_FRAMES - 1))
      : 0;

  return (
    <AbsoluteFill style={{ background: PX_BG }}>
      <ThreeCanvas
        width={PX_WIDTH}
        height={PX_HEIGHT}
        camera={{ fov: 42, near: 0.1, far: 400, position: [0.1, -0.5, 7.1] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[PX_BG]} />
        {frame < OBS_CUT_FRAME ? (
          <PenumbraScene frame={frame} />
        ) : (
          <ObservatoryScene frame={frame} />
        )}
      </ThreeCanvas>

      {/* Penumbra progresiva sobre X2 (fase 1) */}
      {frame < OBS_CUT_FRAME && (
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 58% 36%, rgba(4,8,18,0.05) 22%, rgba(4,8,18,0.72) 82%)",
            opacity: Math.pow(penumbra, 1.35) * 0.72,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Etiquetas ancladas */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {frame < OBS_CUT_FRAME && (
          <AnchoredLabel
            anchor={planetScr}
            dx={-250}
            dy={342}
            text={"PLANETA X2"}
            accent={PX_ICE}
            fontSize={40}
            scale={1}
            opacity={planetLabelOpacity}
            showAnchor={false}
          />
        )}
        {frame >= OBS_CUT_FRAME && (
          <AnchoredLabel
            anchor={obsScr}
            dx={-262}
            dy={-338}
            text={"OBSERVATORIO\nVERA C. RUBIN"}
            accent={PX_CYAN}
            fontSize={36}
            scale={obsLabelScale}
            opacity={obsLabelOpacity}
            line={false}
            textShadow="0 2px 10px rgba(4,8,18,0.98), 0 0 22px rgba(4,8,18,0.95), 0 1px 2px rgba(4,8,18,1)"
            backdrop="rgba(5,10,24,0.58)"
          />
        )}
      </div>

      {/* Fundido limpio final (últimos 14 frames) */}
      {fade > 0 && (
        <AbsoluteFill
          style={{
            background: PX_BG_DEEP,
            opacity: fade,
            pointerEvents: "none",
          }}
        />
      )}

      <CleanCaption cues={CUES} bottom={220} fontSize={48} />
    </AbsoluteFill>
  );
};
