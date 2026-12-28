import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";
import { FLANNAN_BG } from "./FlannanEnv";

export const FLANNAN_BLOCK2_FRAMES = 540;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

// ---------------------------------------------------------------------------
// Interiores low-poly reutilizables
// ---------------------------------------------------------------------------
const RoomShell: React.FC<{ width?: number; depth?: number }> = ({ width = 8, depth = 8 }) => (
  <>
    <mesh position={[0, 0, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial color="#1f2834" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[0, 2, -3.65]} receiveShadow>
      <boxGeometry args={[width, 4, 0.2]} />
      <meshStandardMaterial color="#2a3544" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[-width / 2, 2, 0.25]} receiveShadow>
      <boxGeometry args={[0.2, 4, depth]} />
      <meshStandardMaterial color="#242e3c" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[width / 2, 2, 0.25]} receiveShadow>
      <boxGeometry args={[0.2, 4, depth]} />
      <meshStandardMaterial color="#242e3c" roughness={0.95} flatShading />
    </mesh>
    <mesh position={[0, 4, 0.25]}>
      <boxGeometry args={[width, 0.15, depth]} />
      <meshStandardMaterial color="#1a222d" roughness={0.95} flatShading />
    </mesh>
  </>
);

// ---------------------------------------------------------------------------
// Escena 4: perchero de madera junto a la entrada (frames 0-179)
// ---------------------------------------------------------------------------
const CoatRack: React.FC = () => (
  <group position={[1.3, 0, -2.4]}>
    {/* Base */}
    <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.27, 0.34, 0.08, 8]} />
      <meshStandardMaterial color="#3a2a1c" roughness={0.9} flatShading />
    </mesh>
    {/* Poste */}
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.045, 0.06, 2.05, 8]} />
      <meshStandardMaterial color="#4a3523" roughness={0.88} flatShading />
    </mesh>
    {/* Remate */}
    <mesh position={[0, 2.12, 0]} castShadow>
      <dodecahedronGeometry args={[0.09, 0]} />
      <meshStandardMaterial color="#3a2a1c" roughness={0.9} flatShading />
    </mesh>

    {/* Gancho 1 (vacío) */}
    <group position={[-0.02, 1.78, 0.02]} rotation={[0, 0.55, 0]}>
      <mesh position={[0.13, 0, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.26, 0.045, 0.045]} />
        <meshStandardMaterial color="#5a4129" roughness={0.85} flatShading />
      </mesh>
    </group>
    {/* Gancho 2 (vacío) */}
    <group position={[-0.02, 1.78, -0.02]} rotation={[0, 2.45, 0]}>
      <mesh position={[0.13, 0, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.26, 0.045, 0.045]} />
        <meshStandardMaterial color="#5a4129" roughness={0.85} flatShading />
      </mesh>
    </group>

    {/* Gancho 3 con abrigo amarillo */}
    <group position={[-0.02, 1.78, 0.02]} rotation={[0, -0.85, 0]}>
      <mesh position={[0.13, 0, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.26, 0.045, 0.045]} />
        <meshStandardMaterial color="#5a4129" roughness={0.85} flatShading />
      </mesh>
      {/* Abrigo impermeable low-poly colgado */}
      <group position={[0.2, 1.72, 0]}>
        <mesh position={[0, -0.38, 0]} scale={[1, 1, 0.72]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.26, 0.74, 6]} />
          <meshStandardMaterial color="#e5b822" roughness={0.55} flatShading />
        </mesh>
        {/* Mangas */}
        <mesh position={[-0.22, -0.34, 0]} rotation={[0, 0, 0.12]} castShadow>
          <cylinderGeometry args={[0.055, 0.07, 0.52, 6]} />
          <meshStandardMaterial color="#e5b822" roughness={0.55} flatShading />
        </mesh>
        <mesh position={[0.22, -0.34, 0]} rotation={[0, 0, -0.12]} castShadow>
          <cylinderGeometry args={[0.055, 0.07, 0.52, 6]} />
          <meshStandardMaterial color="#e5b822" roughness={0.55} flatShading />
        </mesh>
        {/* Capucha */}
        <mesh position={[0, 0.03, 0]} scale={[1, 0.85, 0.9]} castShadow>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial color="#d9ad1f" roughness={0.6} flatShading />
        </mesh>
      </group>
    </group>
  </group>
);

const Scene4Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(0.2, 0.5, u),
    THREE.MathUtils.lerp(1.82, 1.7, u),
    THREE.MathUtils.lerp(3.9, 3.45, u)
  );
  camera.lookAt(0.35, 1.32, -1.75);
  return null;
};

