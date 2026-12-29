import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";

export const ARCHDAM_BLOCK2_FRAMES = 540;
export const ARCHDAM_BLOCK2_FPS = 30;
export const ARCHDAM_BLOCK2_WIDTH = 1080;
export const ARCHDAM_BLOCK2_HEIGHT = 1920;

const SKY = "#78b8ff";
const SUN_COLOR = "#fff4d6";
const CONCRETE = "#e5e8ec";
const WATER = "#1fa2c4";
const CREST = "#d9f4fa";
const TERRA_COTTA = "#8f6d4f";
const GREEN = "#5b7c47";
const HELMET_YELLOW = "#ffd34a";
const BLUEPRINT = "#dbeafe";
const ARROW_RED = "#ff5a36";
const ARROW_GREEN = "#3ddc84";
const ARROW_YELLOW = "#ffd166";

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Cámaras por escena
// ---------------------------------------------------------------------------
const Scene4Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Ligero movimiento dinámico de abajo hacia arriba mostrando el volumen de agua
  const px = THREE.MathUtils.lerp(11, 9.5, u);
  const py = THREE.MathUtils.lerp(3.2, 6.4, u);
  const pz = THREE.MathUtils.lerp(11, 7.2, u);
  camera.position.set(px, py, pz);
  const ly = THREE.MathUtils.lerp(1.6, 3.2, u);
  camera.lookAt(0, ly, -11);
  return null;
};

const Scene5Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Plano medio-cercano dramático frente a la cara curva de la presa
  const px = THREE.MathUtils.lerp(7, 4.2, u);
  const py = THREE.MathUtils.lerp(4.2, 4.6, u);
  const pz = THREE.MathUtils.lerp(9, 5.4, u);
  camera.position.set(px, py, pz);
  camera.lookAt(0, 3.0, -12);
  return null;
};

const Scene6Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Vista cenital / elevada 3/4 muy limpia sobre el arco de la presa
  const px = THREE.MathUtils.lerp(0, -5, u);
  const py = THREE.MathUtils.lerp(13, 15, u);
  const pz = THREE.MathUtils.lerp(-10, -16, u);
  camera.position.set(px, py, pz);
  const lx = THREE.MathUtils.lerp(0, -1.5, u);
  camera.lookAt(lx, 2.2, -12);
  return null;
};

// ---------------------------------------------------------------------------
// Iluminación diurna brillante y alto contraste (misma que ArchDamBlock1)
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

// Glow cálido sutil sobre la cara curva de la presa (escena 5)
const DamGlow: React.FC<{ intensity: number }> = ({ intensity }) => (
  <group position={[0, 2.6, -2]}>
    {Array.from({ length: 7 }).map((_, i) => {
      const u = i / 6;
      const angle = (u - 0.5) * 0.55 * Math.PI;
      const x = Math.sin(angle) * 8.5;
      const z = (1 - Math.cos(angle)) * 8.5 * 1.0;
      return (
        <mesh
          key={i}
          position={[x, 2.6, z]}
          rotation={[0, angle, 0]}
        >
          <boxGeometry args={[0.16, 5.6, 0.85]} />
          <meshStandardMaterial
            color="#ffd166"
            emissive="#ffd166"
            emissiveIntensity={intensity}
            roughness={0.4}
            transparent
            opacity={0.35}
            flatShading
          />
        </mesh>
      );
    })}
  </group>
);

// Espuma baja en la base de la presa (escena 5)
const Foam: React.FC = () => (
  <group position={[0, 0.1, -12]}>
    {[
      [-2.2, 0, 0.4],
      [-1.2, 0, 0.5],
      [-0.4, 0, 0.6],
      [0.4, 0, 0.5],
      [1.2, 0, 0.4],
      [2.2, 0, 0.3],
      [-2.8, 0, 1.2],
      [2.8, 0, 1.0],
    ].map(([x, y, z], i) => (
      <mesh key={i} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 0.7]} />
        <meshStandardMaterial color={CREST} roughness={0.6} flatShading />
      </mesh>
    ))}
  </group>
);

