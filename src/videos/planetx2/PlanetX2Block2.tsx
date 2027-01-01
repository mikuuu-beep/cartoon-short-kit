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
  PX_ORANGE,
  PX_SHADOW,
  PX_SUN,
  PX_TEAL,
  PX_VIOLET,
  PX_WIDTH,
  PlanetX2,
  SpaceBackdrop,
  SpaceNebula,
  clamp01,
  projectPoint,
  smoothstep,
} from "./planetX2Parts";

export const PLANETX2_BLOCK2_FRAMES = 347;
export const PLANETX2_BLOCK2_FPS = PX_FPS;
export const PLANETX2_BLOCK2_WIDTH = PX_WIDTH;
export const PLANETX2_BLOCK2_HEIGHT = PX_HEIGHT;

// v2: cues sincronizados con la voz; B cede el paso a C al empezar la 2.ª frase
const CUES: CaptionCue[] = [
  {
    startSec: -0.06,
    endSec: 3.66,
    text: "OBJETOS HELADOS COMO SEDNA\nSIGUEN ÓRBITAS INCLINADAS\nY ALARGADAS",
  },
  {
    startSec: 3.68,
    endSec: 6.3,
    text: "LA GRAVEDAD CONOCIDA\nNO ALCANZA A EXPLICARLAS",
  },
  {
    startSec: 6.33,
    endSec: 9.66,
    text: "UN MUNDO TERRESTRE\nA CIENTOS DE VECES NUESTRA\nDISTANCIA DEL SOL",
  },
  {
    startSec: 9.7,
    endSec: 11.5,
    text: "ENCAJARÍA EN EL\nROMPECABEZAS",
  },
];

// ---------------------------------------------------------------------------
// Cámara: vista cenital inclinada del Sistema Solar exterior
// ---------------------------------------------------------------------------
function block2Camera(t: number): {
  pos: [number, number, number];
  look: [number, number, number];
} {
  const drift = smoothstep(
    clamp01(t / (PLANETX2_BLOCK2_FRAMES / PX_FPS))
  );
  return {
    pos: [
      0.25 + Math.sin(t * 0.22) * 0.12,
      8.9 - 0.5 * drift,
      10.7 + 0.55 * drift,
    ],
    look: [0, -0.2, 0],
  };
}

// ---------------------------------------------------------------------------
// Órbitas elípticas inclinadas (Sol en el foco)
// ---------------------------------------------------------------------------
interface OrbitParams {
  a: number;
  e: number;
  rz: number;
  rx: number;
  ry: number;
  dx?: number;
  dy?: number;
  dz?: number;
}

const AXIS_Z = new THREE.Vector3(0, 0, 1);

function rawOrbitPoint(par: OrbitParams, theta: number): THREE.Vector3 {
  const { a, e, rz, rx, ry } = par;
  const cx = -a * e;
  const b = a * Math.sqrt(1 - e * e);
  const lx = cx + a * Math.cos(theta);
  const ly = b * Math.sin(theta);
  // 1) orientación en el plano orbital (Z)
  const x1 = lx * Math.cos(rz) - ly * Math.sin(rz);
  const y1 = lx * Math.sin(rz) + ly * Math.cos(rz);
  // 2) inclinación fuera del plano (X)
  const y2 = y1 * Math.cos(rx);
  const z2 = y1 * Math.sin(rx);
  // 3) giro fino (Y)
  const x3 = x1 * Math.cos(ry) + z2 * Math.sin(ry);
  const z3 = -x1 * Math.sin(ry) + z2 * Math.cos(ry);
  return new THREE.Vector3(
    x3 + (par.dx ?? 0),
    y2 + (par.dy ?? 0),
    z3 + (par.dz ?? 0)
  );
}

const SEDNA: OrbitParams = {
  a: 2.5,
  e: 0.72,
  rz: -1.08,
  rx: -0.42,
  ry: 0.15,
  dx: 0.15,
};
const ORBIT_A: OrbitParams = { a: 1.9, e: 0.52, rz: 0.6, rx: -0.35, ry: 0.25 };
const ORBIT_B: OrbitParams = { a: 2.05, e: 0.58, rz: 2.5, rx: 0.4, ry: -0.2 };
const ORBIT_C: OrbitParams = { a: 1.7, e: 0.45, rz: -0.4, rx: 0.3, ry: 0.4 };

