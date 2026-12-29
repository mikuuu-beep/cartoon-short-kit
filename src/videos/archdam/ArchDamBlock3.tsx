import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";
import {
  ARCH_BLUEPRINT,
  ARCH_CHARACTER_SPOTS,
  ARCH_CRACK_RED,
  ARCH_DAM_HEIGHT,
  ARCH_GREEN,
  ARCH_HELMET_YELLOW,
  ARCH_SKY,
  ARCH_SUN,
  buildArchDamWorld,
} from "./archDamScene";

export const ARCHDAM_BLOCK3_FRAMES = 360;
export const ARCHDAM_BLOCK3_FPS = 30;
export const ARCHDAM_BLOCK3_WIDTH = 1080;
export const ARCHDAM_BLOCK3_HEIGHT = 1920;

const WATER_LEVEL = 5.4;
const CREST_OPACITY = 0.45;
const ARCH_SHINE_COLOR = "#ffd166";

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Cámaras por escena (siempre dentro/encima del cañón, sin rocas en medio)
// ---------------------------------------------------------------------------
const Scene7Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 52;
  cam.updateProjectionMatrix();

  // Paneo continuo rápido: inicia enfocando el muro recto agrietado (derecha)
  // y barre con energía hacia la presa de arco delgada e intacta (centro).
  const pan = smoothstep((local - 48) / 76);
  const px = THREE.MathUtils.lerp(4.4, -0.6, pan);
  const py = THREE.MathUtils.lerp(6.4, 8.0, pan);
  const pz = THREE.MathUtils.lerp(0.8, 7.2, pan);
  cam.position.set(px, py, pz);

  const lx = THREE.MathUtils.lerp(3.6, 0.0, pan);
  const ly = THREE.MathUtils.lerp(3.3, 3.5, pan);
  const lz = THREE.MathUtils.lerp(-9.0, -11.4, pan);
  cam.lookAt(lx, ly, lz);
  return null;
};

const Scene8Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 54;
  cam.updateProjectionMatrix();

  // Plano medio-amplio heroico: arranca con el ingeniero y los dos rivales
  // en la orilla (Y=1.25) y se aleja suavemente revelando todo el arco en el cañón.
  const u = smoothstep(local / 179);
  const px = THREE.MathUtils.lerp(-0.4, 0.2, u);
  const py = THREE.MathUtils.lerp(3.6, 9.6, u);
  const pz = THREE.MathUtils.lerp(3.2, 14.2, u);
  cam.position.set(px, py, pz);

  const lx = THREE.MathUtils.lerp(-0.25, 0.0, u);
  const ly = THREE.MathUtils.lerp(2.35, 3.1, u);
  const lz = THREE.MathUtils.lerp(-4.8, -10.8, u);
  cam.lookAt(lx, ly, lz);
  return null;
};

// ---------------------------------------------------------------------------
// Iluminación diurna brillante y alto contraste (misma paleta que Bloque 1 y 2)
// ---------------------------------------------------------------------------
const DayLights: React.FC = () => (
  <>
    <ambientLight intensity={0.4} color="#ffffff" />
    <hemisphereLight args={[ARCH_SKY, ARCH_GREEN, 0.4]} />
    <directionalLight
      color={ARCH_SUN}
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
// Muro recto grueso con grieta roja oscura (#c0392b) y temblor (Escena 7)
// ---------------------------------------------------------------------------
const StraightWallComparison: React.FC<{ local: number }> = ({ local }) => {
  const t = local / 30;
  // Leve temblor continuo ante la presión del embalse
  const shakeX = Math.sin(t * 28) * 0.045;
  const shakeY = Math.cos(t * 34) * 0.018;
  const crackGrow = smoothstep(local / 55);

  return (
    <group position={[3.6 + shakeX, shakeY, -9.0]}>
      {/* Muro recto grueso de concreto gris */}
      <mesh position={[0, ARCH_DAM_HEIGHT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.4, ARCH_DAM_HEIGHT, 1.85]} />
        <meshStandardMaterial color="#9fa6b0" roughness={0.9} flatShading />
      </mesh>

      {/* Grieta vertical quebrada roja oscura (#c0392b) en la cara frontal */}
      <group position={[0, 0, 0.945]} scale={[1, 0.35 + 0.65 * crackGrow, 1]}>
        <mesh position={[-0.18, 4.7, 0]} rotation={[0, 0, 0.24]}>
          <boxGeometry args={[0.2, 1.45, 0.05]} />
          <meshStandardMaterial color={ARCH_CRACK_RED} roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0.1, 3.45, 0]} rotation={[0, 0, -0.22]}>
          <boxGeometry args={[0.22, 1.45, 0.05]} />
          <meshStandardMaterial color={ARCH_CRACK_RED} roughness={0.85} flatShading />
        </mesh>
        <mesh position={[-0.12, 2.15, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.2, 1.5, 0.05]} />
          <meshStandardMaterial color={ARCH_CRACK_RED} roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0.04, 1.0, 0]} rotation={[0, 0, -0.14]}>
          <boxGeometry args={[0.16, 1.1, 0.05]} />
          <meshStandardMaterial color={ARCH_CRACK_RED} roughness={0.85} flatShading />
        </mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Props y poses de los personajes
