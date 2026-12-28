import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, getWalkPose } from "../shared/LowPolyActor";

export const FLANNAN_TEST_FRAMES = 180;

const BG = "#0b1626";
const FPS = 30;
const WALK_SPEED = 1.3;

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** Desplazamiento del investigador a lo largo del sendero hacia el faro (-Z). */
const researcherAt = (frame: number): [number, number, number] => {
  const u = frame / FLANNAN_TEST_FRAMES;
  const z = 4.5 - u * FLANNAN_TEST_FRAMES / FPS * WALK_SPEED;
  const x = Math.sin(u * Math.PI * 1.5) * 0.35;
  return [x, 0, z];
};

const CameraRig: React.FC<{ target: [number, number, number] }> = ({ target }) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const u = smoothstep(frame / FLANNAN_TEST_FRAMES);
  const rx = researcherAt(frame)[0];

  const px = THREE.MathUtils.lerp(2.0 + rx * 0.5, 1.1 + rx * 0.6, u);
  const py = THREE.MathUtils.lerp(2.65, 2.35, u);
  const pz = THREE.MathUtils.lerp(10.5, 2.6, u);

  camera.position.set(px, py, pz);
  camera.lookAt(target[0], target[1], target[2]);
  return null;
};

type RockSpec = {
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
  color: string;
};

const ROCKS: RockSpec[] = [
  { position: [-4.2, 0.2, 2.5], scale: [1.6, 1.1, 1.4], rotation: [0.2, 0.6, 0.1], color: "#2c3644" },
  { position: [4.6, 0.1, 1.0], scale: [1.3, 0.8, 1.5], rotation: [0.1, 1.1, 0.3], color: "#242d3a" },
  { position: [-3.6, 0.15, -4.5], scale: [1.2, 0.9, 1.1], rotation: [0.4, 0.3, 0.2], color: "#2a3441" },
  { position: [3.8, 0.25, -6.0], scale: [1.5, 1.2, 1.3], rotation: [0.1, 0.9, 0.0], color: "#27303d" },
  { position: [-4.8, 0.3, -11.0], scale: [1.8, 1.5, 1.6], rotation: [0.3, 0.4, 0.2], color: "#222b38" },
  { position: [4.6, 0.2, -14.5], scale: [2.0, 1.4, 1.7], rotation: [0.2, 1.3, 0.1], color: "#283240" },
];

const Lighthouse: React.FC<{ glow: number }> = ({ glow }) => (
  <group position={[2.2, 0, -16]}>
    {/* Base rocosa */}
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <dodecahedronGeometry args={[2.6, 0]} />
      <meshStandardMaterial color="#232c39" roughness={0.95} flatShading />
    </mesh>
    {/* Torre blanca */}
    <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.0, 1.45, 7.4, 12]} />
      <meshStandardMaterial color="#e8e4da" roughness={0.8} flatShading />
    </mesh>
    {/* Franja roja */}
    <mesh position={[0, 4.6, 0]} castShadow>
      <cylinderGeometry args={[1.13, 1.26, 1.25, 12]} />
      <meshStandardMaterial color="#a3262b" roughness={0.75} flatShading />
    </mesh>
    {/* Galería */}
    <mesh position={[0, 8.0, 0]} castShadow>
      <cylinderGeometry args={[1.32, 1.32, 0.22, 12]} />
      <meshStandardMaterial color="#1c232e" roughness={0.8} flatShading />
    </mesh>
    {/* Cabina de luz */}
    <mesh position={[0, 8.65, 0]} castShadow>
      <cylinderGeometry args={[0.72, 0.72, 1.1, 8]} />
      <meshStandardMaterial
        color="#ffdca0"
        emissive="#ffcf7a"
        emissiveIntensity={0.35 + glow * 1.1}
        roughness={0.4}
        flatShading
      />
    </mesh>
    {/* Techo */}
    <mesh position={[0, 9.55, 0]} castShadow>
      <coneGeometry args={[0.95, 0.8, 8]} />
      <meshStandardMaterial color="#1a212b" roughness={0.85} flatShading />
    </mesh>
    <pointLight position={[0, 8.65, 0]} color="#ffcf7a" intensity={6 * glow} distance={22} decay={2} />
  </group>
);