const NEPTUNE_RADIUS = 1.35;
export const X2_ENTER_T = 6.26;
const X2_POS: [number, number, number] = [1.86, 1.08, 0.7];

const PULL_DURATION = 1.7;

function pullEase(t: number): number {
  return smoothstep(clamp01((t - X2_ENTER_T) / PULL_DURATION));
}

function orbitPointWithPerturb(
  par: OrbitParams,
  theta: number,
  perturb: number
): THREE.Vector3 {
  const p = rawOrbitPoint(par, theta);
  if (perturb !== 0) p.applyAxisAngle(AXIS_Z, perturb);
  return p;
}

interface BodyState {
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  arrowDir: THREE.Vector3;
  pull: number;
}

function computeBody(
  par: OrbitParams,
  theta: number,
  t: number,
  perturb: number,
  pullStrength: number
): BodyState {
  const perturbed = perturb * pullEase(t);
  const p0 = orbitPointWithPerturb(par, theta, perturbed);
  const t0 = orbitPointWithPerturb(par, theta + 0.012, perturbed)
    .sub(orbitPointWithPerturb(par, theta - 0.012, perturbed))
    .normalize();
  const e = pullEase(t);
  const toX2 = new THREE.Vector3(
    X2_POS[0] - p0.x,
    X2_POS[1] - p0.y,
    X2_POS[2] - p0.z
  ).normalize();
  const pos = p0.clone().addScaledVector(toX2, pullStrength * e);
  const arrowDir = t0.clone().lerp(toX2, 0.42 * e).normalize();
  return { pos, tangent: t0, arrowDir, pull: e };
}

interface OrbitSpec {
  key: string;
  par: OrbitParams;
  color: string;
  tube: number;
  opacity: number;
  theta0: number;
  speed: number;
  bodyRadius: number;
  bodyColor: string;
  pull: number;
  perturb: number;
  vectorStart: number;
}

const ORBITS: OrbitSpec[] = [
  {
    key: "sedna",
    par: SEDNA,
    color: PX_AMBER,
    tube: 0.026,
    opacity: 0.95,
    theta0: 0.9,
    speed: 0.19,
    bodyRadius: 0.13,
    bodyColor: PX_AMBER,
    pull: 0.16,
    perturb: -0.055,
    vectorStart: 0.9,
  },
  {
    key: "a",
    par: ORBIT_A,
    color: PX_TEAL,
    tube: 0.017,
    opacity: 0.62,
    theta0: 2.2,
    speed: 0.23,
    bodyRadius: 0.078,
    bodyColor: "#b7f3ef",
    pull: 0.05,
    perturb: 0.02,
    vectorStart: 1.25,
  },
  {
    key: "b",
    par: ORBIT_B,
    color: PX_VIOLET,
    tube: 0.017,
    opacity: 0.58,
    theta0: 0.4,
    speed: 0.18,
    bodyRadius: 0.082,
    bodyColor: "#cfc6ff",
    pull: 0.1,
    perturb: 0.055,
    vectorStart: 1.6,
  },
  {
    key: "c",
    par: ORBIT_C,
    color: "#4f9fe8",
    tube: 0.014,
    opacity: 0.5,
    theta0: 4.4,
    speed: 0.25,
    bodyRadius: 0.066,
    bodyColor: PX_ICE,
    pull: 0.045,
    perturb: -0.025,
    vectorStart: 1.95,
  },
];