const Scene4: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame;

  // Investigador a la izquierda, apuntando la linterna al perchero
  const rx = -1.05;
  const rz = 0.1;
  const yaw = Math.atan2(1.3 - rx, -2.4 - rz);

  const pose = useMemo<LowPolyPose>(
    () => ({
      hipsRot: [0, 0, 0],
      torsoRot: [0.04, 0, 0],
      headRot: [0.02, 0, 0],
      leftArmRot: [0.05, 0, 0.12],
      leftForearmRot: [-0.2, 0, 0],
      rightArmRot: [-1.25, 0, -0.14],
      rightForearmRot: [-0.12, 0, 0],
      leftLegRot: [0, 0, 0],
      leftShinRot: [0, 0, 0],
      rightLegRot: [0, 0, 0],
      rightShinRot: [0, 0, 0],
    }),
    []
  );

  const lx = -0.16;
  const lz = 0.44;
  const hx = rx + lx * Math.cos(yaw) + lz * Math.sin(yaw);
  const hz = rz - lx * Math.sin(yaw) + lz * Math.cos(yaw);
  const breathe = Math.sin(local * 0.06) * 0.006;

  const beamGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.75, 3.2, 10, 1, true);
    g.translate(0, -1.6, 0);
    return g;
  }, []);

  return (
    <>
      <ambientLight intensity={0.26} color="#7f96b5" />
      <hemisphereLight args={["#9dc2ff", "#10161f", 0.38]} />
      <directionalLight
        color="#9dc2ff"
        intensity={0.55}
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
      <Scene4Camera local={local} />

      <RoomShell />

      {/* Puerta de entrada junto al perchero */}
      <group position={[2.35, 0, -3.5]}>
        <mesh position={[0, 1.2, 0.02]} receiveShadow>
          <boxGeometry args={[1.35, 2.4, 0.1]} />
          <meshStandardMaterial color="#1d2530" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 1.15, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 2.25, 0.1]} />
          <meshStandardMaterial color="#3a2a1c" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0.42, 1.12, 0.14]} castShadow>
          <dodecahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial color="#8a7a55" roughness={0.5} metalness={0.4} flatShading />
        </mesh>
      </group>

      <CoatRack />

      <group position={[rx, breathe, rz]} rotation={[0, yaw, 0]}>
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

      {/* Linterna cálida del investigador (solo luz puntual + haz muy sutil) */}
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
        <pointLight position={[0, 0, 0.45]} color="#ffcf7a" intensity={5.5} distance={10} decay={2} />
        <mesh geometry={beamGeo} position={[0, 0, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial
            color="#ffe2ad"
            transparent
            opacity={0.03}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 5: primer plano del diario de guardia (frames 180-359)
// ---------------------------------------------------------------------------
const makeLogbookTexture = (): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 720;
  const ctx = c.getContext("2d")!;

  // Papel envejecido
  const paper = ctx.createLinearGradient(0, 0, 1024, 720);
  paper.addColorStop(0, "#e9dfc4");
  paper.addColorStop(0.5, "#e2d6b8");
  paper.addColorStop(1, "#d8caa9");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1024, 720);

  // Manchas y sombra del lomo
  for (let i = 0; i < 70; i++) {
    const x = (i * 197) % 1024;
    const y = (i * 313) % 720;
    ctx.fillStyle = `rgba(110, 88, 54, ${0.03 + (i % 4) * 0.01})`;
    ctx.beginPath();
    ctx.arc(x, y, 18 + (i % 5) * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  const gutter = ctx.createLinearGradient(472, 0, 552, 0);
  gutter.addColorStop(0, "rgba(60, 42, 20, 0)");
  gutter.addColorStop(0.5, "rgba(60, 42, 20, 0.38)");
  gutter.addColorStop(1, "rgba(60, 42, 20, 0)");
  ctx.fillStyle = gutter;
  ctx.fillRect(462, 0, 100, 720);

  // Renglones tenues
  ctx.strokeStyle = "rgba(80, 100, 130, 0.18)";
  ctx.lineWidth = 1.5;
  for (let y = 120; y <= 660; y += 46) {
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(450, y);
    ctx.moveTo(574, y);
    ctx.lineTo(964, y);
    ctx.stroke();
  }

  // Título página izquierda
  ctx.fillStyle = "#3d3226";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("DIARIO DE GUARDIA", 74, 92);
  ctx.font = "italic 20px Georgia, serif";
  ctx.fillStyle = "rgba(61, 50, 38, 0.8)";
  ctx.fillText("Faro de las Islas Flannan", 86, 122);

  // Líneas manuscritas (trazos ondulados)
  ctx.strokeStyle = "rgba(42, 36, 30, 0.78)";
  ctx.lineCap = "round";
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed % 1000) / 1000;
  };
  const drawLine = (x0: number, x1: number, y: number) => {
    ctx.lineWidth = 2 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    let x = x0;
    let up = true;
    while (x < x1) {
      const step = 9 + rnd() * 13;
      x += step;
      const yy = y + (up ? -1 : 1) * (4 + rnd() * 9);
      ctx.quadraticCurveTo(x - step / 2, yy, Math.min(x, x1), y + (rnd() - 0.5) * 4);
      up = !up;
    }
    ctx.stroke();
  };
  for (let i = 0; i < 8; i++) drawLine(84, 448, 168 + i * 46);
  ctx.fillStyle = "rgba(140, 36, 28, 0.85)";
  ctx.font = "bold 25px Georgia, serif";
  ctx.fillText("Turno de noche", 84, 606);
  ctx.fillStyle = "rgba(42, 36, 30, 0.75)";
  ctx.font = "italic 20px Georgia, serif";
  ctx.fillText("E. Muirhead", 300, 606);

  // Página derecha: fechas destacadas
  ctx.fillStyle = "#7d2320";
  ctx.font = "bold 54px Georgia, serif";
  ctx.fillText("12 DIC - 15 DIC", 580, 106);
  ctx.strokeStyle = "rgba(125, 35, 32, 0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(584, 126);
  ctx.lineTo(950, 126);
  ctx.stroke();

  for (let i = 0; i < 8; i++) drawLine(590, 954, 178 + i * 46);

  // Firma / sello pequeño
  ctx.strokeStyle = "rgba(42, 36, 30, 0.7)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(780, 610, 88, 28, -0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(42, 36, 30, 0.7)";
  ctx.font = "italic 19px Georgia, serif";
  ctx.fillText("visto y conforme", 704, 616);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

const Scene5Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  // Paneo suave sobre el diario
  camera.position.set(
    THREE.MathUtils.lerp(-0.38, 0.38, u),
    THREE.MathUtils.lerp(1.92, 1.82, u),
    THREE.MathUtils.lerp(1.5, 1.36, u)
  );
  camera.lookAt(THREE.MathUtils.lerp(-0.22, 0.22, u), 0.9, -0.38);
  return null;
};

