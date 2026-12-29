import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";

export const ARCHDAM_BLOCK3_FRAMES = 360;
export const ARCHDAM_BLOCK3_FPS = 30;
export const ARCHDAM_BLOCK3_WIDTH = 1080;
export const ARCHDAM_BLOCK3_HEIGHT = 1920;

const SKY = "#78b8ff";
const SUN_COLOR = "#fff4d6";
const CONCRETE = "#e5e8ec";
const WATER = "#1fa2c4";
const CREST = "#d9f4fa";
const TERRA_COTTA = "#8f6d4f";
const GREEN = "#5b7c47";
const HELMET_YELLOW = "#ffd34a";
const BLUEPRINT = "#dbeafe";
const CRACK_RED = "#c0392b";

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Cámaras por escena
// ---------------------------------------------------------------------------
const Scene7Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Paneo rápido hacia la presa de arco intacta tras mostrar el muro recto
  const px = THREE.MathUtils.lerp(6, -1, u);
  const py = THREE.MathUtils.lerp(5.2, 4.6, u);
  const pz = THREE.MathUtils.lerp(9, 6.2, u);
  camera.position.set(px, py, pz);
  const lx = THREE.MathUtils.lerp(2.2, -0.4, u);
  camera.lookAt(lx, 2.6, -12);
  return null;
};

const Scene8Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Plano medio-amplio heroico que se aleja suavemente revelando todo el arco
  const px = THREE.MathUtils.lerp(2, 14, u);
  const py = THREE.MathUtils.lerp(4.2, 6.6, u);
  const pz = THREE.MathUtils.lerp(7, 12, u);
  camera.position.set(px, py, pz);
  const ly = THREE.MathUtils.lerp(2.6, 3.0, u);
  const lz = THREE.MathUtils.lerp(-12, -14, u);
  camera.lookAt(0, ly, lz);
  return null;
};

// ---------------------------------------------------------------------------
// Iluminación diurna brillante y alto contraste (misma que los bloques 1 y 2)
// ---------------------------------------------------------------------------
const DayLights: React.FC = () => (
  <>
    <ambientLight intensity={0.4} color="#ffffff" />
    <hemisphereLight args={[SKY, "#5b7c47", 0.4]} />
    <directionalLight
      color={SUN_COLOR}
      intensity={1.3}
      position={[7, 13, 5]}
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-near={0.5}
      shadow-camera-far={70}
      shadow-camera-left={-22}
      shadow-camera-right={22}
      shadow-camera-top={22}
      shadow-camera-bottom={-22}
      shadow-bias={-0.0005}
    />
  </>
);

