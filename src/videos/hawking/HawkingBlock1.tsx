import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { popScale } from "../../lib/lemo/motion";
import {
  AnchoredLabel,
  CameraAt,
  HW_AMBER,
  HW_BG,
  HW_BLOCK1_FRAMES,
  HW_BLUE,
  HW_CYAN,
  HW_FONT,
  HW_FPS,
  HW_HEIGHT,
  HW_ICE,
  HW_SHADOW,
  HW_WHITE,
  HW_WIDTH,
  HawkingVortex,
  SpaceBackdrop,
  SpaceNebula,
  clamp01,
  hash01,
  lerp,
  lerp3,
  projectPoint,
  smoothstep,
} from "./hawkingParts";

export const HAWKING_BLOCK1_FRAMES = HW_BLOCK1_FRAMES;
export const HAWKING_BLOCK1_FPS = HW_FPS;
export const HAWKING_BLOCK1_WIDTH = HW_WIDTH;
export const HAWKING_BLOCK1_HEIGHT = HW_HEIGHT;

// Cues sincronizados con la voz recortada (estimación calibrada ~22 car/s + pausas 0.30 s)
const CUES: CaptionCue[] = [
  {
    startSec: -0.06,
    endSec: 2.02,
    text: "CREARON UN AGUJERO NEGRO\nEN UN LABORATORIO",
  },
  {
    startSec: 2.30,
    endSec: 4.95,
    text: "ES LA SEÑAL MÁS RECIENTE\nDE QUE STEPHEN HAWKING\nTENÍA RAZÓN",
  },
  {
    startSec: 4.98,
    endSec: 7.95,
    text: "SOBRE UNO DE LOS MISTERIOS\nMÁS GRANDES DEL UNIVERSO",
  },
];

const VORTEX_RADIUS = 0.72;

// ---------------------------------------------------------------------------
// Cámara: primer plano del prisma/vórtice y dolly-out + órbita suave (f120→final)
// ---------------------------------------------------------------------------
function block1Camera(t: number): {
  pos: [number, number, number];
  look: [number, number, number];
} {
  const total = (HAWKING_BLOCK1_FRAMES - 1) / HW_FPS;
  const early = smoothstep(clamp01(t / 4.0));
  const dolly = smoothstep(clamp01((t - 4.0) / Math.max(0.5, total - 4.0 - 0.12)));
  const angle = lerp(0.02, 0.26, dolly);
  const dist = lerp(7.05, 10.75, dolly);
  const startPos: [number, number, number] = [
    Math.sin(angle) * dist + 0.07 * (1 - early),
    0.14 + 0.28 * dolly,
    Math.cos(angle) * dist,
  ];
  const endLook: [number, number, number] = [0.04 * dolly, -0.3, 0];
  return {
    pos: startPos,
    look: lerp3([0.0, -0.16, 0], endLook, dolly),
  };
}