const Scene5: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 180;
  const u = smoothstep(local / 179);
  const logTex = useMemo(makeLogbookTexture, []);

  const lean = THREE.MathUtils.lerp(0.16, 0.4, u);
  const pose = useMemo<LowPolyPose>(
    () => ({
      hipsRot: [0, 0, 0],
      torsoRot: [lean, 0, 0],
      headRot: [0.28 + lean * 0.3, 0, 0],
      leftArmRot: [-0.62, 0, 0.16],
      leftForearmRot: [-0.5, 0, 0],
      rightArmRot: [-0.62, 0, -0.16],
      rightForearmRot: [-0.5, 0, 0],
      leftLegRot: [0, 0, 0],
      leftShinRot: [0, 0, 0],
      rightLegRot: [0, 0, 0],
      rightShinRot: [0, 0, 0],
    }),
    [lean]
  );

  return (
    <>
      <ambientLight intensity={0.28} color="#8297b4" />
      <hemisphereLight args={["#9dc2ff", "#141a22", 0.35]} />
      <directionalLight
        color="#9dc2ff"
        intensity={0.65}
        position={[-4, 5, 2]}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      {/* Luz cálida sobre el diario */}
      <pointLight position={[0.1, 1.85, -0.15]} color="#ffd9a0" intensity={4.2} distance={7} decay={2} />
      <Scene5Camera local={local} />

      <RoomShell />

      {/* Mesa de madera */}
      <group position={[0, 0, -0.35]}>
        <mesh position={[0, 0.83, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.11, 2.1]} />
          <meshStandardMaterial color="#4b3624" roughness={0.9} flatShading />
        </mesh>
        {/* Tablones */}
        {[-1.0, -0.33, 0.33, 1.0].map((x, i) => (
          <mesh key={i} position={[x, 0.888, 0]} receiveShadow>
            <boxGeometry args={[0.02, 0.012, 2.02]} />
            <meshStandardMaterial color="#2f2116" roughness={0.95} />
          </mesh>
        ))}
        {[
          [-1.45, -0.85],
          [1.45, -0.85],
          [-1.45, 0.85],
          [1.45, 0.85],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.39, z]} castShadow receiveShadow>
            <boxGeometry args={[0.12, 0.78, 0.12]} />
            <meshStandardMaterial color="#3b2a1b" roughness={0.9} flatShading />
          </mesh>
        ))}
      </group>

      {/* Diario abierto */}
      <group position={[0, 0.9, -0.35]}>
        <mesh position={[0, -0.015, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.63, 0.035, 1.15]} />
          <meshStandardMaterial color="#3a281a" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.55, 1.09]} />
          <meshStandardMaterial map={logTex} roughness={0.88} />
        </mesh>
      </group>

      {/* Investigador inclinándose sobre la mesa */}
      <group position={[0.35, 0, -1.58]} rotation={[0, 0.12, 0]}>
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
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 6: mapa del Atlántico Norte + sello y texto (frames 360-539)
// ---------------------------------------------------------------------------
const makeMapTexture = (): THREE.CanvasTexture => {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const ctx = c.getContext("2d")!;

  // Océano en tonos azules
  const ocean = ctx.createLinearGradient(0, 0, 0, 1920);
  ocean.addColorStop(0, "#081a30");
  ocean.addColorStop(0.55, "#0d2a4a");
  ocean.addColorStop(1, "#10365b");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1080, 1920);

  const glow = ctx.createRadialGradient(540, 760, 60, 540, 760, 900);
  glow.addColorStop(0, "rgba(66, 128, 188, 0.22)");
  glow.addColorStop(1, "rgba(8, 26, 48, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Retícula
  ctx.strokeStyle = "rgba(146, 186, 226, 0.11)";
  ctx.lineWidth = 2;
  for (let x = 135; x < 1080; x += 135) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1920);
    ctx.stroke();
  }
  for (let y = 120; y < 1920; y += 135) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }

  // Masas de tierra low-poly estilizadas
  const poly = (pts: [number, number][], fill: string, stroke: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.stroke();
  };
  const LAND = "#173857";
  const EDGE = "#2e5882";

  // Groenlandia
  poly(
    [
      [190, 130],
      [420, 80],
      [510, 210],
      [455, 420],
      [370, 570],
      [265, 525],
      [205, 360],
    ],
    LAND,
    EDGE
  );
  // Islandia
  poly(
    [
      [485, 565],
      [560, 532],
      [632, 560],
      [600, 612],
      [520, 620],
    ],
    LAND,
    EDGE
  );
  // Escandinavia
  poly(
    [
      [800, 170],
      [900, 120],
      [1050, 160],
      [1080, 300],
      [1020, 430],
      [920, 470],
      [840, 420],
      [812, 300],
    ],
    LAND,
    EDGE
  );
  // Reino Unido
  poly(
    [
      [648, 762],
      [720, 732],
      [772, 802],
      [752, 900],
      [702, 982],
      [662, 942],
      [650, 852],
    ],
    LAND,
    EDGE
  );
  // Irlanda
  poly(
    [
      [592, 822],
      [642, 800],
      [656, 862],
      [626, 922],
      [586, 890],
    ],
    LAND,
    EDGE
  );
  // Europa continental
  poly(
    [
      [700, 1085],
      [820, 1022],
      [985, 1042],
      [1080, 1120],
      [1080, 1430],
      [950, 1370],
      [850, 1245],
      [722, 1182],
    ],
    LAND,
    EDGE
  );
  // Norteamérica (borde izquierdo)
  poly(
    [
      [0, 420],
      [140, 402],
      [230, 472],
      [212, 622],
      [150, 762],
      [80, 902],
      [0, 942],
    ],
    LAND,
    EDGE
  );

  // Rosa de los vientos sencilla
  ctx.strokeStyle = "rgba(170, 205, 235, 0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(940, 1540);
  ctx.lineTo(940, 1660);
  ctx.moveTo(880, 1600);
  ctx.lineTo(1000, 1600);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(940, 1530);
  ctx.lineTo(926, 1572);
  ctx.lineTo(954, 1572);
  ctx.closePath();
  ctx.fillStyle = "rgba(170, 205, 235, 0.45)";
  ctx.fill();

  // Marca de las Islas Flannan
  const fx = 610;
  const fy = 700;
  ctx.strokeStyle = "#ff8a6b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(fx, fy, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fx, fy, 13, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 138, 107, 0.35)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(fx, fy, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd7c0";
  ctx.fill();

  // Etiqueta limpia
  ctx.strokeStyle = "rgba(255, 170, 145, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fx + 34, fy - 12);
  ctx.lineTo(fx + 86, fy - 62);
  ctx.stroke();
  ctx.fillStyle = "#f4e3d8";
  ctx.font = "bold 27px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("ISLAS FLANNAN", fx + 92, fy - 66);
  ctx.font = "18px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillStyle = "rgba(220, 226, 235, 0.75)";
  ctx.fillText("OCÉANO ATLÁNTICO NORTE", 70, 1830);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

