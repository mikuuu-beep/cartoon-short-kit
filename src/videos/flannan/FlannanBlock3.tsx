import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, getWalkPose, type LowPolyPose } from "../shared/LowPolyActor";
import { FLANNAN_BG, FLANNAN_FPS, FlannanTerrain, FlannanWaves, Lighthouse } from "./FlannanEnv";

export const FLANNAN_BLOCK3_FRAMES = 720;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

// ---------------------------------------------------------------------------
// Escena 7: la ola gigante (frames 0-179)
// ---------------------------------------------------------------------------
const makeWaveGeo = (
  w: number,
  h: number,
  curl: number,
  segX = 24,
  segY = 10,
  crestAmp = 0.3
) => {
  const g = new THREE.PlaneGeometry(w, h, segX, segY);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = y / h + 0.5;
    // Curvatura general + ondulación orgánica en Z y cresta irregular en Y
    const z =
      -0.018 * x * x +
      Math.sin(x * 0.9 + v * 2.2) * 0.24 +
      curl +
      Math.pow(v, 3) * 0.35;
    const yCrest = y + v * v * (Math.sin(x * 1.55) * crestAmp + Math.cos(x * 0.72) * crestAmp * 0.6);
    pos.setZ(i, z);
    pos.setY(i, yCrest);
  }
  g.computeVertexNormals();
  return g;
};

const GiantWave: React.FC<{ local: number }> = ({ local }) => {
  const W = 20;
  const H = 8.6;
  const wallGeo = useMemo(() => makeWaveGeo(W, H, 0, 24, 10, 0.32), []);
  const crestGeo = useMemo(() => makeWaveGeo(W, 1.05, 0.95, 24, 2, 0.22), []);
  const u = smoothstep(local / 179);
  const y = THREE.MathUtils.lerp(-9.2, 0.35, u);
  const z = THREE.MathUtils.lerp(-12.8, -9.7, u);
  const sway = Math.sin(local * 0.045) * 0.012;

  return (
    <group position={[0, y, z]} rotation={[0.03, sway, 0]}>
      <mesh geometry={wallGeo} receiveShadow>
        <meshStandardMaterial
          color="#0b2238"
          roughness={0.42}
          metalness={0.08}
          flatShading
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Franja continua de cresta superior */}
      <mesh geometry={crestGeo} position={[0, H / 2 + 0.15, 0]}>
        <meshStandardMaterial
          color="#4c7499"
          roughness={0.35}
          flatShading
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

const Scene7Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(0.45, 0.2, u),
    THREE.MathUtils.lerp(1.82, 2.0, u),
    THREE.MathUtils.lerp(5.9, 5.1, u)
  );
  camera.lookAt(0.05, THREE.MathUtils.lerp(1.75, 1.95, u), -3.4);
  return null;
};

const Keeper: React.FC<{
  position: [number, number, number];
  scale?: number;
  mustache?: boolean;
  shirtColor?: string;
}> = ({ position, scale = 1, mustache = false, shirtColor = "#e5b822" }) => (
  <group position={position} scale={scale} rotation={[0, Math.PI, 0]}>
    <LowPolyActor
      shirtColor={shirtColor}
      coatLength="long"
      hat="beanie"
      hatColor="#2c3e50"
      pantsColor="#1a2430"
      shoeColor="#1f1f1f"
      hairColor="#2b1f18"
      mustache={mustache}
    />
  </group>
);

