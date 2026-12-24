// Root composition for the cartoon-short-kit studio.
// Vertical 1080x1920 @ 30 fps. Duration matches the bridge story (2025 frames = 67.5 s).
// Render settings: 1080x1920 (not 2K), low concurrency via --concurrency 1 at render time.
// Do NOT render the final MP4 yet — only verify test stills work.
import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";

// Output size: 1080x1920 vertical (9:16). Do not use 1440x2560 (2K) — keep laptop load low.
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

export const Root: React.FC = () => (
  <Composition
    id="BridgeShort"
    component={BridgeShort}
    durationInFrames={BRIDGE_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
