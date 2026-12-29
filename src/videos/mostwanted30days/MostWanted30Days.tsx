// Composición horizontal 16:9 "MostWanted30Days" (1920x1080, 30 fps, 8:40 = 15600 frames).
// Reutiliza LowPolyActor, cameraKit.ts (evalCameraPath, applyShake) y toonFx.ts (vía MostWantedWorld).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LowPolyActor, getWalkPose, type LowPolyPose } from "../shared/LowPolyActor";
import { applyShake, evalCameraPath } from "../shared/cameraKit";
import { MostWantedWorld } from "./world";
import { MostWantedOverlays } from "./captions";
import {
  CAMERA_STOPS,
  CH1_TRUCK_OPEN_FROM,
  CH1_TV_HEADLINE_FROM,
  CH1_YOGURT_PAUSE_FROM,
  CH1_YOGURT_PAUSE_TO,
  CH3_SHAKE_TIMES_SEC,
  CH4_ROAD_FROM,
  CH6_BREACH_FRAME,
  CH6_BREACH_SEC,
  FPS,
  HEIGHT,
  TOTAL_FRAMES,
  WIDTH,
  phaseAt,
  ramp,
  smooth,
} from "./story";

export const MOST_WANTED_FRAMES = TOTAL_FRAMES;
export const MOST_WANTED_FPS = FPS;
export const MOST_WANTED_WIDTH = WIDTH;
export const MOST_WANTED_HEIGHT = HEIGHT;

const _camTarget = new THREE.Vector3();

/** Congela el frame visual durante los 15 frames (0.5 s) de pausa seca del camión de yogur. */
function effectiveAnimFrame(frame: number): number {
  if (frame >= CH1_YOGURT_PAUSE_FROM && frame < CH1_YOGURT_PAUSE_TO) {
    return CH1_YOGURT_PAUSE_FROM;
  }
  return frame;
}

