import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { clamp01, popScale } from "../../lib/lemo/motion";
import {
  BB_BLUE_WAVE,
  BB_BULB,
  BB_GREEN,
  BB_RED_WAVE,
  BB_SKY,
  BB_WATER,
  BB_WATER_DEEP,
  BB_YELLOW,
  Boat,
  CameraAt,
  DayLights,
  PopArrow,
  WaterSurface,
  WaveArc,
  smoothstep,
} from "./bulbBowParts";

export const BULBBOW_BLOCK2_FRAMES = 420;
export const BULBBOW_BLOCK2_FPS = 30;
export const BULBBOW_BLOCK2_WIDTH = 1080;
export const BULBBOW_BLOCK2_HEIGHT = 1920;

const CUES: CaptionCue[] = [
  { startSec: 0.25, endSec: 5.7, text: "EL BULBO AVANZA PRIMERO" },
  { startSec: 6.2, endSec: 10.95, text: "LAS DOS OLAS SE CANCELAN" },
  { startSec: 11.15, endSec: 13.75, text: "AGUA CALMA, MÁS AVANCE" },
];

// ---------------------------------------------------------------------------
// Escena 4 (15–21 s): agua semitransparente revela el bulbo adelantado
// ---------------------------------------------------------------------------
const SceneReveal: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const u = smoothstep(local / 155);
  const boatX = -2.3 + 3.15 * u;
  const camX = boatX * 0.55;
  const glow = 0.35 + 0.2 * (0.5 + 0.5 * Math.sin(t * 3.2));

  return (
    <>
      <DayLights />
      <CameraAt
        position={[camX + 0.15, 1.45, 8.3]}
        look={[boatX + 0.85, -0.18, 0]}
        fov={48}
      />
      {/* Fondo marino para dar profundidad bajo el agua translúcida */}
      <mesh position={[0, -1.85, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 80]} />
        <meshStandardMaterial color={BB_WATER_DEEP} roughness={0.9} flatShading />
      </mesh>
      <WaterSurface t={t} color={BB_WATER} opacity={0.42} />
      <Boat kind="bulb" x={boatX} z={0} t={t} bulbGlow={glow} />
      {/* Luz cálida bajo el agua resaltando el bulbo */}
      <pointLight
        position={[boatX + 2.7, -0.15, 1.2]}
        color={BB_BULB}
        intensity={7 + 4 * glow}
        distance={6.5}
        decay={2}
      />
      {/* Pequeña flecha de avance sobre el bulbo, entra con popScale */}
      <PopArrow
        t={t}
        start={0.9}
        position={[boatX + 1.4, 1.55, 0.2]}
        direction={[1, 0, 0]}
        color={BB_YELLOW}
        length={1.3}
        shaftRadius={0.11}
        headRadius={0.26}
        headLength={0.38}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 5 (21–29 s): clímax cenital — olas azul y roja en fase opuesta
// ---------------------------------------------------------------------------
const SceneCalm: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const bf = smoothstep(local / 130);
  // Ligeramente a la izquierda para que los arcos quepan completos a la derecha
  const boatX = -2.8 + 1.5 * bf;
  const calm = 0.88 * smoothstep((local - 105) / 48);

  // Los arcos de onda se desvanecen cuando ambas olas se cancelan
  const fade = 1 - smoothstep((local - 100) / 44);
  const bulbSrcX = boatX + 2.95;
  const straightSrcX = boatX + 2.5;
  // Punto medio entre ambos focos = donde se cancelan las ondas
  const cancelX = (bulbSrcX + straightSrcX) / 2;

  const flashScale = popScale(t, 4.05);
  const flashFade = 1 - 0.35 * clamp01((t - 4.05 - 0.5) / 1.8);

  return (
    <>
      <DayLights shadowRange={26} />
      <CameraAt
        position={[1.0, 20.0, 5.2]}
        look={[1.2, 0.2, 0.15]}
        fov={54}
      />
      <WaterSurface t={t} calm={calm} width={90} depth={70} segX={64} segZ={48} />
      <Boat kind="bulb" x={boatX} z={-1.55} t={t} bulbGlow={0.45} />
      <Boat kind="straight" x={boatX} z={1.55} t={t} />

      {/* Olas azules del bulbo */}
      {fade > 0.01 &&
        [0, 1, 2].map((k) => {
          const phase = (t * 0.52 + k * 0.34) % 1;
          const radius = 0.75 + phase * 3.25;
          const opacity = (1 - phase * 0.6) * fade * 0.85;
          return (
            <WaveArc
              key={`blue-${k}`}
              position={[bulbSrcX, 0.44, -1.55]}
              radius={radius}
              color={BB_BLUE_WAVE}
              opacity={opacity}
              spread={0.72}
            />
          );
        })}

      {/* Olas rojas de la proa recta */}
      {fade > 0.01 &&
        [0, 1, 2].map((k) => {
          const phase = (t * 0.52 + k * 0.34 + 0.5) % 1;
          const radius = 0.75 + phase * 3.25;
          const opacity = (1 - phase * 0.6) * fade * 0.85;
          return (
            <WaveArc
              key={`red-${k}`}
              position={[straightSrcX, 0.44, 1.55]}
              radius={radius}
              color={BB_RED_WAVE}
              opacity={opacity}
              spread={0.72}
            />
          );
        })}

      {/* Destello de cancelación en el punto de encuentro */}
      {flashScale > 0.01 && (
        <group
          position={[cancelX, 0.6, 0]}
          rotation={[0, Math.PI / 4, 0]}
          scale={[flashScale * flashFade * 1.25, 1, flashScale * flashFade * 1.25]}
        >
          <mesh>
            <boxGeometry args={[0.95, 0.07, 0.2]} />
            <meshStandardMaterial
              color={BB_YELLOW}
              emissive={BB_YELLOW}
              emissiveIntensity={0.35}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.95, 0.07, 0.2]} />
            <meshStandardMaterial
              color={BB_YELLOW}
              emissive={BB_YELLOW}
              emissiveIntensity={0.35}
              roughness={0.9}
              flatShading
            />
          </mesh>
        </group>
      )}

      {/* Flecha verde de avance: delante del bulbo, sin tapar el barco */}
      <PopArrow
        t={t}
        start={4.75}
        position={[boatX + 4.2, 2.15, -1.55]}
        direction={[1, 0, 0]}
        color={BB_GREEN}
        length={2.35}
        shaftRadius={0.22}
        headRadius={0.54}
        headLength={0.82}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
export const BulbBowBlock2: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 4 : 5;
  const local = scene === 4 ? frame : frame - 180;

  return (
    <AbsoluteFill style={{ background: BB_SKY }}>
      <ThreeCanvas
        width={BULBBOW_BLOCK2_WIDTH}
        height={BULBBOW_BLOCK2_HEIGHT}
        shadows
        camera={{ fov: 48, near: 0.1, far: 160, position: [-1.0, 1.45, 8.3] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[BB_SKY]} />
        <fog attach="fog" args={[BB_SKY, 45, 130]} />
        {scene === 4 && <SceneReveal local={local} />}
        {scene === 5 && <SceneCalm local={local} />}
      </ThreeCanvas>
      <CleanCaption cues={CUES} bottom={210} fontSize={56} />
    </AbsoluteFill>
  );
};
