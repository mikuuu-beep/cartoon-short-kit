import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { CleanCaption, type CaptionCue } from "../../lib/lemo/CleanCaption";
import { popScale } from "../../lib/lemo/motion";
import {
  AnchoredLabel,
  CameraAt,
  PX_AMBER,
  PX_BG,
  PX_BLUE,
  PX_CYAN,
  PX_FONT,
  PX_FPS,
  PX_HEIGHT,
  PX_ICE,
  PX_SHADOW,
  PX_WHITE,
  PX_WIDTH,
  PlanetX2,
  SpaceBackdrop,
  SpaceNebula,
  clamp01,
  lerp,
  lerp3,
  projectPoint,
  smoothstep,
} from "./planetX2Parts";

export const PLANETX2_BLOCK1_FRAMES = 333;
export const PLANETX2_BLOCK1_FPS = PX_FPS;
export const PLANETX2_BLOCK1_WIDTH = PX_WIDTH;
export const PLANETX2_BLOCK1_HEIGHT = PX_HEIGHT;

// v2: cues sincronizados con la voz recortada (pausa de 0.28 s tras "Neptuno")
const CUES: CaptionCue[] = [
  { startSec: -0.06, endSec: 2.92, text: "PROPONEN UN PLANETA\nPARECIDO A LA TIERRA" },
  { startSec: 2.94, endSec: 4.73, text: "MUCHO MÁS ALLÁ\nDE NEPTUNO" },
  { startSec: 4.75, endSec: 6.56, text: "LO BAUTIZARON\nPLANETA X2" },
  {
    startSec: 6.58,
    endSec: 11.02,
    text: "LA NUEVA EXPLICACIÓN DEL\nEXTRAÑO MOVIMIENTO DE LOS\nCUERPOS MÁS LEJANOS",
  },
];

// ---------------------------------------------------------------------------
// Cámara: primer plano del planeta (0–4 s) y dolly-out suave (4–10.4 s)
// ---------------------------------------------------------------------------
const CAM_END_POS: [number, number, number] = [3, -5, 22];
const CAM_END_LOOK: [number, number, number] = [-1.5, -3.5, -2];

function block1Camera(t: number): {
  pos: [number, number, number];
  look: [number, number, number];
} {
  const early = smoothstep(clamp01(t / 4));
  const dolly = smoothstep(clamp01((t - 4.0) / 6.4));
  const startPos: [number, number, number] = [0.12, -0.62, lerp(7.15, 6.9, early)];
  return {
    pos: lerp3(startPos, CAM_END_POS, dolly),
    look: lerp3([0.04, -0.62, 0], CAM_END_LOOK, dolly),
  };
}

// Órbita de Neptuno en primer plano: anillo orientado como la cámara final.
const RING_CENTER: [number, number, number] = [-1.969, -11.132, 5.823];
const RING_QUAT: [number, number, number, number] = [
  0.03054, 0.0925, -0.00284, 0.99524,
];
const RING_RADIUS = 7.3;

function ringPoint(theta: number): [number, number, number] {
  const v = new THREE.Vector3(
    Math.cos(theta) * RING_RADIUS,
    Math.sin(theta) * RING_RADIUS,
    0
  )
    .applyQuaternion(new THREE.Quaternion(...RING_QUAT))
    .add(new THREE.Vector3(...RING_CENTER));
  return [v.x, v.y, v.z];
}

const NEPTUNE_POS = ringPoint(0.95);

