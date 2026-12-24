// Remotion configuration for cartoon-short-kit.
// Render settings: 1080x1920 vertical (9:16), 30 fps.
// Low concurrency is set at render time via --concurrency 1 (see package.json scripts).
// Do NOT render the final MP4 yet — only verify test stills work.
import { RemotionConfig } from "@remotion/bundler";

const config: RemotionConfig = {
  // The composition is defined in src/Root.tsx with width=1080, height=1920, fps=30.
  // Override webpack if needed for custom loaders (e.g. for .glb files in public/).
};

export default config;
