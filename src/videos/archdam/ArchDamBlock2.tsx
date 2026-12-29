import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";
import {
  ARCH_ARROW_GREEN,
  ARCH_ARROW_RED,
  ARCH_ARROW_YELLOW,
  ARCH_BLUEPRINT,
  ARCH_CHARACTER_SPOTS,
  ARCH_DAM_CENTER_Z,
  ARCH_GREEN,
  ARCH_HELMET_YELLOW,
  ARCH_SKY,
  ARCH_SUN,
  buildArchDamWorld,
} from "./archDamScene";

export const ARCHDAM_BLOCK2_FRAMES = 540;
export const ARCHDAM_BLOCK2_FPS = 30;
export const ARCHDAM_BLOCK2_WIDTH = 1080;
export const ARCHDAM_BLOCK2_HEIGHT = 1920;

const WATER_START = 3.6;
const WATER_FULL = 5.4;
const WATER_CREST_START = 0.45;
const WATER_CREST_FULL = 0.85;
const GLOW_COLOR = "#ffd166";

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Cámaras limpias por escena (siempre por encima del agua y sin rocas en medio)
// ---------------------------------------------------------------------------
const Scene4Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // 3/4 elevado dentro del corredor: ve el embalse subir tras la presa y a
  // los rivales sorprendidos en la orilla (parte baja del encuadre).
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 60;
  cam.updateProjectionMatrix();
  camera.position.set(
    -0.6,
    THREE.MathUtils.lerp(9.6, 10.9, u),
    THREE.MathUtils.lerp(8.2, 7.2, u)
  );
  camera.lookAt(
    THREE.MathUtils.lerp(0.15, 0.1, u),
    THREE.MathUtils.lerp(2.2, 2.7, u),
    THREE.MathUtils.lerp(-9.8, -11.0, u)
  );
  return null;
};

const Scene5Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Plano frontal medio-cercano de la cara curva sólida aguantando el embalse
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 46;
  cam.updateProjectionMatrix();
  camera.position.set(
    THREE.MathUtils.lerp(0.9, 0.4, u),
    THREE.MathUtils.lerp(7.9, 8.3, u),
    THREE.MathUtils.lerp(7.2, 5.4, u)
  );
  camera.lookAt(
    THREE.MathUtils.lerp(0, 0, u),
    THREE.MathUtils.lerp(3.2, 3.6, u),
    THREE.MathUtils.lerp(-11.3, -11.6, u)
  );
  return null;
};

const Scene6Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Vista aérea alta (Y 15.8–17.2) por delante del cañón: Arco, embalse,
  // paredes y flechas entran completos en el encuadre vertical.
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = 57;
  cam.updateProjectionMatrix();
  camera.position.set(
    THREE.MathUtils.lerp(0.8, -0.2, u),
    THREE.MathUtils.lerp(15.8, 17.2, u),
    THREE.MathUtils.lerp(20.2, 18.4, u)
  );
  camera.lookAt(
    THREE.MathUtils.lerp(0.2, -0.1, u),
    THREE.MathUtils.lerp(3.2, 2.6, u),
    THREE.MathUtils.lerp(-12.8, -12.5, u)
  );
  return null;
};

// ---------------------------------------------------------------------------
// Iluminación diurna brillante y alto contraste (idéntica a Bloque 1)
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
// Props y poses
// ---------------------------------------------------------------------------
const Blueprint: React.FC = () => (
  <mesh position={[0, 1.1, 0.2]} rotation={[-0.25, 0, 0.15]} castShadow>
    <boxGeometry args={[0.52, 0.38, 0.025]} />
    <meshStandardMaterial color={ARCH_BLUEPRINT} roughness={0.8} flatShading />
  </mesh>
);

const engineerPose: LowPolyPose = {
  torsoRot: [0.05, 0, 0],
  headRot: [-0.05, 0.2, 0],
  rightArmRot: [-0.55, 0, 0.15],
  rightForearmRot: [-0.9, 0, 0],
  leftArmRot: [-0.55, 0, -0.15],
  leftForearmRot: [-0.9, 0, 0],
};