const Scene7: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame;
  return (
    <>
      <ambientLight intensity={0.26} color="#6d84a8" />
      <hemisphereLight args={["#9dc2ff", "#0a1422", 0.36]} />
      {/* Contraluz lunar frío para marcar las siluetas */}
      <directionalLight
        color="#9dc2ff"
        intensity={1.85}
        position={[-3, 10, -26]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      {/* Luna */}
      <mesh position={[-7.5, 9.5, -26]}>
        <circleGeometry args={[1.5, 10]} />
        <meshBasicMaterial color="#cfe4ff" />
      </mesh>
      <Scene7Camera local={local} />

      {/* Mar oscuro */}
      <mesh position={[0, -1.6, -20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[120, 80]} />
        <meshStandardMaterial color="#071629" roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Muelle / borde rocoso */}
      <mesh position={[0, -0.35, -1.6]} receiveShadow castShadow>
        <boxGeometry args={[11, 0.7, 5.2]} />
        <meshStandardMaterial color="#222b38" roughness={0.95} flatShading />
      </mesh>
      {[-3.6, -2.6, -1.6, -0.6].map((pz, i) => (
        <mesh key={i} position={[0, 0.03, pz]} receiveShadow>
          <boxGeometry args={[10.6, 0.1, 0.72]} />
          <meshStandardMaterial color="#3a2c20" roughness={0.92} flatShading />
        </mesh>
      ))}
      {[
        [-5.1, 0.1, -2.8, 1.2],
        [5.2, 0.15, -2.3, 1.4],
        [-4.4, 0.25, 0.2, 1.0],
        [4.6, 0.2, 0.4, 1.1],
      ].map(([x, y, z, s], i) => (
        <mesh key={`r${i}`} position={[x, y, z]} scale={[s, s * 0.75, s]} rotation={[0.2, i * 0.7, 0.1]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#283240" roughness={0.95} flatShading />
        </mesh>
      ))}

      {/* Tres fareros mirando al mar */}
      <Keeper position={[-1.15, 0.08, -2.35]} scale={1.0} />
      <Keeper position={[0, 0.08, -2.45]} scale={1.02} mustache />
      <Keeper position={[1.15, 0.08, -2.35]} scale={0.98} shirtColor="#dcae1d" />

      <GiantWave local={local} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 8: cajas intactas y puerta cerrada (frames 180-359)
// ---------------------------------------------------------------------------
const Crate: React.FC<{ position: [number, number, number]; size?: number }> = ({
  position,
  size = 0.68,
}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial color="#6b4f32" roughness={0.9} flatShading />
    </mesh>
    {/* Listones oscuros */}
    {[-1, 1].map((sx) =>
      [-1, 1].map((sz) => (
        <mesh key={`${sx}${sz}`} position={[(sx * size) / 2, 0, (sz * size) / 2 - sz * 0.035]}>
          <boxGeometry args={[0.07, size + 0.02, 0.07]} />
          <meshStandardMaterial color="#49341f" roughness={0.92} flatShading />
        </mesh>
      ))
    )}
    <mesh position={[0, 0, size / 2 + 0.005]}>
      <boxGeometry args={[size + 0.04, 0.07, 0.02]} />
      <meshStandardMaterial color="#49341f" roughness={0.92} flatShading />
    </mesh>
    <mesh position={[0, size / 2 - 0.1, size / 2 + 0.005]}>
      <boxGeometry args={[size + 0.04, 0.07, 0.02]} />
      <meshStandardMaterial color="#49341f" roughness={0.92} flatShading />
    </mesh>
  </group>
);

const Scene8Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(-0.2, 0.05, u),
    THREE.MathUtils.lerp(1.68, 1.58, u),
    THREE.MathUtils.lerp(1.15, 0.85, u)
  );
  camera.lookAt(-0.02, 1.28, -7.0);
  return null;
};

const Scene8: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 180;
  const enter = smoothstep(local / 120);

  const rx = THREE.MathUtils.lerp(-1.15, -0.55, enter);
  const rz = THREE.MathUtils.lerp(-3.95, -4.95, enter);
  const yaw = Math.atan2(0.3 - rx, -7.35 - rz);

  const pose = useMemo<LowPolyPose>(() => {
    const base: LowPolyPose =
      local < 120 ? getWalkPose(local, FLANNAN_FPS, 0.9) : { hipsRot: [0, 0, 0] };
    return {
      ...base,
      rightArmRot: [-1.15, 0, -0.15],
      rightForearmRot: [-0.1, 0, 0],
    };
  }, [local]);

  const lx = -0.16;
  const lz = 0.44;
  const hx = rx + lx * Math.cos(yaw) + lz * Math.sin(yaw);
  const hz = rz - lx * Math.sin(yaw) + lz * Math.cos(yaw);

  return (
    <>
      <ambientLight intensity={0.34} color="#7f96b5" />
      <hemisphereLight args={["#9dc2ff", "#162030", 0.48]} />
      <directionalLight
        color="#9dc2ff"
        intensity={1.05}
        position={[7, 14, 5]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={55}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      <Scene8Camera local={local} />

      <FlannanTerrain />
      <Lighthouse glow={0} />

      {/* Fachada de entrada */}
      <group position={[0.2, 0, -8.6]}>
        <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 3.3, 0.55]} />
          <meshStandardMaterial color="#36414f" roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 3.42, 0.05]} castShadow>
          <boxGeometry args={[5.1, 0.26, 0.72]} />
          <meshStandardMaterial color="#2b3442" roughness={0.95} flatShading />
        </mesh>
        {/* Marco de la puerta */}
        <mesh position={[0.32, 1.35, 0.32]} castShadow>
          <boxGeometry args={[1.46, 2.55, 0.16]} />
          <meshStandardMaterial color="#1c2530" roughness={0.9} flatShading />
        </mesh>
        {/* Puerta principal */}
        <mesh position={[0.32, 1.24, 0.4]} castShadow receiveShadow>
          <boxGeometry args={[1.14, 2.28, 0.14]} />
          <meshStandardMaterial color="#4a3423" roughness={0.88} flatShading />
        </mesh>
        {/* Tablones de la puerta */}
        {[-0.36, -0.12, 0.12, 0.36].map((dx, i) => (
          <mesh key={i} position={[0.32 + dx, 1.24, 0.48]}>
            <boxGeometry args={[0.025, 2.24, 0.015]} />
            <meshStandardMaterial color="#2e2015" roughness={0.92} />
          </mesh>
        ))}
        {/* Bisagras metálicas */}
        {[0.7, 1.85].map((hy, i) => (
          <mesh key={i} position={[-0.12, hy, 0.49]}>
            <boxGeometry args={[0.26, 0.1, 0.06]} />
            <meshStandardMaterial color="#8e9aa6" roughness={0.4} metalness={0.75} flatShading />
          </mesh>
        ))}
        {/* Cerrojo metálico firme cerrado */}
        <mesh position={[0.52, 1.28, 0.52]} castShadow>
          <boxGeometry args={[0.62, 0.11, 0.08]} />
          <meshStandardMaterial color="#9aa7b4" roughness={0.35} metalness={0.8} flatShading />
        </mesh>
        <mesh position={[0.74, 1.24, 0.55]} castShadow>
          <boxGeometry args={[0.2, 0.28, 0.1]} />
          <meshStandardMaterial color="#7f8c99" roughness={0.4} metalness={0.8} flatShading />
        </mesh>
        {/* Aldaba */}
        <mesh position={[0.02, 1.15, 0.5]} castShadow>
          <dodecahedronGeometry args={[0.07, 0]} />
          <meshStandardMaterial color="#8e9aa6" roughness={0.4} metalness={0.8} flatShading />
        </mesh>
      </group>

      {/* Cajas de madera perfectamente apiladas */}
      <Crate position={[-0.95, 0.36, -7.55]} />
      <Crate position={[-0.27, 0.36, -7.55]} />
      <Crate position={[-0.61, 1.05, -7.55]} />

      {/* Investigador entrando desde un lado con la linterna */}
      <group position={[rx, 0, rz]} rotation={[0, yaw, 0]}>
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

      {/* Linterna cálida (solo pointLight, sin cono) */}
      <group position={[hx, 1.25, hz]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0, 0.08]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.2]} />
          <meshStandardMaterial
            color="#ffd38a"
            emissive="#ffcf7a"
            emissiveIntensity={1.4}
            roughness={0.5}
          />
        </mesh>
        <pointLight position={[0, 0, 0.45]} color="#ffcf7a" intensity={7} distance={13} decay={2} />
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 9: el abrigo olvidado y el relámpago (frames 360-539)
// ---------------------------------------------------------------------------
const RoomShell: React.FC = () => (
  <>
    <mesh position={[0, 0, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[8, 8]} />
      <meshStandardMaterial color="#1f2834" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[0, 2, -3.65]} receiveShadow>
      <boxGeometry args={[8, 4, 0.2]} />
      <meshStandardMaterial color="#2a3544" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[-4, 2, 0.25]} receiveShadow>
      <boxGeometry args={[0.2, 4, 8]} />
      <meshStandardMaterial color="#242e3c" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[4, 2, 0.25]} receiveShadow>
      <boxGeometry args={[0.2, 4, 8]} />
      <meshStandardMaterial color="#242e3c" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[0, 4, 0.25]}>
      <boxGeometry args={[8, 0.15, 8]} />
      <meshStandardMaterial color="#1a222d" roughness={0.95} flatShading />
    </mesh>
  </>
);

