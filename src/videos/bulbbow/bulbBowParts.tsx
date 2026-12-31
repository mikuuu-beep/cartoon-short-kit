import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, type LowPolyPose } from "../shared/LowPolyActor";
import { applyShake } from "../shared/cameraKit";
import { clamp01, popScale } from "../../lib/lemo/motion";
import { displaceWaterVertices, waveHeight } from "../../lib/lemo/water";

// ---------------------------------------------------------------------------
// Paleta y ajustes comunes (sin negro puro; todo flatShading roughness 0.9)
// ---------------------------------------------------------------------------
export const BB_SKY = "#8fd0ff";
export const BB_SUN = "#fff4d6";
export const BB_WATER = "#1fa2c4";
export const BB_WATER_DEEP = "#0e5c77";
export const BB_FOAM = "#eefaff";
export const BB_HULL = "#f4efe2";
export const BB_HULL_LIGHT = "#fcf8ee";
export const BB_STRAIGHT_ACCENT = "#e0583f";
export const BB_BULB_ACCENT = "#2e8b8b";
export const BB_BULB = "#ffb703";
export const BB_NAVY = "#16324f";
export const BB_RED_WAVE = "#e14b3a";
export const BB_BLUE_WAVE = "#2f8fff";
export const BB_ARROW_RED = "#ff5a36";
export const BB_GREEN = "#3ddc84";
export const BB_YELLOW = "#ffb703";
export const BB_BLUEPRINT = "#dbeafe";
export const BB_DOCK = "#c9a57a";
export const BB_DOCK_DARK = "#9c7a55";

export const BB_WATER_LEVEL = 0;

export function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------
// Cámara simple + luces diurnas con sol LATERAL respecto a la cámara
// ---------------------------------------------------------------------------
export interface CameraAtProps {
  position: [number, number, number];
  look: [number, number, number];
  fov?: number;
  roll?: number;
  shake?: { time: number; hit: number; amp: number };
}

export const CameraAt: React.FC<CameraAtProps> = ({
  position,
  look,
  fov = 52,
  roll = 0,
  shake,
}) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = fov;
  cam.updateProjectionMatrix();
  cam.position.set(position[0], position[1], position[2]);
  cam.lookAt(look[0], look[1], look[2]);
  if (roll !== 0) cam.rotation.z += roll;
  if (shake) applyShake(cam, shake.time, shake.hit, shake.amp);
  return null;
};

export const DayLights: React.FC<{ shadowRange?: number }> = ({
  shadowRange = 28,
}) => (
  <>
    <ambientLight intensity={0.42} color="#ffffff" />
    <hemisphereLight args={[BB_SKY, "#3f8794", 0.45]} />
    <directionalLight
      color={BB_SUN}
      intensity={1.35}
      position={[14, 17, 4]}
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-camera-near={0.5}
      shadow-camera-far={80}
      shadow-camera-left={-shadowRange}
      shadow-camera-right={shadowRange}
      shadow-camera-top={shadowRange}
      shadow-camera-bottom={-shadowRange}
      shadow-bias={-0.0005}
    />
  </>
);

// ---------------------------------------------------------------------------
// Agua: BufferGeometry NO indexado (flat shading) desplazado con
// displaceWaterVertices() + waveHeight() (la misma función que hace flotar
// a los barcos).
// ---------------------------------------------------------------------------
export interface WaterSurfaceProps {
  t: number;
  width?: number;
  depth?: number;
  segX?: number;
  segZ?: number;
  color?: string;
  opacity?: number;
  /** 0 = olas normales; 1 = superficie completamente plana (agua calma) */
  calm?: number;
  y?: number;
  position?: [number, number, number];
}