const MapPlane: React.FC = () => {
  const tex = useMemo(makeMapTexture, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[4.5, 8]} />
      <meshStandardMaterial map={tex} roughness={0.85} />
    </mesh>
  );
};

const Scene6Camera: React.FC<{ local: number }> = ({ local }) => {
  const { camera } = useThree();
  const u = smoothstep(local / 179);
  camera.position.set(
    THREE.MathUtils.lerp(0.0, 0.18, u),
    THREE.MathUtils.lerp(9.9, 9.5, u),
    THREE.MathUtils.lerp(2.55, 2.25, u)
  );
  camera.lookAt(0, 0, -0.15);
  return null;
};

const Scene6: React.FC<{ frame: number }> = ({ frame }) => {
  const local = frame - 360;

  // Sello rojo low-poly cayendo sobre el mapa
  const sealT = easeOutCubic(clamp01((local - 4) / 42));
  const sealY = THREE.MathUtils.lerp(3.2, 0.13, sealT);
  const sealRotZ = THREE.MathUtils.lerp(1.6, 0.12, sealT);
  const sealRotY = THREE.MathUtils.lerp(-1.4, 0.1, sealT);

  return (
    <>
      <ambientLight intensity={0.62} color="#a9c2e0" />
      <hemisphereLight args={["#a9ccff", "#16263c", 0.5]} />
      <directionalLight color="#cfe2ff" intensity={0.8} position={[-4, 9, 5]} />
      <Scene6Camera local={local} />

      <MapPlane />

      {/* Sello rojo low-poly */}
      <group position={[0.267, sealY, -0.583]} rotation={[0, sealRotY, sealRotZ]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.38, 0.14, 8]} />
          <meshStandardMaterial
            color="#c8281f"
            emissive="#8f1712"
            emissiveIntensity={0.35}
            roughness={0.55}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.075, 0]}>
          <cylinderGeometry args={[0.24, 0.26, 0.035, 8]} />
          <meshStandardMaterial color="#a31d17" roughness={0.6} flatShading />
        </mesh>
        {/* Estrella / marca en relieve */}
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.03, 5]} />
          <meshStandardMaterial color="#d9483c" roughness={0.5} flatShading />
        </mesh>
      </group>
    </>
  );
};

