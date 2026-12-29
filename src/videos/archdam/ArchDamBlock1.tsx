import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";

export const ARCHDAM_FRAMES = 540;
export const ARCHDAM_FPS = 30;
export const ARCHDAM_WIDTH = 1080;
export const ARCHDAM_HEIGHT = 1920;

const SKY = "#78b8ff";
const SUN_COLOR = "#fff4d6";
const CONCRETE = "#e5e8ec";
const WATER = "#1fa2c4";
const TERRA_COTTA = "#8f6d4f";
const GREEN = "#5b7c47";
const HELMET_YELLOW = "#ffd34a";
const BLUEPRINT = "#dbeafe";

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Cámaras por escena
// ---------------------------------------------------------------------------
const Scene1Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Leve zoom-in dinámico desde el frame 0: se acerca al sujeto
  const px = THREE.MathUtils.lerp(14, 10.8, u);
  const py = THREE.MathUtils.lerp(5.6, 5.2, u);
  const pz = THREE.MathUtils.lerp(12, 9.0, u);
  camera.position.set(px, py, pz);
  camera.lookAt(0, 2.4, -13);
  return null;
};

const Scene2Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Vista elevada en ángulo 3/4 con paneo lateral fluido
  const px = THREE.MathUtils.lerp(9, -2, u);
  const py = THREE.MathUtils.lerp(8, 11, u);
  const pz = THREE.MathUtils.lerp(-4, -10, u);
  camera.position.set(px, py, pz);
  camera.lookAt(0, 2.4, -12);
  return null;
};

const Scene3Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Plano cercano a los rivales que se desplaza suavemente hacia el ingeniero
  const px = THREE.MathUtils.lerp(6, -3.6, u);
  const py = THREE.MathUtils.lerp(3.4, 2.7, u);
  const pz = THREE.MathUtils.lerp(7, 3.0, u);
  camera.position.set(px, py, pz);
  const lx = THREE.MathUtils.lerp(-0.6, -3.2, u);
  const ly = THREE.MathUtils.lerp(2.0, 1.7, u);
  const lz = THREE.MathUtils.lerp(-4, -5, u);
  camera.lookAt(lx, ly, lz);
  return null;
};

// ---------------------------------------------------------------------------
// Iluminación diurna brillante y alto contraste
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
        // El arco se curva hacia el lado del agua (se aleja de la cámara)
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

const Water: React.FC = () => (
  <mesh position={[0, 0.05, -15]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[60, 40]} />
    <meshStandardMaterial color={WATER} roughness={0.35} metalness={0.1} flatShading />
  </mesh>
);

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
  rightArmRot: [-0.4, 0, 0.2],
  rightForearmRot: [-0.9, 0, 0],
  leftArmRot: [-0.4, 0, -0.2],
  leftForearmRot: [-0.9, 0, 0],
};

const rivalLaughPose = (local: number): LowPolyPose => {
  const b = Math.sin((local / 22) * Math.PI * 2) * 0.1;
  return {
    torsoRot: [b * 0.5, 0, 0],
    headRot: [0.05, 0, 0],
    rightArmRot: [-0.2, 0, 0.6],
    rightForearmRot: [-0.8, 0, 0],
    leftArmRot: [-0.2, 0, -0.6],
    leftForearmRot: [-0.8, 0, 0],
  };
};

const rivalPointPose = (local: number): LowPolyPose => {
  const b = Math.sin((local / 20) * Math.PI * 2) * 0.07;
  return {
    torsoRot: [b * 0.4, 0, 0],
    headRot: [0, 0.15, 0],
    rightArmRot: [-0.1, 0, 0.5],
    rightForearmRot: [-1.0, 0, 0],
  };
};

