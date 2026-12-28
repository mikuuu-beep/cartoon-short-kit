// Personajes 3D low-poly de "Ourang Medan" (sin sprites ni planos 2D).
// Usa el componente compartido `<LowPolyActor />` y `getWalkPose` de ../shared/LowPolyActor:
// mallas facetadas reales (icosaedro para la cabeza, cilindros de 6 caras para torso/brazos/piernas)
// con pose por articulaciones (cadera, torso, cabeza, hombros, codos, rodillas).
//
// Las trayectorias, escalas y tiempos replican exactamente los de las escenas 2, 3 y 5 de story.ts:
//   - Escena 2: dos rescatistas caminan despacio por la cubierta mojada con la linterna al frente.
//   - Escena 3: tripulación caída en el suelo del puente (boca arriba) y rescatistas que se detienen.
//   - Escena 5: los rescatistas corren hacia la borda y saltan al agua antes de la explosión.
import React from "react";
import { LowPolyActor, getWalkPose, type LowPolyPose } from "../shared/LowPolyActor";
import {
  FPS,
  S5_JUMP_A,
  S5_JUMP_B,
  S5_JUMP_DUR,
  S5_RUN_START,
  SCENE_LENGTH,
  clamp01,
  lerp,
  localFrame,
  sceneAt,
} from "./story";

type ActorLook = {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  hairColor: string;
  coatLength?: "normal" | "long";
  hat?: "none" | "fedora" | "beanie";
  hatColor?: string;
  mustache?: boolean;
};

// Dos rescatistas (chaquetón mostaza + gorro azul oscuro / chaquetón azul + gorro claro)
const RESCUER_A: ActorLook = {
  skinColor: "#f0c29e",
  shirtColor: "#d7a33a",
  pantsColor: "#1b2430",
  shoeColor: "#191d24",
  hairColor: "#3b2a1c",
  coatLength: "normal",
  hat: "beanie",
  hatColor: "#2c3e50",
  mustache: true,
};

const RESCUER_B: ActorLook = {
  skinColor: "#e6b58f",
  shirtColor: "#3f6fa3",
  pantsColor: "#17202a",
  shoeColor: "#dcdcdc",
  hairColor: "#2a1e16",
  coatLength: "long",
  hat: "beanie",
  hatColor: "#d9d9d9",
};