export const WaterSurface: React.FC<WaterSurfaceProps> = ({
  t,
  width = 120,
  depth = 80,
  segX = 64,
  segZ = 44,
  color = BB_WATER,
  opacity = 1,
  calm = 0,
  y = BB_WATER_LEVEL,
  position = [0, 0, 0],
}) => {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(width, depth, segX, segZ);
    plane.rotateX(-Math.PI / 2);
    const flat = plane.toNonIndexed();
    plane.dispose();
    flat.computeVertexNormals();
    return flat;
  }, [width, depth, segX, segZ]);

  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  displaceWaterVertices(arr, 0, t);
  if (calm > 0) {
    const k = 1 - clamp01(calm);
    for (let i = 1; i < arr.length; i += 3) arr[i] *= k;
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();

  const transparent = opacity < 0.999;

  return (
    <mesh
      geometry={geometry}
      position={[position[0], y + position[1], position[2]]}
      receiveShadow={!transparent}
      frustumCulled={false}
    >
      <meshStandardMaterial
        color={color}
        roughness={0.9}
        metalness={0.05}
        flatShading
        transparent={transparent}
        opacity={opacity}
        depthWrite={!transparent}
      />
    </mesh>
  );
};

// ---------------------------------------------------------------------------
// Barcos: proa recta vs. barco con bulbo (avance local = +X)
// Ambos flotan con waveHeight() y cabecean según la pendiente de la ola.
// ---------------------------------------------------------------------------
/**
 * Casco low-poly en cuña: planta con proa en punta y quilla más estrecha que
 * la cubierta, para que ambos barcos se lean al instante como barcos.
 * Origen en el centro de flotación; avance local = +X.
 */