const CoatRackLit: React.FC = () => (
  <group position={[0.45, 0, -2.35]}>
    <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.27, 0.34, 0.08, 8]} />
      <meshStandardMaterial color="#3a2a1c" roughness={0.9} flatShading />
    </mesh>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.045, 0.06, 2.05, 8]} />
      <meshStandardMaterial color="#4a3523" roughness={0.88} flatShading />
    </mesh>
    <mesh position={[0, 2.12, 0]} castShadow>
      <dodecahedronGeometry args={[0.09, 0]} />
      <meshStandardMaterial color="#3a2a1c" roughness={0.9} flatShading />
    </mesh>

    {/* Gancho 1 vacío */}
    <group position={[-0.02, 1.78, 0.02]} rotation={[0, 0.55, 0]}>
      <mesh position={[0.13, 0, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.26, 0.045, 0.045]} />
        <meshStandardMaterial color="#5a4129" roughness={0.85} flatShading />
      </mesh>
    </group>
    {/* Gancho 2 vacío */}
    <group position={[-0.02, 1.78, -0.02]} rotation={[0, 2.45, 0]}>
      <mesh position={[0.13, 0, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.26, 0.045, 0.045]} />
        <meshStandardMaterial color="#5a4129" roughness={0.85} flatShading />
      </mesh>
    </group>

    {/* Gancho 3 con el abrigo amarillo colgado directamente */}
    <group position={[-0.02, 1.78, 0.02]} rotation={[0, -0.85, 0]}>
      <mesh position={[0.13, 0, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.26, 0.045, 0.045]} />
        <meshStandardMaterial color="#5a4129" roughness={0.85} flatShading />
      </mesh>
      <group position={[0.22, -0.02, 0]}>
        <mesh position={[0, -0.38, 0]} scale={[1, 1, 0.72]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.26, 0.74, 6]} />
          <meshStandardMaterial color="#e5b822" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[-0.22, -0.34, 0]} rotation={[0, 0, 0.12]} castShadow>
          <cylinderGeometry args={[0.055, 0.07, 0.52, 6]} />
          <meshStandardMaterial color="#e5b822" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0.22, -0.34, 0]} rotation={[0, 0, -0.12]} castShadow>
          <cylinderGeometry args={[0.055, 0.07, 0.52, 6]} />
          <meshStandardMaterial color="#e5b822" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0, 0.03, 0]} scale={[1, 0.85, 0.9]} castShadow>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial color="#d9ad1f" roughness={0.6} flatShading />
        </mesh>
      </group>
    </group>
  </group>
);