// ---------------------------------------------------------------------------
// Elementos del mundo
// ---------------------------------------------------------------------------
const Dam: React.FC = () => {
  const segmentCount = 14;
  const radius = 8.5;
  const height = 5.2;
  const thickness = 0.14;
  const depth = 0.75;
  return (
    <group position={[0, 2.6, -2]} castShadow receiveShadow>
      {Array.from({ length: segmentCount + 1 }).map((_, i) => {
        const u = i / segmentCount;
        const angle = (u - 0.5) * 0.55 * Math.PI;
        const x = Math.sin(angle) * radius;
        const z = (1 - Math.cos(angle)) * radius * 1.0;
        return (
          <mesh
            key={i}
            position={[x, 0, z]}
            rotation={[0, angle, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[thickness, height, depth]} />
            <meshStandardMaterial
              color={CONCRETE}
              roughness={0.72}
              flatShading
            />
          </mesh>
        );
      })}
    </group>
  );
};

// Muro recto y muy grueso (escena 7)
const StraightWall: React.FC = () => (
  <group position={[3.6, 2.6, -2]} castShadow receiveShadow>
    <mesh position={[0, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.62, 6.5, 1.1]} />
      <meshStandardMaterial
        color="#b0b0b0"
        roughness={0.9}
        flatShading
      />
    </mesh>
  </group>
);

// Grieta roja oscura en el muro recto (escena 7)
const WallCrack: React.FC<{ shake: number }> = ({ shake }) => (
  <group position={[3.6, 2.6 + shake * 0.03, -2]} rotation={[0, 0, shake * 0.02]}>
    {[
      [-0.24, 2.2, 0.56],
      [-0.24, 0.6, 0.56],
      [-0.24, -0.9, 0.56],
    ].map(([x, y, z], i) => (
      <mesh key={i} position={[x, y, z]} rotation={[0, 0, 0.15]}>
        <boxGeometry args={[0.12, 0.85, 0.03]} />
        <meshStandardMaterial color={CRACK_RED} roughness={0.85} flatShading />
      </mesh>
    ))}
  </group>
);

// Agua turquesa con cresta blanca
const Water: React.FC<{
  levelY: number;
  showCrest?: boolean;
}> = ({ levelY, showCrest = true }) => {
  return (
    <>
      <mesh position={[0, levelY, -15]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color={WATER} roughness={0.35} metalness={0.1} flatShading />
      </mesh>
      {showCrest && (
        <mesh
          position={[0, levelY + 0.06, -15]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[60, 42]} />
          <meshStandardMaterial
            color={CREST}
            roughness={0.4}
            transparent
            opacity={0.7}
            flatShading
          />
        </mesh>
      )}
    </>
  );
};

const Mountain: React.FC<{
  position: [number, number, number];
  color: string;
  scale: [number, number, number];
}> = ({ position, color, scale }) => (
  <mesh
    position={position}
    scale={scale}
    rotation={[0.3, 0.7, 0.2]}
    castShadow
    receiveShadow
  >
    <dodecahedronGeometry args={[1.4, 0]} />
    <meshStandardMaterial color={color} roughness={0.95} flatShading />
  </mesh>
);

const Blueprint: React.FC = () => (
  <mesh position={[0, 1.1, 0.18]} rotation={[0, 0, 0.2]} castShadow>
    <boxGeometry args={[0.45, 0.34, 0.02]} />
    <meshStandardMaterial color={BLUEPRINT} roughness={0.8} flatShading />
  </mesh>
);

// ---------------------------------------------------------------------------
// Poses de los personajes
// ---------------------------------------------------------------------------
const engineerPose: LowPolyPose = {
  torsoRot: [0.05, 0, 0],
  headRot: [-0.05, 0.2, 0],
  rightArmRot: [-0.45, 0, 0.15],
  rightForearmRot: [-0.8, 0, 0],
  leftArmRot: [-0.45, 0, -0.15],
  leftForearmRot: [-0.8, 0, 0],
};

const rivalAmazedPose = (local: number): LowPolyPose => {
  const b = Math.sin((local / 26) * Math.PI * 2) * 0.06;
  return {
    torsoRot: [b * 0.3, 0, 0],
    headRot: [-0.05, 0.18, 0],
    rightArmRot: [-0.05, 0, 0.15],
    rightForearmRot: [-0.2, 0, 0],
    leftArmRot: [-0.05, 0, -0.15],
    leftForearmRot: [-0.2, 0, 0],
  };
};

// ---------------------------------------------------------------------------
// Escena 7 (frames 0-179) — Contraste rápido: muro recto vs. arco
// ---------------------------------------------------------------------------
const Scene7: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame;
  const u = smoothstep(local / 179);
  const t = local / 30;
  // Temblor leve del muro recto ante la presión del agua
  const shake = Math.sin(t * 4) * 0.05;
  // El muro recto aparece brevemente (primer tercio) y luego se oculta
  const showWall = u < 0.6;
  return (
    <>
      <DayLights />
      <Scene7Camera local={local} />
      <Dam />
      <Water levelY={3.6} showCrest={true} />
      {showWall && <StraightWall />}
      {showWall && <WallCrack shake={shake} />}
      <Mountain position={[-13, 1, -8]} color={TERRA_COTTA} scale={[3, 3.2, 2.6]} />
      <Mountain position={[13, 1, -10]} color={GREEN} scale={[2.8, 3, 2.9]} />
      <Mountain position={[-15, 0.5, -16]} color={GREEN} scale={[3.2, 2.8, 3]} />
      <Mountain position={[15, 0.5, -14]} color={TERRA_COTTA} scale={[3, 3.1, 2.7]} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 8 (frames 180-359) — Cierre triunfal y ahorro de concreto
// ---------------------------------------------------------------------------
const Scene8: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 180;
  const amazed = rivalAmazedPose(local);
  return (
    <>
      <DayLights />
      <Scene8Camera local={local} />
      <Dam />
      <Water levelY={3.0} showCrest={true} />
      <Mountain position={[-12, 1, -9]} color={TERRA_COTTA} scale={[3, 3.1, 2.8]} />
      <Mountain position={[12, 1, -11]} color={GREEN} scale={[2.9, 3, 2.9]} />
      <Mountain position={[-14, 0.5, -17]} color={GREEN} scale={[3.3, 2.9, 3]} />
      <Mountain position={[14, 0.5, -15]} color={TERRA_COTTA} scale={[3.1, 3.2, 2.8]} />
      <group position={[-1.6, 0, -3.6]} rotation={[0, 0.2, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#c05a4a"
          pantsColor="#3d3228"
          shoeColor="#2a2a2a"
          hairColor="#5d4037"
          mouthOpen={0.4}
          pose={amazed}
        />
      </group>
      <group position={[1.6, 0, -3.8]} rotation={[0, -0.2, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#7a9a5a"
          pantsColor="#3d3228"
          shoeColor="#2a2a2a"
          hairColor="#2b1f18"
          mouthOpen={0.35}
          pose={amazed}
        />
      </group>
      <group position={[-4, 0, -5]} rotation={[0, 0.55, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#4a6fa5"
          pantsColor="#2f3b4c"
          shoeColor="#2a2a2a"
          hairColor="#3d2b1f"
          hat="fedora"
          hatColor={HELMET_YELLOW}
          mouthOpen={0.2}
          pose={engineerPose}
        />
        <Blueprint />
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
export const ArchDamBlock3: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 1 : 2;

  return (
    <AbsoluteFill style={{ background: SKY }}>
      <ThreeCanvas
        width={ARCHDAM_BLOCK3_WIDTH}
        height={ARCHDAM_BLOCK3_HEIGHT}
        shadows
        camera={{ fov: 45, near: 0.1, far: 120, position: [6, 5.2, 9] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[SKY]} />
        <fog attach="fog" args={[SKY, 6, 75]} />
        {scene === 1 && <Scene7 frame={frame} />}
        {scene === 2 && <Scene8 frame={frame} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
