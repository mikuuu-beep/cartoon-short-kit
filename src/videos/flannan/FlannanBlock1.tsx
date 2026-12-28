import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, getWalkPose } from "../shared/LowPolyActor";
import {
  FLANNAN_BG,
  FLANNAN_FPS,
  FLANNAN_WALK_SPEED,
  FlannanTerrain,
  FlannanWaves,
  Lighthouse,
  flannanResearcherAt,
} from "./FlannanEnv";

export const FLANNAN_BLOCK1_FRAMES = 540;

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Cámara por escena (fov fijo, sin zooms bruscos)
// ---------------------------------------------------------------------------
const Scene1Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  const px = THREE.MathUtils.lerp(5.4, 4.7, u);
  const py = THREE.MathUtils.lerp(3.5, 3.1, u);
  const pz = THREE.MathUtils.lerp(2.8, 0.2, u);
  camera.position.set(px, py, pz);
  camera.lookAt(2.2, 4.3, -16);
  return null;
};

const Scene2Camera: React.FC<{
  local: number;
  researcher: [number, number, number];
}> = ({ local, researcher }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  const [rx, , rz] = researcher;
  const px = THREE.MathUtils.lerp(1.9 + rx * 0.3, 1.3 + rx * 0.3, u);
  const py = THREE.MathUtils.lerp(2.9, 2.55, u);
  const pz = THREE.MathUtils.lerp(12.5, 4.9, u);
  camera.position.set(px, py, pz);
  camera.lookAt(rx * 0.55 + 0.35, 1.5, rz - 5.5);
  return null;
};

const Scene3Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(1.75, 1.35, u),
    THREE.MathUtils.lerp(1.95, 1.82, u),
    THREE.MathUtils.lerp(3.8, 3.4, u)
  );
  camera.lookAt(0.0, 1.02, -1.65);
  return null;
};

// ---------------------------------------------------------------------------
// Escena 1: faro solitario en el peñasco (frames 0-179)
// ---------------------------------------------------------------------------
const Scene1: React.FC<{ frame: number }> = ({ frame }) => {
  const glow = 0.85 + 0.15 * Math.sin(frame * 0.18);
  return (
    <>
      <ambientLight intensity={0.3} color="#6d84a8" />
      <hemisphereLight args={["#9dc2ff", "#162030", 0.42]} />
      <directionalLight
        color="#9dc2ff"
        intensity={1.35}
        position={[8, 16, 7]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={70}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
      />
      <Scene1Camera local={frame} />
      <FlannanTerrain />
      <FlannanWaves frame={frame} />
      <Lighthouse glow={glow} beamRotation={frame * 0.028} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 2: el investigador camina hacia el faro apagado (frames 180-359)
// ---------------------------------------------------------------------------
const Scene2: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 180;
  const pose = useMemo(() => getWalkPose(local, FLANNAN_FPS, FLANNAN_WALK_SPEED), [local]);
  const researcher = flannanResearcherAt(local, 180, 5.5);
  const [rx, ry, rz] = researcher;
  const bob = Math.abs(Math.sin((local / FLANNAN_FPS) * Math.PI * 2 * FLANNAN_WALK_SPEED)) * 0.02;

  return (
    <>
      <ambientLight intensity={0.34} color="#6d84a8" />
      <hemisphereLight args={["#9dc2ff", "#162030", 0.45]} />
      <directionalLight
        color="#9dc2ff"
        intensity={1.4}
        position={[8, 16, 7]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <Scene2Camera local={local} researcher={researcher} />
      <FlannanTerrain />
      <Lighthouse glow={0} />

      <group position={[rx, ry + bob, rz]}>
        <LowPolyActor
          rotation={[0, Math.PI, 0]}
          pose={pose}
          skinColor="#e8c4a0"
          shirtColor="#3b352d"
          coatLength="long"
          hat="fedora"
          hatColor="#221e1a"
          pantsColor="#1a1c22"
          shoeColor="#1f1f1f"
          hairColor="#2b1f18"
        />
      </group>

      <group position={[rx + 0.34, 1.02 + bob, rz + 0.12]}>
        <mesh castShadow>
          <boxGeometry args={[0.11, 0.16, 0.11]} />
          <meshStandardMaterial
            color="#ffd38a"
            emissive="#ffcf7a"
            emissiveIntensity={1.6}
            roughness={0.5}
          />
        </mesh>
        <pointLight position={[0, 0, 0.3]} color="#ffcf7a" intensity={5} distance={14} decay={2} />
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 3: interior frío y silencioso del faro (frames 360-539)
// ---------------------------------------------------------------------------
const Chair: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ position, rotation }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.48, 0.06, 0.48]} />
      <meshStandardMaterial color="#4a3b2e" roughness={0.9} flatShading />
    </mesh>
    {[
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.24, z]} castShadow>
        <boxGeometry args={[0.06, 0.48, 0.06]} />
        <meshStandardMaterial color="#3f3227" roughness={0.9} flatShading />
      </mesh>
    ))}
    <mesh position={[0, 0.78, -0.21]} castShadow>
      <boxGeometry args={[0.48, 0.55, 0.06]} />
      <meshStandardMaterial color="#4a3b2e" roughness={0.9} flatShading />
    </mesh>
  </group>
);