function makeOrbitGeometry(par: OrbitParams, tube: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const N = 96;
  for (let i = 0; i < N; i++) {
    pts.push(rawOrbitPoint(par, (i / N) * Math.PI * 2));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
  return new THREE.TubeGeometry(curve, 144, tube, 5, true);
}

const OrbitTube: React.FC<{
  par: OrbitParams;
  color: string;
  tube: number;
  opacity: number;
  perturb: number;
}> = ({ par, color, tube, opacity, perturb }) => {
  const geo = useMemo(() => makeOrbitGeometry(par, tube), [par, tube]);
  return (
    <group rotation={[0, 0, perturb]}>
      <mesh geometry={geo}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.95}
          transparent
          opacity={opacity}
          roughness={0.9}
          flatShading
        />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Flecha de vector velocidad (cilindro + cono), alineada a una dirección 3D
// ---------------------------------------------------------------------------
const UP_Y = new THREE.Vector3(0, 1, 0);

const VectorArrow: React.FC<{
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  color: string;
  length?: number;
  scale?: number;
  opacity?: number;
}> = ({ origin, dir, color, length = 0.62, scale = 1, opacity = 1 }) => {
  if (scale <= 0.001) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(UP_Y, dir);
  return (
    <group
      position={[origin.x, origin.y, origin.z]}
      quaternion={q}
      scale={[scale, scale, scale]}
    >
      <mesh position={[0, length * 0.5, 0]}>
        <cylinderGeometry args={[0.018, 0.018, length, 6]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.1}
          transparent
          opacity={opacity}
          roughness={0.9}
          flatShading
        />
      </mesh>
      <mesh position={[0, length + 0.08, 0]}>
        <coneGeometry args={[0.07, 0.18, 6]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.2}
          transparent
          opacity={opacity}
          roughness={0.9}
          flatShading
        />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Halo gravitacional translúcido de X2 (emissive suave, pulsante)
// ---------------------------------------------------------------------------
const GravHalo: React.FC<{ t: number; scale: number; visible: number }> = ({
  t,
  scale,
  visible,
}) => {
  const local = t - X2_ENTER_T;
  if (local < 0 || visible <= 0.001) return null;
  const pulse = 0.5 + 0.5 * Math.sin((local / 1.6) * Math.PI * 2);
  const wave = clamp01(local / 1.6);
  const waveFade = 1 - wave;
  const base = scale * visible;

  return (
    <group position={X2_POS}>
      {/* Disco translúcido */}
      <mesh scale={[base * (1 + 0.05 * pulse), base * (1 + 0.05 * pulse), base]}>
        <circleGeometry args={[0.96, 28]} />
        <meshStandardMaterial
          color={PX_CYAN}
          emissive={PX_CYAN}
          emissiveIntensity={0.85}
          transparent
          opacity={(0.11 + 0.08 * pulse) * visible}
          roughness={0.9}
          flatShading
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Anillo interior pulsante */}
      <mesh scale={[base * (0.98 + 0.07 * pulse), base * (0.98 + 0.07 * pulse), base]}>
        <torusGeometry args={[0.62, 0.018, 6, 48]} />
        <meshStandardMaterial
          color={PX_ICE}
          emissive={PX_CYAN}
          emissiveIntensity={1.35}
          transparent
          opacity={(0.55 + 0.3 * pulse) * visible}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Anillo exterior */}
      <mesh scale={[base * (0.95 + 0.1 * pulse), base * (0.95 + 0.1 * pulse), base]}>
        <torusGeometry args={[0.95, 0.022, 6, 64]} />
        <meshStandardMaterial
          color={PX_CYAN}
          emissive={PX_CYAN}
          emissiveIntensity={1.2}
          transparent
          opacity={(0.7 - 0.18 * pulse) * visible}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Onda expansiva al entrar */}
      {local < 1.7 && (
        <mesh scale={[0.4 + 2.3 * wave, 0.4 + 2.3 * wave, 1]}>
          <torusGeometry args={[1, 0.02, 6, 64]} />
          <meshStandardMaterial
            color={PX_AMBER}
            emissive={PX_AMBER}
            emissiveIntensity={1.2}
            transparent
            opacity={0.55 * waveFade}
            roughness={0.9}
            flatShading
          />
        </mesh>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Escena 3D
// ---------------------------------------------------------------------------
const Scene: React.FC<{ t: number }> = ({ t }) => {
  const cam = block2Camera(t);
  const ease = pullEase(t);
  const x2Pop = popScale(t, X2_ENTER_T);

  const states = ORBITS.map((o) =>
    computeBody(o.par, o.theta0 + o.speed * t, t, o.perturb, o.pull)
  );
  const neptuneTheta = 0.62 + t * 0.1;
  const neptunePos: [number, number, number] = [
    Math.cos(neptuneTheta) * NEPTUNE_RADIUS,
    Math.sin(neptuneTheta) * NEPTUNE_RADIUS,
    0,
  ];

  return (
    <>
      <CameraAt position={cam.pos} look={cam.look} fov={42} />
      <ambientLight intensity={0.62} color="#33456e" />
      <directionalLight color="#ffe2ae" intensity={1.7} position={[-4, 5, 7]} />
      <directionalLight color={PX_CYAN} intensity={1.35} position={[5, -2, -5]} />
      <directionalLight color={PX_AMBER} intensity={0.45} position={[3, -4, 6]} />

      <SpaceNebula t={t} seed={2} />
      <SpaceBackdrop t={t} seed={23} count={2300} spin={0.004} />

      {/* Sol pequeño al centro */}
      <group position={[0, 0, 0]}>
        <mesh>
          <icosahedronGeometry args={[0.3, 1]} />
          <meshStandardMaterial
            color={PX_SUN}
            emissive={PX_SUN}
            emissiveIntensity={1.45}
            roughness={0.9}
            flatShading
          />
        </mesh>
        <mesh scale={1.8 + 0.08 * Math.sin(t * 2.2)}>
          <icosahedronGeometry args={[0.3, 1]} />
          <meshStandardMaterial
            color={PX_AMBER}
            emissive={PX_AMBER}
            emissiveIntensity={0.95}
            transparent
            opacity={0.22}
            roughness={0.9}
            flatShading
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Órbita circular de Neptuno */}
      <mesh rotation={[0, 0, 0]}>
        <torusGeometry args={[NEPTUNE_RADIUS, 0.02, 6, 96]} />
        <meshStandardMaterial
          color={PX_BLUE}
          emissive={PX_BLUE}
          emissiveIntensity={1.15}
          roughness={0.9}
          flatShading
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh position={neptunePos}>
        <icosahedronGeometry args={[0.1, 1]} />
        <meshStandardMaterial
          color="#4d9bff"
          emissive="#2f7dff"
          emissiveIntensity={1.05}
          roughness={0.9}
          flatShading
        />
      </mesh>

      {/* Órbitas elípticas inclinadas */}
      {ORBITS.map((o) => (
        <OrbitTube
          key={o.key}
          par={o.par}
          color={o.color}
          tube={o.tube}
          opacity={o.opacity}
          perturb={o.perturb * ease}
        />
      ))}

      {/* Cuerpos helados + vectores */}
      {ORBITS.map((o, i) => {
        const st = states[i];
        const arrowScale = popScale(t, o.vectorStart);
        return (
          <React.Fragment key={o.key}>
            <mesh
              position={[st.pos.x, st.pos.y, st.pos.z]}
              rotation={[t * 0.3 + i, t * 0.2, 0]}
            >
              <icosahedronGeometry args={[o.bodyRadius, o.key === "sedna" ? 1 : 0]} />
              <meshStandardMaterial
                color={o.bodyColor}
                emissive={o.bodyColor}
                emissiveIntensity={o.key === "sedna" ? 1.05 : 0.75}
                roughness={0.9}
                flatShading
              />
            </mesh>
            {o.key === "sedna" && (
              <mesh
                position={[st.pos.x, st.pos.y, st.pos.z]}
                scale={1.55}
              >
                <icosahedronGeometry args={[o.bodyRadius, 0]} />
                <meshStandardMaterial
                  color={PX_ORANGE}
                  emissive={PX_ORANGE}
                  emissiveIntensity={0.75}
                  transparent
                  opacity={0.16}
                  roughness={0.9}
                  flatShading
                  depthWrite={false}
                />
              </mesh>
            )}
            <VectorArrow
              origin={st.pos}
              dir={st.arrowDir}
              color={o.key === "sedna" ? PX_ORANGE : o.color}
              length={o.key === "sedna" ? 0.7 : 0.5}
              scale={arrowScale}
              opacity={0.85}
            />
          </React.Fragment>
        );
      })}

      {/* X2 entra en el frame 188 (6.26 s) con halo gravitacional */}
      {x2Pop > 0.001 && (
        <group position={X2_POS} scale={[x2Pop, x2Pop, x2Pop]}>
          <PlanetX2
            t={t}
            radius={0.31}
            spin={0.35}
            emissiveIntensity={0.7}
            atmosphereOpacity={0.16}
            detail={2}
            bump={0.05}
            seed={7}
            initialRotation={1.2}
          />
        </group>
      )}
      <GravHalo t={t} scale={x2Pop} visible={smoothstep(clamp01((t - X2_ENTER_T) / 0.4))} />
    </>
  );
};

// ---------------------------------------------------------------------------
// Overlay 2D: etiquetas + pie de sección + subtítulos
// ---------------------------------------------------------------------------
export const PlanetX2Block2: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / PX_FPS;
  const cam = block2Camera(t);

  const sunScr = projectPoint([0, 0, 0], cam.pos, cam.look, 42);
  const sednaState = computeBody(
    SEDNA,
    0.9 + 0.19 * t,
    t,
    -0.055,
    0.16
  );
  const sednaScr = projectPoint(
    [sednaState.pos.x, sednaState.pos.y, sednaState.pos.z],
    cam.pos,
    cam.look,
    42
  );
  // Etiqueta de Sedna radialmente hacia fuera desde el Sol (con clamp a zona segura)
  const rdx = sednaScr.x - sunScr.x;
  const rdy = sednaScr.y - sunScr.y;
  const rlen = Math.hypot(rdx, rdy) || 1;
  const sednaLabelX = Math.min(930, Math.max(150, sednaScr.x + (rdx / rlen) * 118));
  const sednaLabelY = Math.min(1440, Math.max(190, sednaScr.y + (rdy / rlen) * 118));
  const sednaOffX = sednaLabelX - sednaScr.x;
  const sednaOffY = sednaLabelY - sednaScr.y;

  const neptuneTheta = 0.62 + t * 0.1;
  const neptuneScr = projectPoint(
    [
      Math.cos(neptuneTheta) * NEPTUNE_RADIUS,
      Math.sin(neptuneTheta) * NEPTUNE_RADIUS,
      0,
    ],
    cam.pos,
    cam.look,
    42
  );
  const x2Scr = projectPoint(X2_POS, cam.pos, cam.look, 42);

  // Etiqueta de X2 en zona segura (sin partir el texto ni salir del cuadro)
  const x2LabelX = Math.min(760, x2Scr.x - 150);
  const x2LabelY = Math.max(230, x2Scr.y - 250);
  const x2OffX = x2LabelX - x2Scr.x;
  const x2OffY = x2LabelY - x2Scr.y;

  const x2Visible = t >= X2_ENTER_T;
  const x2LabelScale = popScale(t, X2_ENTER_T + 0.28);
  const sednaLabelScale = popScale(t, 0.45);
  const neptuneLabelScale = popScale(t, 0.7);
  const solLabelScale = popScale(t, 0.3);

  return (
    <AbsoluteFill style={{ background: PX_BG }}>
      <ThreeCanvas
        width={PX_WIDTH}
        height={PX_HEIGHT}
        camera={{ fov: 42, near: 0.1, far: 400, position: [0.25, 8.9, 10.7] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[PX_BG]} />
        <Scene t={t} />
      </ThreeCanvas>

      {/* Etiquetas ancladas */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <AnchoredLabel
          anchor={sunScr}
          dx={76}
          dy={-74}
          text={"SOL"}
          accent={PX_SUN}
          fontSize={28}
          scale={solLabelScale}
          opacity={0.9}
          line={false}
          showAnchor={false}
        />
        <AnchoredLabel
          anchor={neptuneScr}
          dx={86}
          dy={-72}
          text={"NEPTUNO"}
          accent="#3f9bff"
          fontSize={28}
          scale={neptuneLabelScale}
          opacity={0.95}
          line={false}
          showAnchor={false}
        />
        <AnchoredLabel
          anchor={sednaScr}
          dx={sednaOffX}
          dy={sednaOffY}
          text={"SEDNA"}
          accent={PX_AMBER}
          fontSize={38}
          scale={sednaLabelScale}
        />
        {x2Visible && (
          <AnchoredLabel
            anchor={x2Scr}
            dx={x2OffX}
            dy={x2OffY}
            text={"PLANETA X2"}
            accent={PX_CYAN}
            fontSize={40}
            scale={x2LabelScale}
            showAnchor={false}
          />
        )}
      </div>

      {/* Pie de sección */}
      <div
        style={{
          position: "absolute",
          top: 108,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity:
            0.86 *
            smoothstep(clamp01(t / 0.6)) *
            (1 - smoothstep(clamp01((t - 3.6) / 0.8))),
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: PX_ICE,
            fontFamily: PX_FONT,
            fontWeight: 800,
            fontSize: 27,
            letterSpacing: 5,
            textShadow: PX_SHADOW,
          }}
        >
          {"SISTEMA SOLAR EXTERNO"}
        </div>
        <div
          style={{
            marginTop: 12,
            width: 84,
            height: 4,
            borderRadius: 2,
            background: `linear-gradient(90deg, ${PX_BLUE}, ${PX_AMBER})`,
            opacity: 0.9,
          }}
        />
      </div>

      <CleanCaption cues={CUES} bottom={215} fontSize={48} />
    </AbsoluteFill>
  );
};
