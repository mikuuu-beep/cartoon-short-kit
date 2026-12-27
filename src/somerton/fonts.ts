// FontFace loader for the Somerton documentary. Uses the same bundled fonts as Petrov (public/fonts/*.ttf);
// loaded from staticFile() before the 3D world builds its canvas textures, so 2D canvas text and DOM overlays match.
import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

export const FONT_FAMILIES = {
  title: "SomertonSans",
  black: "SomertonBlack",
  narrow: "SomertonNarrow",
  ui: "SomertonUI",
  display: "SomertonAnton",
} as const;

const FONTS: Array<[family: string, file: string, desc: FontFaceDescriptors]> = [
  [FONT_FAMILIES.title, "fonts/BarlowCondensed-ExtraBold.ttf", { weight: "800", style: "normal" }],
  [FONT_FAMILIES.black, "fonts/ArchivoBlack-Regular.ttf", { weight: "400", style: "normal" }],
  [FONT_FAMILIES.narrow, "fonts/ArchivoNarrow-Bold.ttf", { weight: "700", style: "normal" }],
  [FONT_FAMILIES.ui, "fonts/Arimo-Bold.ttf", { weight: "700", style: "normal" }],
  [FONT_FAMILIES.display, "fonts/Anton-Regular.ttf", { weight: "400", style: "normal" }],
];

let pending: Promise<void> | null = null;

export function loadSomertonFonts(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      await Promise.all(
        FONTS.map(async ([family, file, desc]) => {
          try {
            const ff = new FontFace(family, `url(${staticFile(file)})`, desc);
            await ff.load();
            document.fonts.add(ff);
          } catch (e) {
            console.warn("Somerton: font failed to load", family, e);
          }
        })
      );
      await Promise.all(FONTS.map(([family, , desc]) => document.fonts.load(`${desc.weight} 40px "${family}"`, "A")));
    })();
  }
  return pending;
}

/** Blocks the Remotion render (delayRender) until the bundled fonts are ready. */
export function useSomertonFonts(): boolean {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("somerton fonts"));
  useEffect(() => {
    let alive = true;
    loadSomertonFonts().then(() => {
      if (!alive) return;
      setReady(true);
      continueRender(handle);
    });
    return () => {
      alive = false;
    };
  }, [handle]);
  return ready;
}