// ---------------------------------------------------------------------------
// Ondas azules sutiles absorbidas por el vórtice
// ---------------------------------------------------------------------------
const InfallWaves: React.FC<{ t: number; radius: number }> = ({ t, radius }) => {
  const WAVE_COUNT = 5;
  return (
    <group position={[0, 0, 0.18]}>
      {Array.from({ length: WAVE_COUNT }).map((_, i) => {
        const phase = (t * 0.42 + i / WAVE_COUNT) % 1;
        const r = lerp(3.15 * radius, 1.08 * radius, phase);
        const opacity = Math.sin(Math.PI * phase) * 0.5;
        return (
          <mesh key={`w${i}`} rotation={[0.08, 0, 0]}>
            <torusGeometry args={[r, 0.018 * radius, 4, 44]} />
            <meshStandardMaterial
              color={HW_CYAN}
              emissive={HW_CYAN}
              emissiveIntensity={1.25}
              transparent
              opacity={opacity}
              roughness={0.9}
              flatShading
              depthWrite={false}
            />
          </mesh>
        );
      })}
      {Array.from({ length: 12 }).map((_, i) => {
        const phase = (t * 0.3 + i / 12 + hash01(i * 3.1) * 0.18) % 1;
        const angle = i * 2.399 + t * 0.55 + phase * 0.9;
        const r = lerp(3.3 * radius, 1.12 * radius, phase);
        const s =
          (0.045 + 0.03 * hash01(i * 7.7 + 2)) *
          radius *
          (0.35 + 0.65 * (1 - phase));
        const opacity = Math.sin(Math.PI * phase) * 0.85;
        return (
          <mesh
            key={`p${i}`}
            position={[
              Math.cos(angle) * r,
              Math.sin(angle) * r * 0.88,
              0.22 + 0.35 * Math.sin(i * 1.7),
            ]}
            rotation={[i * 0.6 + t * 0.7, angle, 0]}
            scale={[s, s, s]}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={HW_ICE}
              emissive={HW_BLUE}
              emissiveIntensity={1.15}
              transparent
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
// Cámara de vacío / prisma oscuro low-poly alrededor del vórtice
// ---------------------------------------------------------------------------
const HEX_ANGLES = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3 + Math.PI / 6);

const PrismChamber: React.FC<{ t: number }> = ({ t }) => {
  const pulse = 0.7 + 0.3 * Math.sin(t * 1.8);
  return (
    <group>
      {/* Marco hexagonal exterior (cámara de vacío) */}
      <mesh position={[0, 0, -0.42]}>
        <torusGeometry args={[1.68, 0.09, 4, 6]} />
        <meshStandardMaterial
          color="#2b4168"
          emissive="#10213d"
          emissiveIntensity={0.55}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Aro interior cian */}
      <mesh position={[0, 0, -0.28]} rotation={[0, 0, Math.PI / 6]}>
        <torusGeometry args={[1.5, 0.03, 4, 6]} />
        <meshStandardMaterial
          color={HW_CYAN}
          emissive={HW_CYAN}
          emissiveIntensity={0.9}
          transparent
          opacity={0.5 * pulse}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Prismas oscuros en los vértices */}
      {HEX_ANGLES.map((a, i) => {
        const rr = 1.68;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * rr, Math.sin(a) * rr, -0.32]}
            rotation={[0.2, 0.1, a + Math.PI / 2]}
            scale={[0.85, 1.7, 0.85]}
          >
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? "#4b7fbd" : "#64c8e8"}
              emissive={i % 2 === 0 ? "#1b416e" : HW_CYAN}
              emissiveIntensity={i % 2 === 0 ? 0.55 : 0.75}
              roughness={0.9}
              flatShading
            />
          </mesh>
        );
      })}
      {/* Base / pedestal de laboratorio */}
      <mesh position={[0, -2.28, -0.42]}>
        <cylinderGeometry args={[1.05, 1.26, 0.34, 6]} />
        <meshStandardMaterial
          color="#15233f"
          emissive="#0b1730"
          emissiveIntensity={0.45}
          roughness={0.9}
          flatShading
        />
      </mesh>
      <mesh position={[0, -2.06, -0.42]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.98, 0.035, 4, 6]} />
        <meshStandardMaterial
          color={HW_CYAN}
          emissive={HW_CYAN}
          emissiveIntensity={1.0}
          transparent
          opacity={0.55}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Tres soportes verticales ocultos tras el marco */}
      {[0, 1, 2].map((i) => {
        const a = HEX_ANGLES[i * 2] + Math.PI / 6;
        return (
          <mesh
            key={`s${i}`}
            position={[Math.cos(a) * 1.68, -1.0, -0.55]}
            rotation={[0, 0, -a + Math.PI / 2]}
          >
            <boxGeometry args={[0.09, 1.0, 0.09]} />
            <meshStandardMaterial
              color="#1c2e4f"
              emissive="#0b1730"
              emissiveIntensity={0.35}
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
// Escena 3D
// ---------------------------------------------------------------------------
const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cam = block1Camera(t);
  const amberGlint = 0.88 * smoothstep(clamp01((t - 4.25) / 1.7));
  const haloStrength = lerp(0.85, 1.08, smoothstep(clamp01((t - 4.0) / 2.6)));

  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={0.62} color="#3c5d8f" />
      <directionalLight color="#fff1d6" intensity={2.1} position={[-6, 5, 7]} />
      <directionalLight color={HW_CYAN} intensity={2.5} position={[5, 2.5, -6.5]} />
      <directionalLight color={HW_BLUE} intensity={0.55} position={[6, -3, 5]} />
      <pointLight color={HW_AMBER} intensity={0.85 * amberGlint} position={[2.4, 1.1, 2.2]} />

      <SpaceNebula t={t} seed={3} />
      <SpaceBackdrop t={t} seed={17} count={2200} spin={0.007} />

      <PrismChamber t={t} />

      <group position={[0, 0, 0.12]}>
        <InfallWaves t={t} radius={VORTEX_RADIUS} />
        <HawkingVortex
          t={t}
          radius={VORTEX_RADIUS}
          haloStrength={haloStrength}
          amberGlint={amberGlint}
          spin={0.42}
        />
      </group>
    </>
  );
};

const TitleOverlay: React.FC<{ t: number }> = ({ t }) => {
  const scale = popScale(t, -0.22);
  return (
    <div
      style={{
        position: "absolute",
        top: 122,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `scale(${scale})`,
        transformOrigin: "50% 0%",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          color: HW_WHITE,
          fontFamily: HW_FONT,
          fontWeight: 900,
          fontSize: 70,
          lineHeight: 1.03,
          letterSpacing: -2,
          textAlign: "center",
          whiteSpace: "pre-line",
          textShadow: HW_SHADOW,
          padding: "0 40px",
        }}
      >
        {"¿Un agujero negro\nen un laboratorio?"}
      </div>
      <div
        style={{
          marginTop: 20,
          width: 132,
          height: 6,
          borderRadius: 3,
          background: `linear-gradient(90deg, ${HW_CYAN}, ${HW_AMBER})`,
          boxShadow: "0 0 18px rgba(111,227,255,0.45)",
        }}
      />
    </div>
  );
};

export const HawkingBlock1: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / HW_FPS;
  const cam = block1Camera(t);

  const haloAnchor = projectPoint([0.84, -0.36, 0.12], cam.pos, cam.look, 42);

  const labelScale = popScale(t, 5.2);
  const targetX = Math.min(760, Math.max(280, haloAnchor.x + 140));
  const targetY = Math.min(1225, Math.max(1110, haloAnchor.y + 185));
  const dx = targetX - haloAnchor.x;
  const dy = targetY - haloAnchor.y;

  return (
    <AbsoluteFill style={{ background: HW_BG }}>
      <ThreeCanvas
        width={HW_WIDTH}
        height={HW_HEIGHT}
        camera={{ fov: 42, near: 0.1, far: 400, position: [0.08, 0.14, 7.05] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[HW_BG]} />
        <Scene t={t} />
      </ThreeCanvas>

      {/* Etiquetas ancladas */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <AnchoredLabel
          anchor={haloAnchor}
          dx={dx}
          dy={dy}
          text={"ANÁLOGO ÓPTICO"}
          accent={HW_CYAN}
          fontSize={36}
          scale={labelScale}
          showAnchor
          backdrop="rgba(5,10,24,0.66)"
        />
      </div>

      <TitleOverlay t={t} />
      <CleanCaption cues={CUES} bottom={240} fontSize={48} />
    </AbsoluteFill>
  );
};