// Agua turquesa con nivel animado en Y y cresta blanca
const Water: React.FC<{
  levelY: number;
  showCrest: boolean;
  frame: number;
}> = ({ levelY, showCrest, frame }) => {
  const t = frame / 30;
  return (
    <>
      <mesh position={[0, levelY, -15]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color={WATER} roughness={0.35} metalness={0.1} flatShading />
      </mesh>
      {/* Ondas leves */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          position={[-14 + i * 5.6, levelY + 0.02, -10 + Math.sin(t + i) * 2]}
          rotation={[-Math.PI / 2, 0, Math.sin(t * 0.8 + i) * 0.1]}
        >
          <planeGeometry args={[3.2, 1.6]} />
          <meshStandardMaterial
            color={CREST}
            roughness={0.5}
            transparent
            opacity={0.55}
            flatShading
          />
        </mesh>
      ))}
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

// Flecha 3D low-poly para diagramar fuerzas (cilindro + punta cónica de color vivo)
const Arrow: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  length?: number;
}> = ({ position, rotation, color, length = 1.4 }) => (
  <mesh position={position} rotation={rotation}>
    <group>
      <mesh>
        <cylinderGeometry args={[0.12, 0.09, length, 6]} />
        <meshStandardMaterial color={color} roughness={0.7} flatShading />
      </mesh>
      <mesh position={[0, length / 2 + 0.06, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.26, 0.42, 6]} />
        <meshStandardMaterial color={color} roughness={0.7} flatShading />
      </mesh>
    </group>
  </mesh>
);

// ---------------------------------------------------------------------------
// Poses de los personajes
// ---------------------------------------------------------------------------
const engineerPose: LowPolyPose = {
  torsoRot: [0.05, 0, 0],
  headRot: [-0.05, 0.2, 0],
  rightArmRot: [-0.5, 0, 0.15],
  rightForearmRot: [-0.85, 0, 0],
  leftArmRot: [-0.5, 0, -0.15],
  leftForearmRot: [-0.85, 0, 0],
};

const rivalSurprisePose = (local: number): LowPolyPose => {
  const b = Math.sin((local / 24) * Math.PI * 2) * 0.12;
  return {
    torsoRot: [b * 0.4, 0, 0],
    headRot: [-0.05, 0, 0],
    rightArmRot: [-0.1, 0, 0.9],
    rightForearmRot: [-0.3, 0, 0],
    leftArmRot: [-0.1, 0, -0.9],
    leftForearmRot: [-0.3, 0, 0],
  };
};

// ---------------------------------------------------------------------------
// Escena 4 (frames 0-179) — La crecida del río
// ---------------------------------------------------------------------------
const Scene4: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame;
  const surprise = rivalSurprisePose(local);
  const u = smoothstep(local / 179);
  // El agua sube con fuerza: de nivel bajo a nivel alto detrás de la presa
  const levelY = THREE.MathUtils.lerp(0.05, 3.6, u);
  return (
    <>
      <DayLights />
      <Scene4Camera local={local} />
      <Dam />
      <Water levelY={levelY} showCrest={u > 0.5} frame={local} />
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
          mouthOpen={0.25}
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
          mouthOpen={0.85}
          pose={surprise}
        />
      </group>
      <group position={[1.2, 0, -3.4]} rotation={[0, -0.2, 0]}>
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
  );
};