const SceneContent: React.FC = () => {
  const frame = useCurrentFrame();
  const animFrame = effectiveAnimFrame(frame);
  const timeSec = animFrame / FPS;
  const phase = phaseAt(frame);

  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => new MostWantedWorld(), []);

  // Cámara 16:9 siguiendo los CameraStops de story.ts (antes de world.update para ToonStar/orientación)
  evalCameraPath(CAMERA_STOPS, timeSec, cam, _camTarget);

  // Screen shake leve en Capítulo 3 (niebla)
  if (phase.id === "ch3") {
    for (const hit of CH3_SHAKE_TIMES_SEC) {
      applyShake(cam, timeSec, hit, 0.035);
    }
  }
  // Screen shake intenso tras los 2s de silencio del Capítulo 6
  if (phase.id === "ch6") {
    applyShake(cam, frame / FPS, CH6_BREACH_SEC, 0.085);
  }

  world.update(animFrame, cam, scene);

  // ------------------------------------------------------------------
  // Posición y postura del protagonista (LowPolyActor) por capítulo
  // ------------------------------------------------------------------
  const blink = animFrame % 110 < 4 ? 0.12 : 1;
  let actorPos: [number, number, number] = [0, 0, 0];
  let actorRot: [number, number, number] = [0, 0, 0];
  let actorPose: LowPolyPose = {};
  let showActor = true;

  if (phase.id === "intro") {
    actorPose = {
      rightArmRot: [-0.7, 0.18, -0.1],
      rightForearmRot: [-0.95, 0, 0],
      headRot: [0.16, Math.sin(timeSec * 0.9) * 0.18, 0],
    };
  } else if (phase.id === "ch1") {
    if (frame >= CH1_TV_HEADLINE_FROM) {
      actorPos = [0, 0, 0.2];
      actorRot = [0, Math.PI, 0]; // Mirando hacia las pantallas de TV
    } else if (frame >= CH1_TRUCK_OPEN_FROM) {
      actorPos = [-1.45, 0, 0.3];
      actorRot = [0, 0.45, 0];
      actorPose = { headRot: [0.05, 0.3, 0] };
    } else {
      actorPose = {
        rightArmRot: [-0.55, 0.12, -0.1],
        rightForearmRot: [-0.85, 0, 0],
        headRot: [0.1, Math.sin(timeSec * 1.1) * 0.12, 0],
      };
    }
  } else if (phase.id === "ch2") {
    // Cambia su postura/paso suavemente al pasar junto a los dos policías (separado en Z)
    const u = ramp(animFrame, phase.from, phase.to);
    const crouchBlend = smooth(u, 0.48, 0.56);
    actorPos = [-1.8 + u * 3.8, 0, 0.65];
    actorRot = [0, Math.PI * 0.48, 0];
    const baseWalk = getWalkPose(animFrame, FPS, 1.35);
    actorPose = {
      ...baseWalk,
      torsoRot: [0.02 + crouchBlend * 0.18, 0, 0],
      headRot: [crouchBlend * 0.18, 0, 0],
    };
  } else if (phase.id === "ch3") {
    const u = ramp(animFrame, phase.from, phase.to);
    actorPos = [-0.6 + Math.sin(u * Math.PI * 2) * 0.6, 0, 0.2];
    actorPose = getWalkPose(animFrame, FPS, 1.25);
  } else if (phase.id === "ch4") {
    if (frame < CH4_ROAD_FROM) {
      showActor = false; // Solo mapa 3D apagándose por zonas
    } else {
      actorPos = [-0.75, 0, 0.0];
      actorRot = [0, 0.3, 0];
      actorPose = { torsoRot: [0.12, 0, 0], headRot: [0.15, 0.2, 0] };
    }
  } else if (phase.id === "ch5") {
    actorPos = [-0.9, 0, 0.15];
    actorRot = [0, Math.PI - 0.35, 0];
    actorPose = { headRot: [0.02, 0.18, 0] };
  } else if (phase.id === "ch6") {
    actorPos = [0, 0, 0.1];
    actorRot = [0, 0.12, 0];
    actorPose = {
      torsoRot: [0.14, 0, 0],
      headRot: [0.16, frame >= CH6_BREACH_FRAME ? -0.35 : 0, 0],
    };
  } else if (phase.id === "outro") {
    actorPos = [0, 0, 0];
    actorRot = [0, 0, 0];
    actorPose = { headRot: [0.05, 0, 0] };
  }

  return (
    <>
      <primitive object={world.root} dispose={null} />

      {/* Protagonista */}
      {showActor && (
        <LowPolyActor
          position={actorPos}
          rotation={actorRot}
          shirtColor={phase.id === "ch5" ? "#3b566e" : "#2c4a6b"}
          pantsColor="#181c24"
          coatLength="normal"
          blink={blink}
          pose={actorPose}
        />
      )}

      {/* INTRO: peatones girando la cabeza hacia el protagonista */}
      {phase.id === "intro" && (
        <>
          {(
            [
              { pos: [-2.4, 0, -1.0], yaw: 0.95, shirt: "#454b57" },
              { pos: [2.3, 0, -0.8], yaw: -0.95, shirt: "#52463f" },
              { pos: [-1.8, 0, -2.6], yaw: 0.55, shirt: "#3e4e5c" },
              { pos: [2.0, 0, -2.5], yaw: -0.6, shirt: "#4e3f47" },
            ] as const
          ).map((p, i) => {
            const turnU = ramp(animFrame, 240 + i * 75, 360 + i * 75);
            return (
              <LowPolyActor
                key={`ped-${i}`}
                position={[p.pos[0], p.pos[1], p.pos[2]]}
                rotation={[0, 0, 0]}
                shirtColor={p.shirt}
                pose={{ headRot: [0, p.yaw * turnU, 0] }}
              />
            );
          })}
        </>
      )}

      {/* CAP 2: dos policías junto a la pared con separación clara en Z */}
      {phase.id === "ch2" && (
        <>
          <LowPolyActor
            position={[0.62, 0, -1.65]}
            rotation={[0, -0.28, 0]}
            shirtColor="#1d2f4f"
            pantsColor="#101826"
            hat="fedora"
            hatColor="#16233a"
            pose={{ headRot: [0.04, -0.18, 0], rightArmRot: [-0.25, 0, -0.16] }}
          />
          <LowPolyActor
            position={[1.58, 0, -1.72]}
            rotation={[0, -0.68, 0]}
            shirtColor="#1d2f4f"
            pantsColor="#101826"
            hat="fedora"
            hatColor="#16233a"
            pose={{ headRot: [-0.02, 0.22, 0], leftArmRot: [-0.18, 0, 0.18] }}
          />
        </>
      )}

      {/* CAP 3: siluetas oscuras en el mercado con niebla */}
      {phase.id === "ch3" && (
        <>
          <LowPolyActor position={[-2.6, 0, -2.2]} rotation={[0, 0.7, 0]} shirtColor="#171b24" />
          <LowPolyActor position={[2.8, 0, -2.0]} rotation={[0, -0.7, 0]} shirtColor="#171b24" />
          <LowPolyActor position={[-4.2, 0, -3.1]} rotation={[0, 0.35, 0]} shirtColor="#141922" />
          <LowPolyActor position={[0.9, 0, -3.6]} rotation={[0, -0.25, 0]} shirtColor="#151b24" />
          <LowPolyActor position={[4.1, 0, -3.0]} rotation={[0, -0.55, 0]} shirtColor="#141922" />
        </>
      )}

      {/* CAP 5: Rosa detrás del mostrador cálido */}
      {phase.id === "ch5" && (
        <LowPolyActor
          position={[0.5, 0, -1.75]}
          rotation={[0, -0.22, 0]}
          shirtColor="#a64b34"
          pantsColor="#2e241d"
          hairColor="#3d2c22"
          pose={{ headRot: [0, -0.14, 0] }}
        />
      )}
    </>
  );
};

export const MostWanted30Days: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: "#06080d" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows
        gl={{ antialias: true, powerPreference: "high-performance", toneMappingExposure: 1.22 }}
        camera={{ fov: 50, near: 0.1, far: 160 }}
      >
        <SceneContent />
      </ThreeCanvas>
      <MostWantedOverlays frame={frame} />
    </AbsoluteFill>
  );
};
