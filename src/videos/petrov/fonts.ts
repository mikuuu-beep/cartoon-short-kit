// Canvas + DOM fonts for the Petrov short. The files ship in public/fonts; FontFace loads them from staticFile()
// before the 3D world builds its canvas textures, so both 2D canvas text and DOM overlays use the same faces.
import { staticFile } from "remotion";

export const FONT_SANS = '"PetrovSans", "Arial Narrow", Arial, sans-serif';
export const FONT_BLACK = '"PetrovBlack", "Arial Black", Arial, sans-serif';
export const FONT_ANTON = '"PetrovAnton", Impact, "Arial Black", sans-serif';
export const FONT_SUB = '"PetrovSub", "Segoe UI", Arial, sans-serif';

const FONTS: Array<[family: string, file: string, desc: FontFaceDescriptors]> = [
  ["PetrovSans", "fonts/BarlowCondensed-ExtraBold.ttf", { weight: "800", style: "normal" }],
  ["PetrovBlack", "fonts/ArchivoBlack-Regular.ttf", { weight: "400", style: "normal" }],
  ["PetrovAnton", "fonts/Anton-Regular.ttf", { weight: "400", style: "normal" }],
  ["PetrovSub", "fonts/Arimo-Bold.ttf", { weight: "700", style: "normal" }],
];

let pending: Promise<void> | null = null;

export function loadFonts(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      await Promise.all(
        FONTS.map(async ([family, file, desc]) => {
          try {
            const ff = new FontFace(family, `url(${staticFile(file)})`, desc);
            await ff.load();
            document.fonts.add(ff);
          } catch (e) {
            console.warn("Petrov: font failed to load", family, e);
          }
        })
      );
      // make sure the faces are actually resolved for the sizes used on canvas
      await Promise.all(FONTS.map(([family, , desc]) => document.fonts.load(`${desc.weight} 40px "${family}"`, "A")));
    })();
  }
  return pending;
}
