import React from "react";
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
  HW_BLOCK2_FRAMES,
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
  hash01,
  lerp,
  projectPoint,
  smoothstep,
} from "./hawkingParts";

export const HAWKING_BLOCK2_FRAMES = HW_BLOCK2_FRAMES;
export const HAWKING_BLOCK2_FPS = HW_FPS;
export const HAWKING_BLOCK2_WIDTH = HW_WIDTH;
export const HAWKING_BLOCK2_HEIGHT = HW_HEIGHT;

// Cues estimados (~22 car/s de voz activa + pausas de 0.30 s)
const CUES: CaptionCue[] = [
  {
    startSec: -0.06,
    endSec: 1.84,
    text: "OBVIAMENTE NO SE\nTRAGA LA TIERRA",
  },
  {
    startSec: 1.85,
    endSec: 3.82,
    text: "USARON UN ANÁLOGO ÓPTICO\nQUE FRENA LA LUZ",
  },
  {
    startSec: 3.83,
    endSec: 5.95,
    text: "HASTA CREAR UN HORIZONTE\nDE EVENTOS ARTIFICIAL",
  },
  {
    startSec: 5.96,
    endSec: 8.85,
    text: "Y JUSTO EN ESE LÍMITE\nAPARECIERON PARES\nDE PARTÍCULAS",
  },
  {
    startSec: 8.86,
    endSec: 12.40,
    text: "UNA CAE ATRAPADA,\nY LA OTRA ESCAPA\nCONVERTIDA EN BRILLO",
  },
];

const RING_RADIUS = 1.45;
const CORE_RADIUS = 0.88;

// ---------------------------------------------------------------------------
// Cámara: esquema limpio casi frontal con leve acercamiento
// ---------------------------------------------------------------------------
function block2Camera(t: number): {
  pos: [number, number, number];
  look: [number, number, number];
} {
  const total = HAWKING_BLOCK2_FRAMES / HW_FPS;
  const u = smoothstep(clamp01(t / total));
  return {
    pos: [0.14 * (1 - u), 0.04, lerp(10.75, 10.15, u)],
    look: [0, -0.12, 0],
  };
}

// ---------------------------------------------------------------------------
// Anillo punteado (horizonte de eventos) en el plano XY
// ---------------------------------------------------------------------------
const DottedRing: React.FC<{
  t: number;
  radius: number;
  count: number;
  dot: number;
  color: string;
  emissive: string;
  opacity?: number;
  phase?: number;
  speed?: number;
  z?: number;
}> = ({
  t,
  radius,
  count,
  dot,
  color,
  emissive,
  opacity = 1,
  phase = 0,
  speed = 0.1,
  z = 0,
}) => {
  const rot = phase + t * speed;
  return (
    <group position={[0, 0, z]} rotation={[0, 0, rot]}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2;
        const s = dot * (i % 4 === 0 ? 1.45 : 0.9);
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * radius, Math.sin(a) * radius, 0]}
            rotation={[0, 0, a]}
            scale={[s, s, s]}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={1.25}
              transparent={opacity < 1}
              opacity={opacity}
              roughness={0.9}
              flatShading
            />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Par de partículas: azul cae al centro, ámbar escapa con estela luminosa
// ---------------------------------------------------------------------------
interface ParticlePairProps {
  t: number;
  start: number;
  theta: number;
  seed: number;
}

const PAIR_LIFE = 2.55;
const BLUE_LIFE = 1.65;

