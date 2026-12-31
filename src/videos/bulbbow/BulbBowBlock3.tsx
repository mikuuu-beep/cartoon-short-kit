import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { popScale } from "../../lib/lemo/motion";
import {
  BB_SKY,
  BB_YELLOW,
  Boat,
  BoatWake,
  BlueprintBoard,
  CameraAt,
  DayLights,
  Dock,
  EngineerActor,
  WaterSurface,
  smoothstep,
} from "./bulbBowParts";

export const BULBBOW_BLOCK3_FRAMES = 390;
export const BULBBOW_BLOCK3_FPS = 30;
export const BULBBOW_BLOCK3_WIDTH = 1080;
export const BULBBOW_BLOCK3_HEIGHT = 1920;

const CUES: CaptionCue[] = [
  { startSec: 0.3, endSec: 6.65, text: "EL BULBO ADELANTA\nCON ESTELA LIMPIA" },
  { startSec: 7.25, endSec: 12.75, text: "¿QUÉ OTRA FORMA\nRARA CONOCES?" },
];

// ---------------------------------------------------------------------------
// Escena 6 (29–36 s): carrera lado a lado; el bulbo adelanta con estela limpia
// ---------------------------------------------------------------------------
const SceneRace: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const ease = smoothstep(local / 190);
  const bulbX = -4.3 + 8.7 * ease;
  const straightX = -4.3 + 5.9 * ease;
  const centerX = (bulbX + straightX) / 2;

  return (
    <>
      <DayLights shadowRange={30} />
      <CameraAt
        position={[centerX + 0.55, 6.4, 16.0]}
        look={[centerX + 0.2, 0.75, 0.05]}
        fov={48}
      />
      <WaterSurface t={t} width={150} depth={80} segX={72} segZ={44} />
      {/* Islotes lejanos para dar sensación de velocidad */}
      <mesh position={[-18, 0.5, -18]} scale={[3.4, 1.2, 2.2]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7fa37a" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[20, 0.4, -21]} scale={[4.2, 1.1, 2.6]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#b08968" roughness={0.9} flatShading />
      </mesh>

      {/* Proa recta: estela turbulenta, queda atrás */}
      <Boat kind="straight" x={straightX} z={1.75} t={t} />
      <BoatWake kind="straight" x={straightX} z={1.75} t={t} />
      {/* Barco con bulbo: estela limpia en V, se adelanta */}
      <Boat kind="bulb" x={bulbX} z={-1.55} t={t} bulbGlow={0.28} />
      <BoatWake kind="bulb" x={bulbX} z={-1.55} t={t} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Signo de interrogación 3D que entra con popScale()
// ---------------------------------------------------------------------------
const QuestionMark: React.FC<{
  position: [number, number, number];
  scale: number;
}> = ({ position, scale }) => {
  if (scale <= 0.001) return null;
  return (
    <group position={position} scale={[scale, scale, scale]} rotation={[0, -0.25, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.26, 0.085, 7, 16, Math.PI * 1.45]} />
        <meshStandardMaterial
          color={BB_YELLOW}
          emissive={BB_YELLOW}
          emissiveIntensity={0.15}
          roughness={0.9}
          flatShading
        />
      </mesh>
      <mesh position={[-0.04, -0.34, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.07, 0.26, 6]} />
        <meshStandardMaterial
          color={BB_YELLOW}
          emissive={BB_YELLOW}
          emissiveIntensity={0.15}
          roughness={0.9}
          flatShading
        />
      </mesh>
      <mesh position={[-0.04, -0.58, 0]} castShadow>
        <dodecahedronGeometry args={[0.095, 0]} />
        <meshStandardMaterial
          color={BB_YELLOW}
          emissive={BB_YELLOW}
          emissiveIntensity={0.15}
          roughness={0.9}
          flatShading
        />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Escena 7 (36–42 s): cierre — ingeniero sonriendo junto al plano + pregunta
// ---------------------------------------------------------------------------
const SceneClose: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  const bob = Math.sin(t * 2.6) * 0.03;
  const blink = local % 70 < 4 ? 0.12 : 1;
  const blueprintScale = 1.08 * popScale(t, 0.25);
  const questionScale = popScale(t, 0.55);

  const happyPose = {
    torsoRot: [0.04 + bob * 0.5, 0, 0.03] as [number, number, number],
    headRot: [0.02, 0.1, 0.1] as [number, number, number],
    rightArmRot: [-0.35, 0, 1.15] as [number, number, number],
    rightForearmRot: [-0.5, 0, 0] as [number, number, number],
    leftArmRot: [-0.65, 0, -0.22] as [number, number, number],
    leftForearmRot: [-0.85, 0, 0] as [number, number, number],
  };

  return (
    <>
      <DayLights shadowRange={24} />
      <CameraAt
        position={[0.15 + Math.sin(t * 0.5) * 0.12, 2.9, 9.8]}
        look={[0.15, 1.55, 1.5]}
        fov={46}
      />
      <WaterSurface t={t} width={110} depth={70} />
      {/* Barco con bulbo navegando de fondo */}
      <Boat kind="bulb" x={2.1} z={-5.4} t={t} scale={0.95} bulbGlow={0.25} />
      {/* Muelle en primer plano */}
      <Dock position={[0.1, 0.4, 1.5]} width={7.4} depth={3.0} planks={8} />
      <EngineerActor
        position={[-0.66, 0.4, 2.05]}
        rotation={[0, 0.18, 0]}
        pose={happyPose}
        mouthOpen={0.82}
        blink={blink}
        scale={1.12}
      />
      {blueprintScale > 0.01 && (
        <BlueprintBoard
          position={[0.98, 1.98, 2.02]}
          rotation={[0.03, -0.18, 0.02]}
          scale={blueprintScale}
        />
      )}
      <QuestionMark position={[1.02, 3.05, 2.0]} scale={questionScale} />
    </>
  );
};

// ---------------------------------------------------------------------------
export const BulbBowBlock3: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 210 ? 6 : 7;
  const local = scene === 6 ? frame : frame - 210;

  return (
    <AbsoluteFill style={{ background: BB_SKY }}>
      <ThreeCanvas
        width={BULBBOW_BLOCK3_WIDTH}
        height={BULBBOW_BLOCK3_HEIGHT}
        shadows
        camera={{ fov: 48, near: 0.1, far: 170, position: [-0.9, 6.4, 16.0] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[BB_SKY]} />
        <fog attach="fog" args={[BB_SKY, 50, 140]} />
        {scene === 6 && <SceneRace local={local} />}
        {scene === 7 && <SceneClose local={local} />}
      </ThreeCanvas>
      <CleanCaption cues={CUES} bottom={210} fontSize={56} />
    </AbsoluteFill>
  );
};