function createHullGeometry(): THREE.BufferGeometry {
  const yTop = 0.52;
  const yBot = -0.36;
  const top: Array<[number, number]> = [
    [-2.15, -0.66],
    [0.55, -0.78],
    [1.6, -0.46],
    [2.5, 0],
    [1.6, 0.46],
    [0.55, 0.78],
    [-2.15, 0.66],
  ];
  const bottom: Array<[number, number]> = [
    [-2.05, -0.44],
    [0.6, -0.52],
    [1.58, -0.28],
    [2.28, 0],
    [1.58, 0.28],
    [0.6, 0.52],
    [-2.05, 0.44],
  ];
  const positions: number[] = [];
  const tri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const T: Array<[number, number, number]> = top.map(([px, pz]) => [
    px,
    yTop,
    pz,
  ]);
  const B: Array<[number, number, number]> = bottom.map(([px, pz]) => [
    px,
    yBot,
    pz,
  ]);
  const n = T.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(T[i], B[i], T[j]);
    tri(T[j], B[i], B[j]);
  }
  const topCenter: [number, number, number] = [-0.15, yTop, 0];
  const botCenter: [number, number, number] = [-0.15, yBot, 0];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(topCenter, T[j], T[i]);
    tri(botCenter, B[i], B[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const HULL_GEOMETRY = createHullGeometry();

export interface BoatProps {
  kind: "straight" | "bulb";
  x: number;
  z: number;
  t: number;
  bulbGlow?: number;
  scale?: number;
}

export const Boat: React.FC<BoatProps> = ({
  kind,
  x,
  z,
  t,
  bulbGlow = 0.12,
  scale = 1,
}) => {
  const y = waveHeight(x, z, t);
  const hFront = waveHeight(x + 2.1, z, t);
  const hBack = waveHeight(x - 2.1, z, t);
  const pitch = Math.atan2(hFront - hBack, 4.2) * 1.25;
  const hNear = waveHeight(x, z + 0.9, t);
  const hFar = waveHeight(x, z - 0.9, t);
  const roll = -Math.atan2(hNear - hFar, 1.8) * 0.9;

  const isBulb = kind === "bulb";
  const accent = isBulb ? BB_BULB_ACCENT : BB_STRAIGHT_ACCENT;

  return (
    <group position={[x, y, z]} rotation={[roll, 0, pitch]} scale={scale}>
      {/* Casco en cuña low-poly (proa en punta) */}
      <mesh geometry={HULL_GEOMETRY} castShadow receiveShadow>
        <meshStandardMaterial
          color={BB_HULL}
          roughness={0.9}
          flatShading
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Cubierta clara sobre la tapa del casco */}
      <mesh position={[-0.7, 0.545, 0]} castShadow>
        <boxGeometry args={[2.7, 0.06, 1.0]} />
        <meshStandardMaterial color={BB_HULL_LIGHT} roughness={0.9} flatShading />
      </mesh>
      {/* Línea de flotación / acento siguiendo la forma del casco */}
      <mesh geometry={HULL_GEOMETRY} position={[0, 0.02, 0]} scale={[1.025, 0.12, 1.04]}>
        <meshStandardMaterial
          color={accent}
          roughness={0.9}
          flatShading
          side={THREE.DoubleSide}
        />
      </mesh>

      {isBulb ? (
        /* Bulbo integrado a la quilla de la proa: se traslapa hacia atrás
           dentro del casco y solo asoma por delante/debajo como una pieza más */
        <mesh position={[1.95, -0.34, 0]} scale={[1.72, 0.98, 1.04]} castShadow>
          <icosahedronGeometry args={[0.58, 1]} />
          <meshStandardMaterial
            color={BB_BULB}
            emissive={BB_BULB}
            emissiveIntensity={bulbGlow}
            roughness={0.9}
            flatShading
          />
        </mesh>
      ) : (
        /* Proa recta: roda vertical que remata la cuña */
        <mesh position={[2.34, 0.1, 0]} castShadow>
          <boxGeometry args={[0.16, 0.84, 0.34]} />
          <meshStandardMaterial color={accent} roughness={0.9} flatShading />
        </mesh>
      )}

      {/* Cabina */}
      <mesh position={[-0.95, 0.84, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 0.6, 0.95]} />
        <meshStandardMaterial color={BB_HULL_LIGHT} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.95, 1.19, 0]} castShadow>
        <boxGeometry args={[1.42, 0.1, 1.08]} />
        <meshStandardMaterial color={accent} roughness={0.9} flatShading />
      </mesh>
      {/* Ventanas laterales */}
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[-0.95, 0.88, side * 0.49]}>
          <boxGeometry args={[0.55, 0.22, 0.03]} />
          <meshStandardMaterial color={BB_NAVY} roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Ventana frontal */}
      <mesh position={[-0.31, 0.88, 0]}>
        <boxGeometry args={[0.03, 0.22, 0.65]} />
        <meshStandardMaterial color={BB_NAVY} roughness={0.9} flatShading />
      </mesh>
      {/* Mástil y banderín */}
      <mesh position={[-1.82, 1.1, 0]}>
        <cylinderGeometry args={[0.035, 0.045, 1.25, 6]} />
        <meshStandardMaterial color={BB_NAVY} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-1.6, 1.55, 0]}>
        <boxGeometry args={[0.38, 0.22, 0.05]} />
        <meshStandardMaterial color={accent} roughness={0.9} flatShading />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Plano / blueprint (geometría pura, sin texturas)
// ---------------------------------------------------------------------------
export const BlueprintBoard: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ position, rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh castShadow>
      <boxGeometry args={[1.45, 1.02, 0.06]} />
      <meshStandardMaterial
        color={BB_BLUEPRINT}
        emissive={BB_BLUEPRINT}
        emissiveIntensity={0.22}
        roughness={0.9}
        flatShading
      />
    </mesh>
    {/* Líneas del plano */}
    {[-0.28, -0.08, 0.12].map((ly, i) => (
      <mesh key={i} position={[-0.18, ly, 0.045]}>
        <boxGeometry args={[0.78 - i * 0.12, 0.025, 0.03]} />
        <meshStandardMaterial color="#f7fbff" roughness={0.9} flatShading />
      </mesh>
    ))}
    {/* Silueta del casco con bulbo */}
    <mesh position={[-0.05, 0.3, 0.045]}>
      <boxGeometry args={[0.8, 0.06, 0.03]} />
      <meshStandardMaterial color="#2b6cb0" roughness={0.9} flatShading />
    </mesh>
    <mesh position={[0.36, 0.25, 0.06]} scale={[1.35, 0.85, 0.5]}>
      <icosahedronGeometry args={[0.12, 1]} />
      <meshStandardMaterial color={BB_YELLOW} roughness={0.9} flatShading />
    </mesh>
    <mesh position={[-0.2, 0.36, 0.05]}>
      <boxGeometry args={[0.24, 0.14, 0.03]} />
      <meshStandardMaterial color="#2b6cb0" roughness={0.9} flatShading />
    </mesh>
  </group>
);