const rivalSurprisePose = (local: number): LowPolyPose => {
  const b = Math.sin((local / 22) * Math.PI * 2) * 0.1;
  return {
    torsoRot: [-0.12 + b * 0.4, 0, 0],
    headRot: [-0.1, 0, 0],
    rightArmRot: [-0.15, 0, 0.95 + b * 0.25],
    rightForearmRot: [-0.35, 0, 0],
    leftArmRot: [-0.15, 0, -0.95 - b * 0.25],
    leftForearmRot: [-0.35, 0, 0],
    leftLegRot: [0.26, 0, 0],
    rightLegRot: [-0.16, 0, 0],
  };
};

// ---------------------------------------------------------------------------
// Flecha 3D low-poly (eje +Y local; se orienta con rotationFromDirection)
// ---------------------------------------------------------------------------
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

function rotationFromDirection(
  dx: number,
  dy: number,
  dz: number
): [number, number, number] {
  _dir.set(dx, dy, dz).normalize();
  _q.setFromUnitVectors(_up, _dir);
  _e.setFromQuaternion(_q);
  return [_e.x, _e.y, _e.z];
}

const Arrow: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  length?: number;
  shaftRadius?: number;
  headRadius?: number;
  headLength?: number;
}> = ({
  position,
  rotation,
  color,
  length = 2.0,
  shaftRadius = 0.17,
  headRadius = 0.4,
  headLength = 0.55,
}) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow>
      <cylinderGeometry args={[shaftRadius, shaftRadius * 0.85, length, 6]} />
      <meshStandardMaterial color={color} roughness={0.6} flatShading />
    </mesh>
    <mesh position={[0, length / 2 + headLength / 2 - 0.05, 0]} castShadow>
      <coneGeometry args={[headRadius, headLength, 6]} />
      <meshStandardMaterial color={color} roughness={0.6} flatShading />
    </mesh>
  </group>
);

// ---------------------------------------------------------------------------
// Escena 6: datos de flechas
// ---------------------------------------------------------------------------
const RED_ANGLES = [-0.42, -0.21, 0, 0.21, 0.42];
const RED_COLORS = [
  ARCH_ARROW_RED,
  "#ff8a5c",
  ARCH_ARROW_RED,
  "#ff8a5c",
  ARCH_ARROW_RED,
];
const RED_R_FAR = 14.2;
const RED_R_NEAR = 11.9;

const GREEN_LANES: Array<{
  r: number;
  phi0: number;
  phi1: number;
  y: number;
  color: string;
}> = [
  { r: 11.25, phi0: 0.36, phi1: 0.63, y: 6.72, color: ARCH_ARROW_GREEN },
  { r: 11.75, phi0: 0.4, phi1: 0.6, y: 6.9, color: ARCH_ARROW_YELLOW },
  { r: 12.25, phi0: 0.44, phi1: 0.58, y: 7.08, color: ARCH_ARROW_GREEN },
];

// ---------------------------------------------------------------------------
// Escena 6: flechas de fuerza animadas sobre el arco
// ---------------------------------------------------------------------------
const ForceArrows: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* Rojas/naranjas: empujan desde el embalse contra la cara curva */}
    {RED_ANGLES.map((phi, i) => {
      const phase = t * Math.PI * 2 * 0.55 + i * 0.85;
      const progress = 0.5 - 0.5 * Math.cos(phase);
      const r = THREE.MathUtils.lerp(RED_R_FAR, RED_R_NEAR, progress);
      const x = r * Math.sin(phi);
      const z = ARCH_DAM_CENTER_Z - r * Math.cos(phi);
      const rot = rotationFromDirection(-Math.sin(phi), 0, Math.cos(phi));
      return (
        <Arrow
          key={`red-${i}`}
          position={[x, 6.85, z]}
          rotation={rot}
          color={RED_COLORS[i]}
          length={2.1}
          shaftRadius={0.17}
          headRadius={0.4}
          headLength={0.55}
        />
      );
    })}
    {/* Verdes/amarillas: se desvían por el arco hacia las paredes del cañón */}
    {GREEN_LANES.map((lane, li) =>
      ([-1, 1] as const).map((side) => {
        const phase = t * Math.PI * 2 * 0.5 + li * 1.05 + (side > 0 ? 0.9 : 0);
        const progress = 0.5 - 0.5 * Math.cos(phase);
        const phi = side * THREE.MathUtils.lerp(lane.phi0, lane.phi1, progress);
        const x = lane.r * Math.sin(phi);
        const z = ARCH_DAM_CENTER_Z - lane.r * Math.cos(phi);
        const rot = rotationFromDirection(
          side * Math.cos(phi),
          0,
          side * Math.sin(phi)
        );
        return (
          <Arrow
            key={`green-${li}-${side}`}
            position={[x, lane.y, z]}
            rotation={rot}
            color={lane.color}
            length={1.9}
            shaftRadius={0.15}
            headRadius={0.36}
            headLength={0.5}
          />
        );
      })
    )}
  </>
);