const ParticlePair: React.FC<ParticlePairProps> = ({ t, start, theta, seed }) => {
  const local = t - start;
  if (local < 0 || local > PAIR_LIFE) return null;
  const pop = popScale(t, start - 0.08);
  if (pop <= 0.001) return null;

  const rngA = hash01(seed * 13.7 + 3.1);
  const rngB = hash01(seed * 7.9 + 11.3);
  const escapeSpeed = 1.35 + 0.5 * rngA;
  const escapeDrift = 0.42 + 0.28 * rngB;

  // Partícula azul: espiral hacia el centro oscuro y se apaga absorbida
  const uIn = clamp01(local / BLUE_LIFE);
  const aIn = theta + 1.5 * Math.pow(uIn, 1.15);
  const rIn = Math.max(0.03, RING_RADIUS * Math.pow(1 - uIn, 1.25));
  const bluePos: [number, number, number] = [
    Math.cos(aIn) * rIn,
    Math.sin(aIn) * rIn,
    0.55 + 0.15 * Math.sin(uIn * Math.PI),
  ];
  const blueFade = 1 - smoothstep(clamp01((uIn - 0.84) / 0.16));
  const blueScale =
    0.118 * pop * (1 - 0.72 * uIn) * blueFade;
  const blueVisible = local < BLUE_LIFE && blueScale > 0.001;

  // Partícula ámbar: escapa hacia afuera dejando estela
  const uOut = clamp01(local / PAIR_LIFE);
  const aOut = theta + escapeDrift * uOut;
  const rOut = RING_RADIUS + escapeSpeed * Math.pow(uOut, 1.12);
  const amberPos: [number, number, number] = [
    Math.cos(aOut) * rOut,
    Math.sin(aOut) * rOut,
    0.6 + 0.42 * uOut,
  ];
  const amberFade = 1 - smoothstep(clamp01((uOut - 0.76) / 0.24));
  const amberScale =
    0.12 *
    pop *
    (1 + 0.24 * Math.sin(uOut * Math.PI)) *
    amberFade;
  const amberVisible = amberScale > 0.001;

  // Destello de nacimiento en el borde del horizonte
  const flashT = clamp01(local / 0.42);
  const flashVisible = local < 0.42;
  const flashPos: [number, number, number] = [
    Math.cos(theta) * RING_RADIUS,
    Math.sin(theta) * RING_RADIUS,
    0.52,
  ];

  // Estela de la partícula ámbar (posiciones pasadas deterministas)
  const trailCount = 9;
  const trails = Array.from({ length: trailCount }).map((_, k) => {
    const uPast = Math.max(0, uOut - (k + 1) * 0.032);
    const aPast = theta + escapeDrift * uPast;
    const rPast = RING_RADIUS + escapeSpeed * Math.pow(uPast, 1.12);
    return {
      pos: [
        Math.cos(aPast) * rPast,
        Math.sin(aPast) * rPast,
        0.6 + 0.42 * uPast,
      ] as [number, number, number],
      s: 0.085 * (1 - k / (trailCount + 1)) * amberFade * (0.5 + 0.5 * pop),
      o: 0.52 * (1 - k / (trailCount + 1)) * amberFade,
    };
  });

  // Estela corta azul hacia el centro
  const blueTrail = Array.from({ length: 4 }).map((_, k) => {
    const uPast = Math.max(0, uIn - (k + 1) * 0.045);
    const aPast = theta + 1.5 * Math.pow(uPast, 1.15);
    const rPast = Math.max(0.03, RING_RADIUS * Math.pow(1 - uPast, 1.25));
    return {
      pos: [
        Math.cos(aPast) * rPast,
        Math.sin(aPast) * rPast,
        0.55 + 0.15 * Math.sin(uPast * Math.PI),
      ] as [number, number, number],
      s: 0.07 * (1 - k / 6) * blueFade * (1 - 0.6 * uIn),
      o: 0.4 * (1 - k / 5) * blueFade,
    };
  });

  return (
    <group>
      {flashVisible && (
        <mesh
          position={flashPos}
          rotation={[0, 0, t * 1.4]}
          scale={[0.12 + 0.36 * flashT, 0.12 + 0.36 * flashT, 1]}
        >
          <torusGeometry args={[1, 0.11, 5, 20]} />
          <meshStandardMaterial
            color={HW_ICE}
            emissive={HW_CYAN}
            emissiveIntensity={1.4}
            transparent
            opacity={0.72 * (1 - flashT)}
            roughness={0.9}
            flatShading
            depthWrite={false}
          />
        </mesh>
      )}

      {blueVisible && (
        <group position={bluePos}>
          {blueTrail.map((g, k) =>
            g.s > 0.001 ? (
              <mesh key={k} position={[g.pos[0] - bluePos[0], g.pos[1] - bluePos[1], g.pos[2] - bluePos[2]]} scale={[g.s, g.s, g.s]}>
                <octahedronGeometry args={[1, 0]} />
                <meshStandardMaterial
                  color={HW_BLUE}
                  emissive={HW_BLUE}
                  emissiveIntensity={0.95}
                  transparent
                  opacity={g.o}
                  roughness={0.9}
                  flatShading
                  depthWrite={false}
                />
              </mesh>
            ) : null
          )}
          <mesh rotation={[t * 1.1, t * 0.8, 0]} scale={[blueScale, blueScale, blueScale]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color="#5aa4ff"
              emissive="#2f7dff"
              emissiveIntensity={1.35}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh scale={[blueScale * 2.1, blueScale * 2.1, blueScale * 2.1]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={HW_BLUE}
              emissive={HW_BLUE}
              emissiveIntensity={0.9}
              transparent
              opacity={0.22 * blueFade}
              roughness={0.9}
              flatShading
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {amberVisible && (
        <group position={amberPos}>
          {trails.map((g, k) =>
            g.s > 0.001 ? (
              <mesh
                key={k}
                position={[g.pos[0] - amberPos[0], g.pos[1] - amberPos[1], g.pos[2] - amberPos[2]]}
                rotation={[k * 0.5, k * 0.3, 0]}
                scale={[g.s, g.s, g.s]}
              >
                <octahedronGeometry args={[1, 0]} />
                <meshStandardMaterial
                  color={k % 2 === 0 ? HW_GOLD : HW_ORANGE}
                  emissive={HW_AMBER}
                  emissiveIntensity={1.2}
                  transparent
                  opacity={g.o}
                  roughness={0.9}
                  flatShading
                  depthWrite={false}
                />
              </mesh>
            ) : null
          )}
          <mesh rotation={[t * 1.2, t * 0.9, 0]} scale={[amberScale, amberScale, amberScale]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              color={HW_GOLD}
              emissive={HW_AMBER}
              emissiveIntensity={1.55}
              roughness={0.9}
              flatShading
            />
          </mesh>
          <mesh scale={[amberScale * 2.4, amberScale * 2.4, amberScale * 2.4]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={HW_AMBER}
              emissive={HW_AMBER}
              emissiveIntensity={1.1}
              transparent
              opacity={0.28 * amberFade}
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
// Pares: tiempos y ángulos repartidos alrededor del horizonte
// ---------------------------------------------------------------------------
const PAIRS = [
  { start: 0.0, theta: -2.35, seed: 1 },
  { start: 1.2, theta: 0.55, seed: 2 },
  { start: 2.4, theta: 2.6, seed: 3 },
  { start: 3.6, theta: -0.55, seed: 4 },
  { start: 4.8, theta: 3.65, seed: 5 },
  { start: 6.0, theta: -1.55, seed: 6 },
  { start: 7.2, theta: 1.15, seed: 7 },
  { start: 8.4, theta: -2.75, seed: 8 },
  { start: 9.6, theta: 2.05, seed: 9 },
  { start: 10.75, theta: -0.15, seed: 10 },
];

// ---------------------------------------------------------------------------
// Escena 3D
// ---------------------------------------------------------------------------
const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cam = block2Camera(t);
  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={0.7} color="#33456e" />
      <directionalLight color="#fff1d6" intensity={1.55} position={[-5, 5, 7]} />
      <directionalLight color={HW_CYAN} intensity={2.0} position={[5, -2, 4.5]} />
      <directionalLight color={HW_BLUE} intensity={0.6} position={[0, 5, -6]} />

      <SpaceNebula t={t} seed={5} />
      <SpaceBackdrop t={t} seed={29} count={1900} spin={0.004} />

      {/* Anillos guía exteriores muy tenues */}
      <group position={[0, 0, -0.05]}>
        <mesh>
          <torusGeometry args={[1.83, 0.012, 4, 72]} />
          <meshStandardMaterial
            color={HW_CYAN}
            emissive={HW_CYAN}
            emissiveIntensity={0.8}
            transparent
            opacity={0.24}
            roughness={0.9}
            flatShading
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[2.12, 0.01, 4, 72]} />
          <meshStandardMaterial
            color={HW_BLUE}
            emissive={HW_BLUE}
            emissiveIntensity={0.8}
            transparent
            opacity={0.16}
            roughness={0.9}
            flatShading
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Anillo punteado: HORIZONTE DE EVENTOS */}
      <DottedRing
        t={t}
        radius={RING_RADIUS}
        count={48}
        dot={0.045}
        color={HW_ICE}
        emissive={HW_CYAN}
        speed={0.12}
        z={0.12}
      />
      <DottedRing
        t={t}
        radius={1.86}
        count={36}
        dot={0.028}
        color="#8fc7ff"
        emissive={HW_BLUE}
        opacity={0.42}
        phase={0.3}
        speed={-0.05}
        z={0.02}
      />

      {/* Centro oscuro esquemático */}
      <HawkingVortex
        t={t}
        radius={CORE_RADIUS}
        haloStrength={0.5}
        amberGlint={0}
        spin={0.3}
        showAccretion={false}
      />

      {/* Pares de partículas naciendo en el borde */}
      {PAIRS.map((p) => (
        <ParticlePair
          key={p.seed}
          t={t}
          start={p.start}
          theta={p.theta}
          seed={p.seed}
        />
      ))}
    </>
  );
};

export const HawkingBlock2: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / HW_FPS;
  const cam = block2Camera(t);

  const ringTop = projectPoint([0, RING_RADIUS, 0], cam.pos, cam.look, 42);
  const targetX = Math.min(810, Math.max(270, ringTop.x));
  const targetY = Math.min(600, Math.max(420, ringTop.y - 120));
  const labelScale = popScale(t, 0.22);

  return (
    <AbsoluteFill style={{ background: HW_BG }}>
      <ThreeCanvas
        width={HW_WIDTH}
        height={HW_HEIGHT}
        camera={{ fov: 42, near: 0.1, far: 400, position: [0.14, 0.04, 10.75] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[HW_BG]} />
        <Scene t={t} />
      </ThreeCanvas>

      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <AnchoredLabel
          anchor={ringTop}
          dx={targetX - ringTop.x}
          dy={targetY - ringTop.y}
          text={"HORIZONTE DE EVENTOS"}
          accent={HW_CYAN}
          fontSize={34}
          scale={labelScale}
          showAnchor
          backdrop="rgba(5,10,24,0.72)"
        />
      </div>

      <CleanCaption cues={CUES} bottom={240} fontSize={46} />
    </AbsoluteFill>
  );
};
