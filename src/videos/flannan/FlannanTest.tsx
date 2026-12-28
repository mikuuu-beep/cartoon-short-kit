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
  Lighthouse,
  flannanResearcherAt,
} from "./FlannanEnv";

export const FLANNAN_TEST_FRAMES = 180;

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

const CameraRig: React.FC<{ target: [number, number, number] }> = ({ target }) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();
  const u = smoothstep(frame / FLANNAN_TEST_FRAMES);
  const rx = flannanResearcherAt(frame, FLANNAN_TEST_FRAMES)[0];

  // Encuadre abierto y ligeramente a la izquierda: el investigador nunca toca el borde.
  const px = THREE.MathUtils.lerp(1.0 + rx * 0.3, 0.7 + rx * 0.35, u);
  const py = THREE.MathUtils.lerp(2.85, 2.55, u);
  const pz = THREE.MathUtils.lerp(12.2, 4.6, u);

  camera.position.set(px, py, pz);
  camera.lookAt(target[0], target[1], target[2]);
  return null;
};

export const FlannanTest: React.FC = () => {
  const frame = useCurrentFrame();

  // Parpadeo suave de la cabina del faro
  const glow = Math.max(
    0.18,
    0.55 + 0.25 * Math.sin(frame * 0.21) + 0.15 * Math.sin(frame * 0.67 + 1.3)
  );

  const walkPose = useMemo(() => getWalkPose(frame, FLANNAN_FPS, FLANNAN_WALK_SPEED), [frame]);
  const [rx, ry, rz] = flannanResearcherAt(frame, FLANNAN_TEST_FRAMES);
  const bob = Math.abs(Math.sin((frame / FLANNAN_FPS) * Math.PI * 2 * FLANNAN_WALK_SPEED)) * 0.02;

  const lookTarget: [number, number, number] = [rx * 0.55 + 0.3, 1.5, rz - 5.5];

  return (
    <AbsoluteFill style={{ background: FLANNAN_BG }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{ fov: 42, near: 0.1, far: 200, position: [1.0, 2.85, 12.2] }}
      >
        <color attach="background" args={[FLANNAN_BG]} />
        <fog attach="fog" args={[FLANNAN_BG, 7, 44]} />

        <ambientLight intensity={0.35} color="#6d84a8" />
        <hemisphereLight args={["#9dc2ff", "#162030", 0.45]} />
        <directionalLight
          color="#9dc2ff"
          intensity={1.45}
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

        <FlannanTerrain />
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

        {/* Linterna cálida en la mano del investigador (luz adelantada +Z) */}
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
