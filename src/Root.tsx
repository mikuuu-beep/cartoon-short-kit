import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { UltimoDia } from "./videos/ultimo-dia/UltimoDia";

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

export const Root: React.FC = () => (
  <>
    <Composition
      id="BridgeShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="UltimoDia"
      component={UltimoDia}
      durationInFrames={1500}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