// ---------------------------------------------------------------------------
// Escena 1 (frames 0-179) — Gancho visual
// ---------------------------------------------------------------------------
const Scene1: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame;
  const laugh = rivalLaughPose(local);
  const point = rivalPointPose(local);
  return (
    <>
      <DayLights />
      <Scene1Camera local={local} />
      <Dam />
      <Water />
      <Mountain position={[-13, 1, -8]} color={TERRA_COTTA} scale={[3, 3.2, 2.6]} />
      <Mountain position={[13, 1, -10]} color={GREEN} scale={[2.8, 3, 2.9]} />
      <Mountain position={[-15, 0.5, -16]} color={GREEN} scale={[3.2, 2.8, 3]} />
      <Mountain position={[15, 0.5, -14]} color={TERRA_COTTA} scale={[3, 3.1, 2.7]} />
      <group position={[-3.6, 0, -4.5]} rotation={[0, 0.5, 0]}>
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
      <group position={[-1.2, 0, -3.2]} rotation={[0, 0.2, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#c05a4a"
          pantsColor="#3d3228"
          shoeColor="#2a2a2a"
          hairColor="#5d4037"
          mouthOpen={0.9}
          pose={laugh}
        />
      </group>
      <group position={[1.2, 0, -3.4]} rotation={[0, -0.2, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#7a9a5a"
          pantsColor="#3d3228"
          shoeColor="#2a2a2a"
          hairColor="#2b1f18"
          mouthOpen={0.6}
          pose={point}
        />
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 2 (frames 180-359) — La «tontada»: curva al revés vs. muro recto
// ---------------------------------------------------------------------------
const Scene2: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 180;
  const u = smoothstep(local / 179);
  const showStraightWall = u > 0.2 && u < 0.85;
  return (
    <>
      <DayLights />
      <Scene2Camera local={local} />
      <Dam />
      <Water />
      <Mountain position={[-14, 1, -10]} color={TERRA_COTTA} scale={[3.2, 3.4, 3]} />
      <Mountain position={[14, 1, -12]} color={GREEN} scale={[3, 3.2, 2.8]} />
      <Mountain position={[-16, 0.5, -20]} color={GREEN} scale={[3.4, 3, 3.2]} />
      <Mountain position={[16, 0.5, -18]} color={TERRA_COTTA} scale={[3.2, 3.3, 3]} />
      {showStraightWall && (
        <group position={[0, 2.6, -2]}>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 6.5, 0.9]} />
            <meshStandardMaterial
              color="#b0b0b0"
              roughness={0.9}
              transparent
              opacity={0.25}
              flatShading
            />
          </mesh>
        </group>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 3 (frames 360-539) — La burla y la duda
// ---------------------------------------------------------------------------
const Scene3: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 360;
  const laugh = rivalLaughPose(local);
  const point = rivalPointPose(local);
  return (
    <>
      <DayLights />
      <Scene3Camera local={local} />
      <Dam />
      <Water />
      <Mountain position={[-12, 1, -9]} color={TERRA_COTTA} scale={[3, 3.1, 2.8]} />
      <Mountain position={[12, 1, -11]} color={GREEN} scale={[2.9, 3, 2.9]} />
      <group position={[-1.4, 0, -3.4]} rotation={[0, 0.15, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#c05a4a"
          pantsColor="#3d3228"
          shoeColor="#2a2a2a"
          hairColor="#5d4037"
          mouthOpen={0.9}
          pose={laugh}
        />
      </group>
      <group position={[1.4, 0, -3.6]} rotation={[0, -0.15, 0]}>
        <LowPolyActor
          skinColor="#e8c4a0"
          shirtColor="#7a9a5a"
          pantsColor="#3d3228"
          shoeColor="#2a2a2a"
          hairColor="#2b1f18"
          mouthOpen={0.6}
          pose={point}
        />
      </group>
      <group position={[-3.8, 0, -5.2]} rotation={[0, 0.55, 0]}>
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
export const ArchDamBlock1: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 1 : frame < 360 ? 2 : 3;

  return (
    <AbsoluteFill style={{ background: SKY }}>
      <ThreeCanvas
        width={ARCHDAM_WIDTH}
        height={ARCHDAM_HEIGHT}
        shadows
        camera={{ fov: 45, near: 0.1, far: 120, position: [14, 5.6, 12] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[SKY]} />
        <fog attach="fog" args={[SKY, 6, 75]} />
        {scene === 1 && <Scene1 frame={frame} />}
        {scene === 2 && <Scene2 frame={frame} />}
        {scene === 3 && <Scene3 frame={frame} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