// Rastro de cuerpos helados hacia la distancia oscura de X2.
const DEBRIS = (() => {
  const a = new THREE.Vector3(0.03, -4.11, 5.7);
  const b = new THREE.Vector3(-1.9, -2.6, 4.6);
  const c = new THREE.Vector3(-0.9, -0.4, 1.35);
  const colors = [PX_ICE, PX_AMBER, PX_CYAN, PX_ICE, PX_AMBER, PX_CYAN, PX_ICE];
  const out: {
    pos: [number, number, number];
    r: number;
    color: string;
    start: number;
  }[] = [];
  for (let i = 0; i < 7; i++) {
    const u = 0.12 + i * 0.115;
    const p = new THREE.Vector3()
      .copy(a)
      .multiplyScalar((1 - u) * (1 - u))
      .addScaledVector(b, 2 * (1 - u) * u)
      .addScaledVector(c, u * u);
    out.push({
      pos: [p.x, p.y, p.z],
      r: 0.055 + (i % 3) * 0.018,
      color: colors[i],
      start: 6.0 + i * 0.18,
    });
  }
  return out;
})();

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cam = block1Camera(t);
  const ringMesh = useMemo(() => {
    const q = new THREE.Quaternion(...RING_QUAT);
    return { q };
  }, []);

  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={0.5} color="#3c5d8f" />
      <directionalLight color="#fff1d6" intensity={2.35} position={[-6, 5, 7]} />
      <directionalLight color={PX_CYAN} intensity={2.7} position={[5, 2.5, -6.5]} />
      <directionalLight color="#7fb6ff" intensity={0.5} position={[6, -3, 5]} />

      <SpaceNebula t={t} seed={1} />
      <SpaceBackdrop t={t} seed={11} count={2300} spin={0.007} />

      {/* Planeta X2 protagonista */}
      <PlanetX2
        t={t}
        radius={1.05}
        spin={0.12}
        emissiveIntensity={0.55}
        atmosphereOpacity={0.11}
        detail={3}
        seed={1}
      />

      {/* Anillo/orbita azul de Neptuno en primer plano */}
      <group position={RING_CENTER} quaternion={ringMesh.q}>
        <mesh>
          <torusGeometry args={[RING_RADIUS, 0.042, 6, 160]} />
          <meshStandardMaterial
            color={PX_BLUE}
            emissive={PX_BLUE}
            emissiveIntensity={1.15}
            roughness={0.9}
            flatShading
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[RING_RADIUS, 0.17, 6, 120]} />
          <meshStandardMaterial
            color="#2f7dff"
            emissive="#2f7dff"
            emissiveIntensity={0.7}
            roughness={0.9}
            flatShading
            transparent
            opacity={0.1}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Neptuno en primer plano, sobre la órbita */}
      <group position={NEPTUNE_POS}>
        <mesh>
          <icosahedronGeometry args={[0.23, 1]} />
          <meshStandardMaterial
            color="#2f8cff"
            emissive="#2f7dff"
            emissiveIntensity={0.9}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh scale={1.42}>
          <icosahedronGeometry args={[0.23, 1]} />
          <meshStandardMaterial
            color={PX_CYAN}
            emissive={PX_CYAN}
            emissiveIntensity={0.7}
            transparent
            opacity={0.16}
            roughness={0.9}
            flatShading
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Cuerpos helados marcando la distancia oscura hacia X2 */}
      {DEBRIS.map((d, i) => {
        const s = popScale(t, d.start);
        if (s <= 0.001) return null;
        return (
          <mesh
            key={i}
            position={d.pos}
            scale={[s, s, s]}
            rotation={[i * 0.7 + t * 0.3, i * 0.4, 0]}
          >
            <icosahedronGeometry args={[d.r, 0]} />
            <meshStandardMaterial
              color={d.color}
              emissive={d.color}
              emissiveIntensity={0.85}
              roughness={0.9}
              flatShading
            />
          </mesh>
        );
      })}
    </>
  );
};

const TitleOverlay: React.FC<{ t: number }> = ({ t }) => {
  const opacity = 1 - smoothstep((t - 4.25) / 0.85);
  if (opacity <= 0.001) return null;
  const scale = popScale(t, -0.22);
  return (
    <div
      style={{
        position: "absolute",
        top: 128,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: "50% 0%",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          color: PX_WHITE,
          fontFamily: PX_FONT,
          fontWeight: 900,
          fontSize: 82,
          lineHeight: 1.03,
          letterSpacing: -2,
          textAlign: "center",
          whiteSpace: "pre-line",
          textShadow: PX_SHADOW,
          padding: "0 46px",
        }}
      >
        {"¿Otra Tierra en el\nSistema Solar?"}
      </div>
      <div
        style={{
          marginTop: 22,
          width: 132,
          height: 6,
          borderRadius: 3,
          background: `linear-gradient(90deg, ${PX_CYAN}, ${PX_AMBER})`,
          boxShadow: "0 0 18px rgba(111,227,255,0.45)",
        }}
      />
    </div>
  );
};

export const PlanetX2Block1: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / PX_FPS;
  const cam = block1Camera(t);

  const planetAnchor = projectPoint([0, 0, 0], cam.pos, cam.look, 42);
  const neptuneAnchor = projectPoint(NEPTUNE_POS, cam.pos, cam.look, 42);

  const x2LabelScale = popScale(t, 5.05);
  const neptuneLabelScale = popScale(t, 7.9);

  return (
    <AbsoluteFill style={{ background: PX_BG }}>
      <ThreeCanvas
        width={PX_WIDTH}
        height={PX_HEIGHT}
        camera={{ fov: 42, near: 0.1, far: 400, position: [0.12, -0.62, 6.9] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[PX_BG]} />
        <Scene t={t} />
      </ThreeCanvas>

      {/* Etiquetas ancladas */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <AnchoredLabel
          anchor={planetAnchor}
          dx={-232}
          dy={302}
          text={"PLANETA X2"}
          accent={PX_CYAN}
          fontSize={40}
          scale={x2LabelScale}
          showAnchor={false}
        />
        {/* v2: NEPTUNO elevado sobre su órbita, siempre lejos del subtítulo inferior */}
        <AnchoredLabel
          anchor={neptuneAnchor}
          dx={-140}
          dy={-24}
          text={"NEPTUNO"}
          accent="#3f9bff"
          fontSize={30}
          scale={neptuneLabelScale}
          showAnchor={false}
        />
      </div>

      <TitleOverlay t={t} />
      <CleanCaption cues={CUES} bottom={220} fontSize={50} />
    </AbsoluteFill>
  );
};
