// Sandbox entry for the bridge_world look pass.
// Copy src/videos/bridge/* to src/videos/bridge_world/* and only change the import path below.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "../../videos/bridge_world/Bridge";

const Root: React.FC = () => <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />;
registerRoot(Root);