export const FlannanTest: React.FC = () => {
  const frame = useCurrentFrame();

  // Parpadeo suave de la cabina del faro
  const glow = Math.max(
    0.18,
    0.55 + 0.25 * Math.sin(frame * 0.21) + 0.15 * Math.sin(frame * 0.67 + 1.3)
  );

  const walkPose = useMemo(() => getWalkPose(frame, FPS, WALK_SPEED), [frame]);
  const [rx, ry, rz] = researcherAt(frame);
  const bob = Math.abs(Math.sin((frame / FPS) * Math.PI * 2 * WALK_SPEED)) * 0.02;

  const groundGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(70, 70, 32, 32);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const pathMask = Math.min(1, Math.max(0, (Math.abs(x) - 2.2) / 4));
      const h =
        (Math.sin(x * 0.55) * Math.cos(z * 0.45) * 0.55 +
          Math.sin(x * 1.3 + z * 0.9) * 0.22) *
        pathMask;
      pos.setY(i, h - 0.02);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const lookTarget: [number, number, number] = [rx * 0.5 + 0.9, 1.55, rz - 5.5];

  return (
    <AbsoluteFill style={{ background: BG }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{ fov: 42, near: 0.1, far: 200, position: [2.0, 2.65, 10.5] }}
      >
        <color attach="background" args={[BG]} />
        <fog attach="fog" args={[BG, 7, 44]} />

        <ambientLight intensity={0.35} color="#6d84a8" />
        <directionalLight
          color="#9dc2ff"
          intensity={1.35}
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

        <CameraRig target={lookTarget} />

        {/* Mar y suelo rocoso */}
        <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[300, 300]} />
          <meshStandardMaterial color="#09182b" roughness={0.55} metalness={0.1} />
        </mesh>
        <mesh geometry={groundGeo} receiveShadow>
          <meshStandardMaterial color="#2b3544" roughness={0.95} flatShading />
        </mesh>

        {ROCKS.map((r, i) => (
          <mesh
            key={i}
            position={r.position}
            scale={r.scale}
            rotation={r.rotation}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={r.color} roughness={0.95} flatShading />
          </mesh>
        ))}

        <Lighthouse glow={glow} />

        {/* Investigador caminando hacia el faro */}
        <group position={[rx, ry + bob, rz]}>
          <LowPolyActor
            rotation={[0, Math.PI, 0]}
            pose={walkPose}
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

        {/* Linterna cálida en la mano del investigador */}
        <group position={[rx + 0.34, 1.02 + bob, rz + 0.12]}>
          <mesh castShadow>
            <boxGeometry args={[0.11, 0.16, 0.11]} />
            <meshStandardMaterial
              color="#ffd38a"
              emissive="#ffcf7a"
              emissiveIntensity={1.8}
              roughness={0.5}
            />
          </mesh>
          <pointLight color="#ffcf7a" intensity={9} distance={14} decay={2} />
        </group>

        {/* Dos fareros junto a la entrada, mirando hacia el mar */}
        <group position={[1.15, 0, -13.2]} rotation={[0, 0.22, 0]}>
          <LowPolyActor
            shirtColor="#e5b822"
            coatLength="long"
            hat="beanie"
            hatColor="#2c3e50"
            pantsColor="#1a2430"
            shoeColor="#1f1f1f"
            hairColor="#3a2a1e"
            mustache
          />
        </group>
        <group position={[2.85, 0, -13.4]} rotation={[0, -0.18, 0]}>
          <LowPolyActor
            shirtColor="#e5b822"
            coatLength="long"
            hat="beanie"
            hatColor="#2c3e50"
            pantsColor="#1a2430"
            shoeColor="#2f3338"
            hairColor="#241a14"
          />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
