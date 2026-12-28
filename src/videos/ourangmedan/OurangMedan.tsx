// "Ourang Medan" — 60.0 s vertical micro-documentary (1080x1920, 30 fps, 1800 frames).
// Six 300-frame scenes, one persistent three.js world (world.ts) posed per frame from story.ts:
//   1    0-300   night sea, dense fog, old freighter silhouette; radio close-up with red Morse light -> pull back
//   2  300-600   wet deserted metal deck; two low-poly rescuers (shared LowPolyActor) walking with flashlights
//   3  600-900   bridge interior, cold overhead light, hard cut + subtle shake; fallen low-poly crew, rescuers stop
//   4  900-1200  exterior two ships joined by thick tow cable over calm sea; pan from cable to closed hatches
//   5 1200-1500  deck + central hold: dense smoke column; low-poly rescuers run and jump overboard; explosion splits & sinks ship
//   6 1500-1800  dark calm sea; only a semi-submerged hazard barrel drifting; fade to black over last 45 frames
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { OurangWorld, sceneFadeOpacity, updateOurangCamera } from "./world";
import { OurangActors } from "./actors";
import { CaptionsOverlay, ScreenFlashOverlay } from "./captions";
import { FPS, TOTAL_FRAMES } from "./story";

export const OURANG_FRAMES = TOTAL_FRAMES;

const Inner: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => new OurangWorld(), []);

  world.update(frame, cam, scene);
  updateOurangCamera(frame, cam);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      <OurangActors frame={frame} />
    </>
  );
};

export const OurangMedan: React.FC = () => {
  const frame = useCurrentFrame();
  const fade = sceneFadeOpacity(frame);

  return (
    <AbsoluteFill style={{ background: "#02050a" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        gl={{ antialias: true, powerPreference: "high-performance", toneMappingExposure: 1.05 }}
        camera={{ fov: 40, near: 0.08, far: 400 }}
      >
        <Inner />
      </ThreeCanvas>
      {/* Overlays HTML: siempre hermanos de <ThreeCanvas/>, nunca dentro del canvas 3D */}
      <ScreenFlashOverlay frame={frame} />
      <CaptionsOverlay frame={frame} />
      {fade > 0.001 && (
        <AbsoluteFill
          style={{
            background: "#000000",
            opacity: fade,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export const OURANG_FPS = FPS;