// ---------------------------------------------------------------------------
// Personajes reutilizables (ingeniero y rival)
// ---------------------------------------------------------------------------
export interface ActorProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  pose?: LowPolyPose;
  mouthOpen?: number;
  blink?: number;
  scale?: number;
}

export const EngineerActor: React.FC<ActorProps> = ({
  position,
  rotation = [0, 0, 0],
  pose = {},
  mouthOpen = 0.5,
  blink = 1,
  scale = 1,
}) => (
  <LowPolyActor
    position={position}
    rotation={rotation}
    scale={scale}
    skinColor="#e8c4a0"
    shirtColor="#4a6fa5"
    pantsColor="#2f3b4c"
    shoeColor="#2a2a2a"
    hairColor="#3d2b1f"
    hat="fedora"
    hatColor="#ffd34a"
    mouthOpen={mouthOpen}
    blink={blink}
    pose={pose}
  />
);

export const RivalActor: React.FC<ActorProps> = ({
  position,
  rotation = [0, 0, 0],
  pose = {},
  mouthOpen = 0.65,
  blink = 1,
  scale = 1,
}) => (
  <LowPolyActor
    position={position}
    rotation={rotation}
    scale={scale}
    skinColor="#e8c4a0"
    shirtColor="#c05a4a"
    pantsColor="#3d3228"
    shoeColor="#2a2a2a"
    hairColor="#5d4037"
    mouthOpen={mouthOpen}
    blink={blink}
    pose={pose}
  />
);

// ---------------------------------------------------------------------------
// Flechas 3D y props que entran con popScale()
// ---------------------------------------------------------------------------
const _up = new THREE.Vector3(0, 1, 0);
const _arrowDir = new THREE.Vector3();
const _arrowQ = new THREE.Quaternion();
const _arrowE = new THREE.Euler();

export function rotationFromDirection(
  dx: number,
  dy: number,
  dz: number
): [number, number, number] {
  _arrowDir.set(dx, dy, dz).normalize();
  _arrowQ.setFromUnitVectors(_up, _arrowDir);
  _arrowE.setFromQuaternion(_arrowQ);
  return [_arrowE.x, _arrowE.y, _arrowE.z];
}

export interface Arrow3DProps {
  position: [number, number, number];
  direction: [number, number, number];
  color: string;
  scale?: number;
  length?: number;
  shaftRadius?: number;
  headRadius?: number;
  headLength?: number;
  opacity?: number;
}

export const Arrow3D: React.FC<Arrow3DProps> = ({
  position,
  direction,
  color,
  scale = 1,
  length = 1.9,
  shaftRadius = 0.16,
  headRadius = 0.38,
  headLength = 0.55,
  opacity = 1,
}) => {
  if (scale <= 0.001) return null;
  const rotation = rotationFromDirection(
    direction[0],
    direction[1],
    direction[2]
  );
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <mesh castShadow>
        <cylinderGeometry args={[shaftRadius, shaftRadius * 0.85, length, 6]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.18}
          roughness={0.9}
          flatShading
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>
      <mesh position={[0, length / 2 + headLength / 2 - 0.04, 0]} castShadow>
        <coneGeometry args={[headRadius, headLength, 6]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.18}
          roughness={0.9}
          flatShading
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>
    </group>
  );
};