// ---------------------------------------------------------------------------
const Blueprint: React.FC = () => (
  <mesh position={[0, 1.1, 0.2]} rotation={[-0.25, 0, 0.15]} castShadow>
    <boxGeometry args={[0.52, 0.38, 0.025]} />
    <meshStandardMaterial color={ARCH_BLUEPRINT} roughness={0.8} flatShading />
  </mesh>
);

const engineerPose: LowPolyPose = {
  torsoRot: [0.04, 0, 0],
  headRot: [-0.04, 0.18, 0],
  rightArmRot: [-0.55, 0, 0.15],
  rightForearmRot: [-0.9, 0, 0],
  leftArmRot: [-0.55, 0, -0.15],
  leftForearmRot: [-0.9, 0, 0],
};

const rivalAmazedPose = (local: number): LowPolyPose => {
  const b = Math.sin((local / 26) * Math.PI * 2) * 0.06;
  return {
    torsoRot: [-0.06 + b * 0.3, 0, 0],
    headRot: [-0.08, 0.14, 0],
    rightArmRot: [-0.15, 0, 0.52 + b * 0.16],
    rightForearmRot: [-0.35, 0, 0],
    leftArmRot: [-0.15, 0, -0.52 - b * 0.16],
    leftForearmRot: [-0.35, 0, 0],
  };
};

// ---------------------------------------------------------------------------
// Contenido 3D: mundo compartido + comparación Escena 7 + cierre Escena 8
// ---------------------------------------------------------------------------
const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  const world = useMemo(
    () => buildArchDamWorld({ waterLevel: WATER_LEVEL, crestOpacity: CREST_OPACITY }),
    []
  );
  useEffect(() => () => world.dispose(), [world]);

  const scene = frame < 180 ? 7 : 8;
  const local = scene === 7 ? frame : frame - 180;
  const t = local / 30;

  world.setWaterLevel(WATER_LEVEL);
  world.setCrestOpacity(CREST_OPACITY);

  // Destello suave en la presa de arco al revelarla intacta (Escena 7 tras el paneo)
  const archReveal = scene === 7 ? smoothstep((local - 75) / 55) : 0;
  const pulse = 0.5 - 0.5 * Math.cos(t * Math.PI * 1.4);
  world.materials.concrete.emissive.set(ARCH_SHINE_COLOR);
  world.materials.concrete.emissiveIntensity =
    scene === 7 ? archReveal * (0.08 + 0.16 * pulse) : 0;

  const amazed = rivalAmazedPose(local);
  // El muro recto se mantiene en la primera parte de la escena 7 mientras paneamos al arco
  const showStraightWall = scene === 7 && local < 115;

  return (
    <>
      <DayLights />
      {scene === 7 && <Scene7Camera local={local} />}
      {scene === 8 && <Scene8Camera local={local} />}

      <primitive object={world.group} />

      {showStraightWall && <StraightWallComparison local={local} />}

      {scene === 7 && archReveal > 0.05 && (
        <pointLight
          position={[0, 4.9, -8.8]}
          color={ARCH_SHINE_COLOR}
          intensity={10 * archReveal + 8 * archReveal * pulse}
          distance={16}
          decay={2}
        />
      )}

      {scene === 8 && (
        <>
          <group position={ARCH_CHARACTER_SPOTS.engineer} rotation={[0, 0.25, 0]}>
            <LowPolyActor
              skinColor="#e8c4a0"
              shirtColor="#4a6fa5"
              pantsColor="#2f3b4c"
              shoeColor="#2a2a2a"
              hairColor="#3d2b1f"
              hat="fedora"
              hatColor={ARCH_HELMET_YELLOW}
              mouthOpen={0.22}
              pose={engineerPose}
            />
            <Blueprint />
          </group>
          <group position={ARCH_CHARACTER_SPOTS.rivalA} rotation={[0, -0.08, 0]}>
            <LowPolyActor
              skinColor="#e8c4a0"
              shirtColor="#c05a4a"
              pantsColor="#3d3228"
              shoeColor="#2a2a2a"
              hairColor="#5d4037"
              mouthOpen={0.55}
              pose={amazed}
            />
          </group>
          <group position={ARCH_CHARACTER_SPOTS.rivalB} rotation={[0, -0.3, 0]}>
            <LowPolyActor
              skinColor="#e8c4a0"
              shirtColor="#7a9a5a"
              pantsColor="#3d3228"
              shoeColor="#2a2a2a"
              hairColor="#2b1f18"
              mouthOpen={0.5}
              pose={amazed}
            />
          </group>
        </>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
export const ArchDamBlock3: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: ARCH_SKY }}>
      <ThreeCanvas
        width={ARCHDAM_BLOCK3_WIDTH}
        height={ARCHDAM_BLOCK3_HEIGHT}
        shadows
        camera={{ fov: 52, near: 0.1, far: 180, position: [4.4, 6.4, 0.8] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[ARCH_SKY]} />
        <fog attach="fog" args={[ARCH_SKY, 40, 140]} />
        <SceneContent frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