// ---------------------------------------------------------------------------
// Contenido 3D: mundo compartido + cámara, luces, personajes y flechas
// ---------------------------------------------------------------------------
const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  const world = useMemo(
    () => buildArchDamWorld({ waterLevel: WATER_START, crestOpacity: 0.45 }),
    []
  );
  useEffect(() => () => world.dispose(), [world]);

  const scene = frame < 180 ? 4 : frame < 360 ? 5 : 6;
  const local = scene === 4 ? frame : scene === 5 ? frame - 180 : frame - 360;
  const t = local / 30;

  // Embalse: sube de 3.6 a 5.4 en la escena 4 y se mantiene lleno después.
  if (scene === 4) {
    const u = smoothstep(local / 179);
    world.setWaterLevel(THREE.MathUtils.lerp(WATER_START, WATER_FULL, u));
    world.setCrestOpacity(THREE.MathUtils.lerp(WATER_CREST_START, WATER_CREST_FULL, u));
  } else {
    world.setWaterLevel(WATER_FULL);
    world.setCrestOpacity(WATER_CREST_FULL);
  }

  // Destello cálido #ffd166 en la presa (solo escena 5).
  const pulse = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 1.4);
  const concrete = world.materials.concrete;
  concrete.emissive.set(GLOW_COLOR);
  concrete.emissiveIntensity = scene === 5 ? 0.1 + 0.26 * pulse : 0;

  const surprise = rivalSurprisePose(local);
  const showActors = scene === 4 || scene === 6;

  return (
    <>
      <DayLights />
      {scene === 4 && <Scene4Camera local={local} />}
      {scene === 5 && <Scene5Camera local={local} />}
      {scene === 6 && <Scene6Camera local={local} />}

      <primitive object={world.group} />

      {scene === 5 && (
        <pointLight
          position={[0, 4.9, -8.8]}
          color={GLOW_COLOR}
          intensity={16 + 14 * pulse}
          distance={16}
          decay={2}
        />
      )}

      {showActors && (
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
              mouthOpen={0.25}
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
              mouthOpen={0.85}
              pose={surprise}
            />
          </group>
          <group position={ARCH_CHARACTER_SPOTS.rivalB} rotation={[0, -0.3, 0]}>
            <LowPolyActor
              skinColor="#e8c4a0"
              shirtColor="#7a9a5a"
              pantsColor="#3d3228"
              shoeColor="#2a2a2a"
              hairColor="#2b1f18"
              mouthOpen={0.8}
              pose={surprise}
            />
          </group>
        </>
      )}

      {scene === 6 && <ForceArrows t={t} />}
    </>
  );
};

// ---------------------------------------------------------------------------
export const ArchDamBlock2: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: ARCH_SKY }}>
      <ThreeCanvas
        width={ARCHDAM_BLOCK2_WIDTH}
        height={ARCHDAM_BLOCK2_HEIGHT}
        shadows
        camera={{ fov: 60, near: 0.1, far: 180, position: [-0.6, 9.6, 8.2] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[ARCH_SKY]} />
        <fog attach="fog" args={[ARCH_SKY, 40, 140]} />
        <SceneContent frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};