const WallClock: React.FC = () => (
  <group position={[0.65, 2.55, -3.44]}>
    {/* Marco */}
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.38, 0.38, 0.09, 12]} />
      <meshStandardMaterial color="#1b222d" roughness={0.85} flatShading />
    </mesh>
    {/* Esfera */}
    <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.31, 0.31, 0.04, 12]} />
      <meshStandardMaterial color="#c9c4b6" roughness={0.8} flatShading />
    </mesh>
    {/* Manecilla minutero (quieta) */}
    <group rotation={[0, 0, -0.72]}>
      <mesh position={[0, 0.11, 0.07]}>
        <boxGeometry args={[0.025, 0.22, 0.015]} />
        <meshStandardMaterial color="#14181e" roughness={0.7} />
      </mesh>
    </group>
    {/* Manecilla hora (quieta) */}
    <group rotation={[0, 0, 1.15]}>
      <mesh position={[0, 0.07, 0.075]}>
        <boxGeometry args={[0.032, 0.14, 0.015]} />
        <meshStandardMaterial color="#14181e" roughness={0.7} />
      </mesh>
    </group>
    <mesh position={[0, 0, 0.085]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.025, 0.025, 0.02, 8]} />
      <meshStandardMaterial color="#8a2f2f" roughness={0.6} />
    </mesh>
  </group>
);

const InteriorRoom: React.FC = () => {
  return (
    <>
      {/* Suelo */}
      <mesh position={[0, 0, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#1f2834" roughness={0.95} flatShading />
      </mesh>
      {/* Pared del fondo */}
      <mesh position={[0, 2, -3.65]} receiveShadow>
        <boxGeometry args={[8, 4, 0.2]} />
        <meshStandardMaterial color="#2a3544" roughness={0.95} flatShading />
      </mesh>
      {/* Paredes laterales */}
      <mesh position={[-4, 2, 0.25]} receiveShadow>
        <boxGeometry args={[0.2, 4, 8]} />
        <meshStandardMaterial color="#242e3c" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[4, 2, 0.25]} receiveShadow>
        <boxGeometry args={[0.2, 4, 8]} />
        <meshStandardMaterial color="#242e3c" roughness={0.95} flatShading />
      </mesh>
      {/* Techo */}
      <mesh position={[0, 4, 0.25]}>
        <boxGeometry args={[8, 0.15, 8]} />
        <meshStandardMaterial color="#1a222d" roughness={0.95} flatShading />
      </mesh>
      {/* Ventana con luz lunar fría */}
      <mesh position={[-2.35, 2.35, -3.5]}>
        <boxGeometry args={[1.15, 1.45, 0.08]} />
        <meshStandardMaterial
          color="#193350"
          emissive="#2c5482"
          emissiveIntensity={0.55}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[-2.35, 2.35, -3.44]}>
        <boxGeometry args={[0.06, 1.45, 0.05]} />
        <meshStandardMaterial color="#141b24" roughness={0.9} />
      </mesh>
      <mesh position={[-2.35, 2.35, -3.44]}>
        <boxGeometry args={[1.15, 0.06, 0.05]} />
        <meshStandardMaterial color="#141b24" roughness={0.9} />
      </mesh>

      {/* Mesa */}
      <group position={[0.2, 0, -1.75]}>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.09, 1.0]} />
          <meshStandardMaterial color="#3b4a5c" roughness={0.88} flatShading />
        </mesh>
        {[
          [-1.05, -0.38],
          [1.05, -0.38],
          [-1.05, 0.38],
          [1.05, 0.38],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.4, z]} castShadow receiveShadow>
            <boxGeometry args={[0.09, 0.8, 0.09]} />
            <meshStandardMaterial color="#2f3c4b" roughness={0.9} flatShading />
          </mesh>
        ))}
        {/* Dos platos */}
        <mesh position={[-0.6, 0.875, -0.1]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.19, 0.025, 10]} />
          <meshStandardMaterial color="#c8ccd2" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0.35, 0.875, 0.18]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.19, 0.025, 10]} />
          <meshStandardMaterial color="#c8ccd2" roughness={0.55} flatShading />
        </mesh>
        {/* Taza */}
        <mesh position={[0.82, 0.935, -0.22]} castShadow receiveShadow>
          <cylinderGeometry args={[0.08, 0.065, 0.14, 8]} />
          <meshStandardMaterial color="#d8d0bf" roughness={0.6} flatShading />
        </mesh>
      </group>

      {/* Silla volcada */}
      <Chair position={[1.7, 0.3, -0.45]} rotation={[0.15, 0.55, Math.PI / 2]} />

      {/* Reloj de pared detenido */}
      <WallClock />
    </>
  );
};