// ---------------------------------------------------------------------------
// Escena 5 (frames 180-359) — La pared no se dobla (se vuelve más fuerte)
// ---------------------------------------------------------------------------
const Scene5: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 180;
  const u = smoothstep(local / 179);
  const glowIntensity = 0.6 + 0.4 * Math.sin((local / 26) * Math.PI * 2);
  // Agua alta conteniéndose contra la presa
  const levelY = THREE.MathUtils.lerp(3.6, 3.9, u);
  return (
    <>
      <DayLights />
      <Scene5Camera local={local} />
      <Dam />
      <DamGlow intensity={glowIntensity} />
      <Water levelY={levelY} showCrest={true} frame={local} />
      <Foam />
      <Mountain position={[-13, 1, -8]} color={TERRA_COTTA} scale={[3, 3.2, 2.6]} />
      <Mountain position={[13, 1, -10]} color={GREEN} scale={[2.8, 3, 2.9]} />
      <Mountain position={[-15, 0.5, -16]} color={GREEN} scale={[3.2, 2.8, 3]} />
      <Mountain position={[15, 0.5, -14]} color={TERRA_COTTA} scale={[3, 3.1, 2.7]} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 6 (frames 360-539) — La física en acción (flechas desviando la fuerza)
// ---------------------------------------------------------------------------
const ARROWS: Array<{
  color: string;
  basePos: [number, number, number];
  baseRot: [number, number, number];
  side: "center" | "left" | "right";
}> = (() => {
  const items: Array<{
    color: string;
    basePos: [number, number, number];
    baseRot: [number, number, number];
    side: "center" | "left" | "right";
  }> = [];
  // Flechas rojas/naranjas empujando desde el agua hacia la cara curva (centro)
  for (let i = 0; i < 5; i++) {
    items.push({
      color: i % 2 === 0 ? ARROW_RED : "#ff8a5c",
      basePos: [0, 1.6 + i * 0.35, -6],
      baseRot: [0, 0, 0],
      side: "center",
    });
  }
  // Flechas verdes/amarillas deslizándose por la curva hacia los lados contra la roca
  for (let i = 0; i < 6; i++) {
    const side: "left" | "right" = i % 2 === 0 ? "left" : "right";
    items.push({
      color: i % 2 === 0 ? ARROW_GREEN : ARROW_YELLOW,
      basePos: side === "left" ? [-3.2, 2.4, -4] : [3.2, 2.4, -4],
      baseRot: [0, side === "left" ? -0.55 : 0.55, 0],
      side,
    });
  }
  return items;
})();

const Scene6: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 360;
  const t = local / 30;
  return (
    <>
      <DayLights />
      <Scene6Camera local={local} />
      <Dam />
      <Water levelY={2.2} showCrest={false} frame={local} />
      <Mountain position={[-14, 1, -10]} color={TERRA_COTTA} scale={[3.2, 3.4, 3]} />
      <Mountain position={[14, 1, -12]} color={GREEN} scale={[3, 3.2, 2.8]} />
      <Mountain position={[-16, 0.5, -20]} color={GREEN} scale={[3.4, 3, 3.2]} />
      <Mountain position={[16, 0.5, -18]} color={TERRA_COTTA} scale={[3.2, 3.3, 3]} />
      {/* Flechas rojas/naranjas desde el agua hacia la presa */}
      {ARROWS.slice(0, 5).map((a, i) => {
        const phase = t + i * 0.5;
        const progress = Math.max(0, Math.min(1, Math.sin(phase) * 0.6 + 0.6));
        const z = -6 + progress * 5;
        const y = 1.6 + i * 0.35 + Math.sin(phase * 1.7) * 0.12;
        return (
          <Arrow
            key={`red-${i}`}
            position={[0, y, z]}
            rotation={[0, 0, 0]}
            color={a.color}
            length={1.5}
          />
        );
      })}
      {/* Flechas verdes/amarillas deslizándose a lo largo de la curva hacia los lados */}
      {ARROWS.slice(5).map((a, i) => {
        const phase = t + i * 0.45;
        const progress = Math.max(0, Math.min(1, Math.cos(phase) * 0.5 + 0.5));
        const sign = a.side === "left" ? -1 : 1;
        const x = sign * (3.2 - progress * 5.6);
        const z = -4 - progress * 3;
        const y = 2.4 + Math.sin(phase * 1.3) * 0.1;
        return (
          <Arrow
            key={`side-${i}`}
            position={[x, y, z]}
            rotation={[0, sign * 0.55, 0]}
            color={a.color}
            length={1.6}
          />
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------------------
export const ArchDamBlock2: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 1 : frame < 360 ? 2 : 3;

  return (
    <AbsoluteFill style={{ background: SKY }}>
      <ThreeCanvas
        width={ARCHDAM_BLOCK2_WIDTH}
        height={ARCHDAM_BLOCK2_HEIGHT}
        shadows
        camera={{ fov: 45, near: 0.1, far: 120, position: [11, 3.2, 11] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[SKY]} />
        <fog attach="fog" args={[SKY, 6, 75]} />
        {scene === 1 && <Scene4 frame={frame} />}
        {scene === 2 && <Scene5 frame={frame} />}
        {scene === 3 && <Scene6 frame={frame} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