/** Pulso de relámpago: frames globales 420-435 y 480-490 */
const lightningAt = (frame: number): number => {
  const pulse = (start: number, end: number) => {
    if (frame < start || frame > end) return 0;
    const t = (frame - start) / (end - start);
    return t < 0.16 ? t / 0.16 : Math.pow(1 - (t - 0.16) / 0.84, 2);
  };
  return Math.max(pulse(420, 435), pulse(480, 490));
};

/** Pared de piedra low-poly detrás del perchero, lista para recibir la sombra del relámpago */
const StoneWall: React.FC = () => {
  const rows = 4;
  const cols = 6;
  const tones = ["#222c38", "#1e2835", "#1c2633"];
  const blocks: { x: number; y: number; tone: string }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      blocks.push({
        x: -3.0 + c * 1.2 + (r % 2 === 0 ? 0 : 0.12),
        y: 0.55 + r * 0.95,
        tone: tones[(r + c) % tones.length],
      });
    }
  }
  return (
    <group position={[0, 0, -3.5]}>
      {blocks.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, 0]} receiveShadow>
          <boxGeometry args={[1.14, 0.9, 0.1]} />
          <meshStandardMaterial color={b.tone} roughness={0.95} flatShading />
        </mesh>
      ))}
    </group>
  );
};