const Scene3: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 360;
  const u = smoothstep(local / 179);

  const x = THREE.MathUtils.lerp(-2.85, -1.15, u);
  const z = THREE.MathUtils.lerp(0.55, -0.35, u);
  const yaw = Math.atan2(0.2 - x, -1.75 - z);

  const pose = useMemo(() => {
    const base = getWalkPose(local, FLANNAN_FPS, 0.65);
    return {
      ...base,
      // Brazo derecho extendido apuntando con la linterna hacia la mesa
      rightArmRot: [-1.15, 0, -0.12] as [number, number, number],
      rightForearmRot: [-0.05, 0, 0] as [number, number, number],
    };
  }, [local]);

  // Posición de la mano con la linterna (espacio local -> mundo)
  const lx = -0.16;
  const lz = 0.42;
  const hx = x + lx * Math.cos(yaw) + lz * Math.sin(yaw);
  const hz = z - lx * Math.sin(yaw) + lz * Math.cos(yaw);

  const beamGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.58, 3.2, 10, 1, true);
    g.translate(0, -1.6, 0);
    return g;
  }, []);

  return (
    <>
      <ambientLight intensity={0.24} color="#7f96b5" />
      <hemisphereLight args={["#9dc2ff", "#10161f", 0.3]} />
      <directionalLight
        color="#9dc2ff"
        intensity={0.75}
        position={[-4, 5, 2]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <pointLight position={[-2.35, 2.3, -2.9]} color="#6f9fd8" intensity={2.5} distance={9} decay={2} />
      <Scene3Camera local={local} />

      <InteriorRoom />

      <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
        <LowPolyActor
          pose={pose}
          skinColor="#e8c4a0"
          shirtColor="#3b352d"
          coatLength="long"
          hat="fedora"
          hatColor="#221e1a"
          pantsColor="#1a1c22"
          shoeColor="#1f1f1f"
          hairColor="#2b1f18"
        />
      </group>

      {/* Linterna en la mano apuntando hacia la mesa */}
      <group position={[hx, 1.22, hz]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0, 0.08]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.2]} />
          <meshStandardMaterial
            color="#ffd38a"
            emissive="#ffcf7a"
            emissiveIntensity={1.4}
            roughness={0.5}
          />
        </mesh>
        <pointLight position={[0, 0, 0.32]} color="#ffcf7a" intensity={4.5} distance={9} decay={2} />
        <mesh geometry={beamGeo} position={[0, 0, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial
            color="#ffe2ad"
            transparent
            opacity={0.05}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </>
  );
};

export const FlannanBlock1: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 1 : frame < 360 ? 2 : 3;

  return (
    <AbsoluteFill style={{ background: FLANNAN_BG }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{ fov: 42, near: 0.1, far: 200, position: [5.4, 3.5, 2.8] }}
      >
        <color attach="background" args={[scene === 3 ? "#070d16" : FLANNAN_BG]} />
        <fog attach="fog" args={[scene === 3 ? "#070d16" : FLANNAN_BG, scene === 3 ? 12 : 7, scene === 3 ? 55 : 44]} />

        {scene === 1 && <Scene1 frame={frame} />}
        {scene === 2 && <Scene2 frame={frame} />}
        {scene === 3 && <Scene3 frame={frame} />}
      </ThreeCanvas>

      {scene === 1 && (
        <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 130 }}>
          <div
            style={{
              color: "#d8e2f0",
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 40,
              letterSpacing: 9,
              opacity: 0.85,
              textShadow: "0 2px 14px rgba(0,0,0,0.8)",
            }}
          >
            ISLAS FLANNAN, 1900
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