// ---------------------------------------------------------------------------
// Escena 2 — 300-600: cubierta mojada, caminata cautelosa con linterna
// ---------------------------------------------------------------------------
const Scene2Actors: React.FC<{ lf: number }> = ({ lf }) => {
  const u = lf / SCENE_LENGTH;
  const ax = lerp(-2.0, 1.7, u);
  const bx = lerp(-0.65, 3.05, u);
  const t = lf / FPS;
  const sweepA = Math.sin(t * 1.1 + 0.3);
  const sweepB = Math.sin(t * 0.9 + 2.1);

  const walkA = getWalkPose(lf, FPS, 0.42);
  const walkB = getWalkPose(lf + 16, FPS, 0.42);

  // Brazo derecho extendido sujetando la linterna (el haz vive en world.ts / fx.ts)
  const poseA: LowPolyPose = {
    ...walkA,
    torsoRot: [0.05, 0, 0],
    headRot: [0.05, sweepA * 0.26, 0],
    rightArmRot: [-1.02 + sweepA * 0.18, 0, -0.14],
    rightForearmRot: [-0.3, 0, 0],
  };
  const poseB: LowPolyPose = {
    ...walkB,
    torsoRot: [0.04, 0, 0],
    headRot: [0.05, sweepB * 0.28, 0],
    rightArmRot: [-1.0 + sweepB * 0.18, 0, -0.14],
    rightForearmRot: [-0.3, 0, 0],
  };

  return (
    <>
      <LowPolyActor
        {...RESCUER_A}
        position={[ax, 2.3, 2.45]}
        rotation={[0, Math.PI / 2, 0]}
        scale={0.95}
        pose={poseA}
        blink={lf % 97 > 92 ? 0.15 : 1}
        mouthOpen={0.45}
      />
      <LowPolyActor
        {...RESCUER_B}
        position={[bx, 2.3, -2.3]}
        rotation={[0, Math.PI / 2, 0]}
        scale={0.95}
        pose={poseB}
        blink={lf % 113 > 108 ? 0.15 : 1}
        mouthOpen={0.4}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 3 — 600-900: puente interior, tripulación caída y rescatistas en shock
// ---------------------------------------------------------------------------
type CrewDef = {
  x: number;
  z: number;
  tilt: number;
  shirt: string;
  skin: string;
  hat: "none" | "beanie";
  hatColor: string;
  mustache: boolean;
  mouth: number;
};

// (x, z) = centro aproximado del cuerpo tendido en el suelo del puente
const CREW: CrewDef[] = [
  { x: -0.75, z: -0.5, tilt: 0.32, shirt: "#3c5470", skin: "#d8c5b6", hat: "beanie", hatColor: "#263547", mustache: false, mouth: 0.55 },
  { x: 0.85, z: -1.1, tilt: -0.42, shirt: "#364c66", skin: "#cdb9aa", hat: "none", hatColor: "#222222", mustache: true, mouth: 0.45 },
  { x: 0.15, z: 0.35, tilt: 0.18, shirt: "#425b79", skin: "#dcc9ba", hat: "none", hatColor: "#222222", mustache: false, mouth: 0.7 },
  { x: -1.35, z: -1.55, tilt: -0.26, shirt: "#384f6a", skin: "#d2bfb0", hat: "beanie", hatColor: "#2a3a4d", mustache: false, mouth: 0.5 },
];

const CREW_SCALE = 0.82;
const LYING_Y = 0.1;

/** Pose yacente boca arriba: brazos y piernas despatarrados, cabeza girada hacia arriba. */
const lyingPose = (i: number): LowPolyPose => ({
  hipsRot: [0, 0, 0],
  torsoRot: [0.04, i % 2 === 0 ? 0.08 : -0.08, 0],
  headRot: [-0.16, i % 2 === 0 ? 0.22 : -0.2, i % 2 === 0 ? 0.08 : -0.06],
  leftArmRot: [0.18, 0, 0.95 + i * 0.07],
  leftForearmRot: [-0.35, 0, 0.15],
  rightArmRot: [0.12, 0, -0.82 - i * 0.05],
  rightForearmRot: [-0.42, 0, -0.18],
  leftLegRot: [0.06, 0, 0.12 + (i % 2) * 0.06],
  leftShinRot: [0.05, 0, 0],
  rightLegRot: [-0.05, 0, -0.1 - (i % 2) * 0.05],
  rightShinRot: [0.04, 0, 0],
});

const Scene3Actors: React.FC<{ lf: number }> = ({ lf }) => {
  const tremble = Math.sin(lf * 0.16) * 0.025;
  const shockPose = (mirror: boolean): LowPolyPose => ({
    torsoRot: [-0.05, 0, 0],
    headRot: [0.2, (mirror ? -1 : 1) * 0.08 + tremble, 0],
    leftArmRot: [0.12, 0, 0.44],
    leftForearmRot: [-0.88, 0, 0],
    rightArmRot: [0.1, 0, -0.44],
    rightForearmRot: [-0.9, 0, 0],
    leftLegRot: [0.04, 0, 0.05],
    leftShinRot: [0.03, 0, 0],
    rightLegRot: [-0.04, 0, -0.05],
    rightShinRot: [0.03, 0, 0],
  });

  return (
    <>
      {/* Tripulación caída en el suelo del puente */}
      {CREW.map((c, i) => {
        // El origen del LowPolyActor está en los pies; el cuerpo se extiende hacia -Z (girado por `tilt`).
        const halfLen = 0.74;
        const px = c.x + halfLen * Math.sin(c.tilt);
        const pz = c.z + halfLen * Math.cos(c.tilt);
        return (
          <LowPolyActor
            key={`crew-${i}`}
            skinColor={c.skin}
            shirtColor={c.shirt}
            pantsColor="#1a2230"
            shoeColor="#151a20"
            hairColor="#554334"
            coatLength="normal"
            hat={c.hat}
            hatColor={c.hatColor}
            mustache={c.mustache}
            position={[px, LYING_Y, pz]}
            rotation={[-Math.PI / 2, 0, c.tilt]}
            scale={CREW_SCALE}
            pose={lyingPose(i)}
            blink={1}
            mouthOpen={c.mouth}
          />
        );
      })}

      {/* Rescatistas que se detienen en seco al ver la escena */}
      <LowPolyActor
        {...RESCUER_A}
        position={[-1.05, 0, 1.55]}
        rotation={[0, 0.32, 0]}
        scale={0.85}
        pose={shockPose(false)}
        blink={1}
        mouthOpen={0.95}
      />
      <LowPolyActor
        {...RESCUER_B}
        position={[1.05, 0, 1.4]}
        rotation={[0, -0.32, 0]}
        scale={0.85}
        pose={shockPose(true)}
        blink={1}
        mouthOpen={0.95}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// Escena 5 — 1200-1500: carrera hacia la borda, salto al agua y explosión
// ---------------------------------------------------------------------------
const runPose = (phase: number): LowPolyPose => {
  const s = Math.sin(phase);
  return {
    torsoRot: [0.22, s * 0.05, 0],
    headRot: [-0.08, 0, 0],
    leftArmRot: [-s * 0.95 - 0.1, 0, 0.12],
    leftForearmRot: [-0.95, 0, 0],
    rightArmRot: [s * 0.95 - 0.1, 0, -0.12],
    rightForearmRot: [-0.95, 0, 0],
    leftLegRot: [s * 0.85, 0, 0],
    leftShinRot: [Math.max(0, -s) * 0.95 + 0.12, 0, 0],
    rightLegRot: [-s * 0.85, 0, 0],
    rightShinRot: [Math.max(0, s) * 0.95 + 0.12, 0, 0],
  };
};

const JUMP_POSE: LowPolyPose = {
  torsoRot: [-0.12, 0, 0],
  headRot: [-0.1, 0, 0],
  leftArmRot: [-2.3, 0, 0.45],
  leftForearmRot: [-0.25, 0, 0],
  rightArmRot: [-2.3, 0, -0.45],
  rightForearmRot: [-0.25, 0, 0],
  leftLegRot: [0.55, 0, 0.06],
  leftShinRot: [0.85, 0, 0],
  rightLegRot: [-0.35, 0, -0.06],
  rightShinRot: [0.95, 0, 0],
};

const Scene5Actors: React.FC<{ lf: number }> = ({ lf }) => {
  const timeSec = lf / FPS;
  const zRunEnd = 3.0;
  const mouth = lf > 70 ? 1 : 0.55;

  const renderRunner = (
    key: string,
    look: ActorLook,
    xBase: number,
    zStart: number,
    jumpStart: number,
    phaseOffset: number
  ) => {
    const runU = clamp01((lf - S5_RUN_START) / Math.max(1, jumpStart - S5_RUN_START));
    const runTime = Math.max(0, lf - S5_RUN_START) / FPS;

    if (lf < jumpStart) {
      const z = lerp(zStart, zRunEnd, runU);
      const x = xBase + Math.sin(timeSec * 2.0 + phaseOffset) * 0.06;
      return (
        <LowPolyActor
          key={key}
          {...look}
          position={[x, 2.3, z]}
          rotation={[0, 0, 0]}
          scale={0.95}
          pose={runPose(runTime * 9.5 + phaseOffset * 1.4)}
          blink={1}
          mouthOpen={mouth}
        />
      );
    }

    const ju = (lf - jumpStart) / S5_JUMP_DUR;
    if (ju >= 1) return null;
    const z = lerp(zRunEnd, zRunEnd + 2.3, ju);
    const yFeet = 2.3 + 5.8 * ju - 7.6 * ju * ju;
    if (yFeet < -0.5) return null;
    const x = xBase + ju * (xBase > 0 ? 0.4 : -0.3);
    return (
      <LowPolyActor
        key={key}
        {...look}
        position={[x, yFeet, z]}
        rotation={[0.22 * ju, 0, 0]}
        scale={0.95}
        pose={JUMP_POSE}
        blink={1}
        mouthOpen={1}
      />
    );
  };

  return (
    <>
      {renderRunner("runnerA", RESCUER_A, -0.55, -1.2, S5_JUMP_A, 0.4)}
      {renderRunner("runnerB", RESCUER_B, 0.3, -2.4, S5_JUMP_B, 2.0)}
    </>
  );
};

// ---------------------------------------------------------------------------
// Selector por escena
// ---------------------------------------------------------------------------
export const OurangActors: React.FC<{ frame: number }> = ({ frame }) => {
  const span = sceneAt(frame);
  const lf = localFrame(frame);
  switch (span.id) {
    case 2:
      return <Scene2Actors lf={lf} />;
    case 3:
      return <Scene3Actors lf={lf} />;
    case 5:
      return <Scene5Actors lf={lf} />;
    default:
      return null;
  }
};