/** Flecha que aparece con popScale(t, start). */
export const PopArrow: React.FC<
  Omit<Arrow3DProps, "scale"> & { t: number; start: number }
> = ({ t, start, ...rest }) => (
  <Arrow3D {...rest} scale={popScale(t, start)} />
);

// ---------------------------------------------------------------------------
// Ola grande (muro de agua low-poly con cresta de espuma), geometría extruida
// ---------------------------------------------------------------------------
function createWaveWallGeometry(): THREE.BufferGeometry {
  // Cresta sólida y curvada: todo el perfil baja hasta la base sin huecos
  // ni voladizos (sin túnel/arco interior).
  const pts: Array<[number, number]> = [
    [-6.0, 0],
    [-6.0, 1.0],
    [-4.2, 1.5],
    [-2.6, 2.4],
    [-0.9, 3.6],
    [0.8, 4.5],
    [2.1, 4.95],
    [3.0, 4.75],
    [3.65, 4.0],
    [3.45, 3.25],
    [2.95, 2.45],
    [2.45, 1.55],
    [2.15, 0.75],
    [1.9, 0],
  ];
  const shape = new THREE.Shape(
    pts.map(([x, y]) => new THREE.Vector2(x, y))
  );
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.4,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -1.2);
  geo.computeVertexNormals();
  return geo;
}

export interface WaveWallProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  color?: string;
  crestColor?: string;
  crest?: boolean;
}