const Scene9Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(-0.35, 0.05, u),
    THREE.MathUtils.lerp(1.72, 1.54, u),
    THREE.MathUtils.lerp(3.25, 2.45, u)
  );
  camera.lookAt(0.4, 1.34, -2.3);
  return null;
};

const Scene9: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 360;
  const flash = lightningAt(frame);

  return (
    <>
      <ambientLight intensity={0.42 + flash * 0.15} color="#8aa2c0" />
      <hemisphereLight args={["#9dc2ff", "#162030", 0.54]} />
      {/* Luz fría base */}
      <directionalLight color="#9dc2ff" intensity={0.58} position={[-3, 4, 3]} />
      {/* Relámpago: luz fría lateral que proyecta sombra larga en la pared */}
      <directionalLight
        color="#cfe4ff"
        intensity={flash * 8}
        position={[4.5, 3.0, 2.2]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={25}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      {/* Luz cálida suave para leer bien el abrigo */}
      <pointLight position={[0.5, 2.35, -1.2]} color="#ffd9a0" intensity={2.4} distance={7} decay={2} />
      <Scene9Camera local={local} />

      <RoomShell />
      <StoneWall />
      <CoatRackLit />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 10: cierre (frames 540-719)
// ---------------------------------------------------------------------------
const Scene10Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(2.2, 4.2, u),
    THREE.MathUtils.lerp(5.3, 4.4, u),
    THREE.MathUtils.lerp(-5.5, 21.0, u)
  );
  camera.lookAt(2.2, THREE.MathUtils.lerp(5.0, 4.4, u), -16);
  return null;
};

const Scene10: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 540;
  // La luz del faro se atenúa hasta apagarse del todo en torno al frame 680
  const fade = 1 - smoothstep((frame - 618) / 62);
  const glow = 0.9 * fade;

  return (
    <>
      <ambientLight intensity={0.3} color="#6d84a8" />
      <hemisphereLight args={["#9dc2ff", "#0a1422", 0.4]} />
      <directionalLight
        color="#9dc2ff"
        intensity={1.2}
        position={[-6, 14, 4]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={80}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
      />
      <Scene10Camera local={local} />

      {/* Mar negro y vacío alrededor del peñasco del faro */}
      <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#05111f" roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[2.2, -0.15, -16]} scale={[5.4, 1.7, 5.4]} receiveShadow castShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#1d2632" roughness={0.95} flatShading />
      </mesh>
      <FlannanWaves frame={frame} />
      <Lighthouse glow={glow} beamRotation={frame * 0.022} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Composición
// ---------------------------------------------------------------------------
export const FlannanBlock3: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 7 : frame < 360 ? 8 : frame < 540 ? 9 : 10;

  const overlayOpacity = smoothstep((frame - 600) / 40);

  return (
    <AbsoluteFill style={{ background: FLANNAN_BG }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{ fov: 42, near: 0.1, far: 200, position: [0.4, 1.9, 5.5] }}
      >
        <color attach="background" args={[scene === 9 ? "#070d16" : FLANNAN_BG]} />
        {scene === 9 && <fog attach="fog" args={["#070d16", 9, 42]} />}
        {scene === 10 && <fog attach="fog" args={[FLANNAN_BG, 14, 80]} />}

        {scene === 7 && <Scene7 frame={frame} />}
        {scene === 8 && <Scene8 frame={frame} />}
        {scene === 9 && <Scene9 frame={frame} />}
        {scene === 10 && <Scene10 frame={frame} />}
      </ThreeCanvas>

      {frame >= 600 && (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: 230,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              opacity: overlayOpacity,
              transform: `translateY(${THREE.MathUtils.lerp(18, 0, overlayOpacity)}px)`,
              color: "#e6eefc",
              fontFamily: "'Helvetica Neue', Arial, sans-serif",
              fontSize: 54,
              fontWeight: 700,
              letterSpacing: 6,
              textAlign: "center",
              textShadow: "0 2px 18px rgba(0,0,0,0.85)",
            }}
          >
            ¿UNA OLA O ALGO PEOR?
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