// ---------------------------------------------------------------------------
// Composición
// ---------------------------------------------------------------------------
export const FlannanBlock2: React.FC = () => {
  const frame = useCurrentFrame();
  const scene = frame < 180 ? 4 : frame < 360 ? 5 : 6;

  return (
    <AbsoluteFill style={{ background: FLANNAN_BG }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{ fov: 42, near: 0.1, far: 200, position: [0.3, 1.8, 3.8] }}
      >
        <color attach="background" args={["#070d16"]} />
        {scene !== 6 && <fog attach="fog" args={["#070d16", 9, 42]} />}

        {scene === 4 && <Scene4 frame={frame} />}
        {scene === 5 && <Scene5 frame={frame} />}
        {scene === 6 && <Scene6 frame={frame} />}
      </ThreeCanvas>

      {frame >= 360 &&
        (() => {
          const local = frame - 360;
          const textT = easeOutCubic(clamp01((local - 12) / 44));
          const textY = THREE.MathUtils.lerp(-520, 0, textT);
          const textOpacity = Math.min(1, clamp01((local - 12) / 24));
          const textRot = THREE.MathUtils.lerp(-16, -7, textT);
          return (
            <AbsoluteFill
              style={{
                justifyContent: "center",
                alignItems: "center",
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  transform: `translateY(${textY}px) rotate(${textRot}deg)`,
                  opacity: textOpacity,
                  border: "6px solid #c8372d",
                  background: "rgba(6, 20, 38, 0.55)",
                  padding: "16px 34px 14px",
                  color: "#d6453a",
                  fontFamily: "'Helvetica Neue', Arial, sans-serif",
                  fontSize: 60,
                  fontWeight: 800,
                  letterSpacing: 8,
                  textShadow: "0 2px 10px rgba(0,0,0,0.55)",
                }}
              >
                SIN TORMENTA
              </div>
            </AbsoluteFill>
          );
        })()}
    </AbsoluteFill>
  );
};