export const WaveWall: React.FC<WaveWallProps> = ({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  color = BB_WATER,
  crestColor = BB_FOAM,
  crest = true,
}) => {
  const geometry = useMemo(() => createWaveWallGeometry(), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.18}
          roughness={0.9}
          metalness={0.05}
          flatShading
        />
      </mesh>
      {crest &&
        [
          [3.15, 4.55, -0.7, 0.48],
          [2.55, 4.78, 0.45, 0.5],
          [1.85, 4.8, -0.15, 0.44],
          [3.52, 4.12, 0.5, 0.4],
          [2.95, 4.65, 0.88, 0.36],
          [3.35, 3.65, 0.0, 0.3],
        ].map(([fx, fy, fz, fs], i) => (
          <mesh
            key={i}
            position={[fx, fy, fz]}
            rotation={[i * 0.7, i * 0.9, i * 0.4]}
            scale={[fs * 1.35, fs * 0.85, fs * 1.1]}
            castShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={crestColor}
              emissive={crestColor}
              emissiveIntensity={0.16}
              roughness={0.9}
              flatShading
            />
          </mesh>
        ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Explosión de espuma (entra con popScale y se asienta)
// ---------------------------------------------------------------------------
const BURST_BLOBS = Array.from({ length: 15 }, (_, i) => {
  const a = hash01(i * 3.7 + 1.1) * Math.PI * 2;
  const r = 0.35 + hash01(i * 5.3 + 2.4) * 1.25;
  const up = 0.15 + hash01(i * 7.1 + 0.6) * 1.25;
  const s = 0.2 + hash01(i * 9.9 + 4.2) * 0.24;
  return {
    p: [Math.cos(a) * r * 1.4, up, Math.sin(a) * r * 0.95] as [
      number,
      number,
      number,
    ],
    s,
    rot: [hash01(i * 1.7) * 2, hash01(i * 2.9) * 2, 0.3] as [
      number,
      number,
      number,
    ],
  };
});

export const FoamBurst: React.FC<{
  position: [number, number, number];
  t: number;
  start: number;
  color?: string;
  size?: number;
}> = ({ position, t, start, color = BB_FOAM, size = 1 }) => {
  const p = popScale(t, start);
  const settle = 1 - 0.3 * clamp01((t - start - 0.6) / 1.6);
  const s = p * settle * size;
  if (p <= 0.001) return null;
  return (
    <group position={position} scale={[s, s, s]}>
      {BURST_BLOBS.map((b, i) => (
        <mesh key={i} position={b.p} rotation={b.rot} castShadow>
          <dodecahedronGeometry args={[b.s, 0]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.22}
            roughness={0.9}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Arcos de onda (vista cenital) que se expanden hacia +X
// ---------------------------------------------------------------------------
export const WaveArc: React.FC<{
  position: [number, number, number];
  radius: number;
  color: string;
  opacity?: number;
  spread?: number;
}> = ({ position, radius, color, opacity = 0.85, spread = 0.62 }) => {
  const geometry = useMemo(() => {
    const g = new THREE.RingGeometry(0.84, 1.0, 28, 1, -spread, spread * 2);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [spread]);
  if (radius <= 0.01 || opacity <= 0.01) return null;
  return (
    <mesh
      geometry={geometry}
      position={position}
      scale={[radius, 1, radius]}
      renderOrder={2}
    >
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.3}
        roughness={0.9}
        flatShading
        transparent
        opacity={opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

// ---------------------------------------------------------------------------
// Estelas: turbulenta (proa recta) vs. limpia en V (bulbo)
// ---------------------------------------------------------------------------
const WAKE_BLOBS = Array.from({ length: 16 }, (_, i) => {
  const h1 = hash01(i * 4.3 + 0.8);
  const h2 = hash01(i * 7.7 + 2.1);
  const h3 = hash01(i * 2.9 + 5.4);
  return {
    x: -2.35 - i * 0.26 - h1 * 0.25,
    z: (h2 - 0.5) * (1.0 + i * 0.1),
    s: 0.2 + h3 * 0.28,
    y: h1 * 0.08,
  };
});

export const BoatWake: React.FC<{
  kind: "straight" | "bulb";
  x: number;
  z: number;
  t: number;
}> = ({ kind, x, z, t }) => {
  if (kind === "straight") {
    return (
      <group position={[x, 0.44, z]}>
        {WAKE_BLOBS.map((b, i) => {
          const pulse = 0.85 + 0.15 * Math.sin(t * 4.2 + i * 1.3);
          return (
            <mesh
              key={i}
              position={[b.x, b.y, b.z]}
              rotation={[i * 0.4, i * 0.8, 0]}
              scale={[b.s * 1.25 * pulse, b.s * 0.55 * pulse, b.s * pulse]}
            >
              <dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color={BB_FOAM} roughness={0.9} flatShading />
            </mesh>
          );
        })}
      </group>
    );
  }
  return (
    <group position={[x, 0.44, z]}>
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[-4.35, 0, side * 0.5]}
          rotation={[0, side * -0.1, 0]}
        >
          <boxGeometry args={[4.5, 0.045, 0.13]} />
          <meshStandardMaterial color={BB_FOAM} roughness={0.9} flatShading />
        </mesh>
      ))}
      <mesh position={[-4.15, 0, 0]}>
        <boxGeometry args={[4.1, 0.04, 0.08]} />
        <meshStandardMaterial color={BB_FOAM} roughness={0.9} flatShading />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Muelle de madera (superficie superior en y = position[1])
// ---------------------------------------------------------------------------
export const Dock: React.FC<{
  position: [number, number, number];
  width?: number;
  depth?: number;
  rotationY?: number;
  planks?: number;
}> = ({ position, width = 6, depth = 2.2, rotationY = 0, planks = 7 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
      <boxGeometry args={[width, 0.3, depth]} />
      <meshStandardMaterial color={BB_DOCK_DARK} roughness={0.9} flatShading />
    </mesh>
    {Array.from({ length: planks }, (_, i) => {
      const pw = width / planks - 0.05;
      const px = -width / 2 + (i + 0.5) * (width / planks);
      return (
        <mesh key={i} position={[px, 0.02, 0]} receiveShadow>
          <boxGeometry args={[pw, 0.14, depth + 0.08]} />
          <meshStandardMaterial color={BB_DOCK} roughness={0.9} flatShading />
        </mesh>
      );
    })}
  </group>
);



