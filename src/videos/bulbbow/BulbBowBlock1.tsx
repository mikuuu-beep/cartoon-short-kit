import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { popScale } from "../../lib/lemo/motion";
import {
  BB_ARROW_RED,
  BB_RED_WAVE,
  BB_SKY,
  Boat,
  BlueprintBoard,
  BoatWake,
  CameraAt,
  DayLights,
  Dock,
  EngineerActor,
  FoamBurst,
  PopArrow,
  RivalActor,
  WaterSurface,
  WaveWall,
  smoothstep,
} from "./bulbBowParts";

export const BULBBOW_BLOCK1_FRAMES = 450;
export const BULBBOW_FPS = 30;
export const BULBBOW_WIDTH = 1080;
export const BULBBOW_HEIGHT = 1920;

const CUES: CaptionCue[] = [
  { startSec: 0, endSec: 2.95, text: "LE PUSIERON UNA\nNARIZ RARA" },
  { startSec: 3.25, endSec: 8.7, text: "PROA RECTA vs.\nBULBO DE PROA" },
  { startSec: 9.25, endSec: 14.75, text: "LA OLA FRENA\nLA PROA RECTA" },
];

// Islotes low-poly de fondo (decoración lejana)
const FarIslets: React.FC = () => (
  <>
    <mesh position={[-10, 0.5, -16]} rotation={[0.2, 0.5, 0.1]} scale={[3.2, 1.3, 2]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#7fa37a" roughness={0.9} flatShading />
    </mesh>
    <mesh position={[12, 0.4, -19]} rotation={[0.1, 1.1, 0.2]} scale={[3.8, 1.1, 2.4]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#b08968" roughness={0.9} flatShading />
    </mesh>
    <mesh position={[1, 0.2, -24]} rotation={[0.2, 0.3, 0]} scale={[5.5, 1.0, 2.6]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#6f9b85" roughness={0.9} flatShading />
    </mesh>
  </>
);

// ---------------------------------------------------------------------------
// Escena 1 (0–3 s): gancho — proa recta chocando contra una ola grande
// ---------------------------------------------------------------------------
const SceneHook: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const impact = 1.1;
  const approach = smoothstep(local / 34);
  const recoil = smoothstep((local - 34) / 28);
  const boatX = -2.7 + 3.0 * approach - 0.5 * recoil;

  return (
    <>
      <DayLights />
      <CameraAt
        position={[3.7, 1.75, 9.4]}
        look={[1.7, 1.4, 0.1]}
        fov={46}
        shake={{ time: t, hit: impact, amp: 0.12 }}
      />
      <WaterSurface t={t} />
      <FarIslets />
      <WaveWall position={[2.55, 0, -0.9]} scale={0.65} />
      <Boat kind="straight" x={boatX} z={0.2} t={t} />
      <FoamBurst position={[2.3, 1.15, 0.9]} t={t} start={1.02} size={0.85} />
      <FoamBurst position={[2.1, 0.65, 0.85]} t={t} start={1.1} size={0.55} />
      {/* Salpicadura que sube tras el impacto */}
      <mesh
        position={[2.4, 2.0 + 0.45 * recoil, 0.7]}
        scale={popScale(t, 1.05)}
      >
        <icosahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color="#eefaff"
          emissive="#eefaff"
          emissiveIntensity={0.22}
          roughness={0.9}
          flatShading
        />
      </mesh>
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 2 (3–9 s): lado a lado (recta vs. bulbo) + personajes con el plano
// ---------------------------------------------------------------------------
const SceneCompare: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const bob = Math.sin(t * 1.6) * 0.06;

  const engineerPose = {
    torsoRot: [0.05, 0, 0] as [number, number, number],
    headRot: [0.04 + bob * 0.5, 0.18, 0] as [number, number, number],
    rightArmRot: [-0.85, 0, 0.2] as [number, number, number],
    rightForearmRot: [-0.95, 0, 0] as [number, number, number],
    leftArmRot: [-0.7, 0, -0.22] as [number, number, number],
    leftForearmRot: [-0.9, 0, 0] as [number, number, number],
  };
  const rivalPose = {
    torsoRot: [bob * 0.4, 0, 0] as [number, number, number],
    headRot: [0.02, 0.16, 0.05] as [number, number, number],
    rightArmRot: [-0.25, 0, 0.55] as [number, number, number],
    rightForearmRot: [-1.0, 0, 0] as [number, number, number],
    leftArmRot: [-0.2, 0, -0.35] as [number, number, number],
    leftForearmRot: [-0.85, 0, 0] as [number, number, number],
  };

  const blueprintScale = 0.88 * popScale(t, 0.35);
  const straightX = -1.45 + Math.sin(t * 0.8) * 0.1;
  const bulbX = 1.0 + Math.sin(t * 0.8 + 1.1) * 0.1;

  return (
    <>
      <DayLights shadowRange={30} />
      <CameraAt
        position={[1.9, 7.4, 15.4]}
        look={[0.7, 1.25, -0.7]}
        fov={46}
      />
      <WaterSurface t={t} width={120} depth={90} />
      <FarIslets />
      {/* Embarcaciones lado a lado, una más cerca que la otra */}
      <Boat kind="straight" x={straightX} z={-0.4} t={t} scale={0.88} />
      <Boat kind="bulb" x={bulbX} z={-3.1} t={t} scale={0.88} bulbGlow={0.3} />
      <BoatWake kind="straight" x={straightX} z={-0.4} t={t} />
      <BoatWake kind="bulb" x={bulbX} z={-3.1} t={t} />

      {/* Muelle y personajes en primer plano */}
      <Dock position={[0, 0.55, 4.0]} width={6.6} depth={2.5} />
      <EngineerActor
        position={[-1.35, 0.55, 4.25]}
        rotation={[0, 0.28, 0]}
        pose={engineerPose}
        mouthOpen={0.55}
      />
      <RivalActor
        position={[1.35, 0.55, 4.2]}
        rotation={[0, -0.3, 0]}
        pose={rivalPose}
        mouthOpen={0.68}
      />
      {blueprintScale > 0.01 && (
        <BlueprintBoard
          position={[0.02, 1.68, 4.3]}
          rotation={[0.05, 0.08, -0.05]}
          scale={blueprintScale}
        />
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 3 (9–15 s): cámara a ras de agua; ola roja frena la proa recta
// ---------------------------------------------------------------------------
const SceneRedWave: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const push = smoothstep(local / 46);
  const blocked = smoothstep((local - 44) / 120);
  const boatX = -2.4 + 2.6 * push - 0.55 * blocked;

  return (
    <>
      <DayLights />
      <CameraAt
        position={[3.3, 1.35, 10.4]}
        look={[1.4, 1.85, 0.1]}
        fov={47}
      />
      <WaterSurface t={t} />
      <FarIslets />
      <WaveWall
        position={[2.55, 0, -0.9]}
        scale={0.65}
        color={BB_RED_WAVE}
        crestColor="#ffe0d4"
      />
      <Boat kind="straight" x={boatX} z={0.15} t={t} />
      <FoamBurst position={[2.3, 0.95, 0.9]} t={t} start={1.3} size={0.62} />
      <FoamBurst
        position={[2.25, 0.6, 0.82]}
        t={t}
        start={1.42}
        size={0.45}
        color="#ffe0d4"
      />
      {/* Flechas hacia atrás que empujan la proa, entran con popScale() */}
      <PopArrow
        t={t}
        start={1.45}
        position={[0.3, 3.1, 0.95]}
        direction={[-1, 0.16, 0.05]}
        color={BB_ARROW_RED}
        length={1.55}
        shaftRadius={0.16}
        headRadius={0.36}
        headLength={0.52}
      />
      <PopArrow
        t={t}
        start={1.95}
        position={[-0.3, 3.9, 1.0]}
        direction={[-1, 0.18, 0.04]}
        color="#ff8a3d"
        length={1.75}
        shaftRadius={0.17}
        headRadius={0.38}
        headLength={0.55}
      />
      <PopArrow
        t={t}
        start={2.45}
        position={[0.95, 4.65, 0.85]}
        direction={[-1, 0.2, 0.02]}
        color="#ffd166"
        length={1.45}
        shaftRadius={0.15}
        headRadius={0.34}
        headLength={0.48}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
export const BulbBowBlock1: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 90 ? 1 : frame < 270 ? 2 : 3;
  const local = scene === 1 ? frame : scene === 2 ? frame - 90 : frame - 270;

  return (
    <AbsoluteFill style={{ background: BB_SKY }}>
      <ThreeCanvas
        width={BULBBOW_WIDTH}
        height={BULBBOW_HEIGHT}
        shadows
        camera={{ fov: 52, near: 0.1, far: 160, position: [4.6, 2.55, 8.8] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[BB_SKY]} />
        <fog attach="fog" args={[BB_SKY, 45, 130]} />
        {scene === 1 && <SceneHook local={local} />}
        {scene === 2 && <SceneCompare local={local} />}
        {scene === 3 && <SceneRedWave local={local} />}
      </ThreeCanvas>
      <CleanCaption cues={CUES} bottom={210} fontSize={56} />
    </AbsoluteFill>
  );
};
