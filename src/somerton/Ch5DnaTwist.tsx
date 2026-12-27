// Chapter 5 — "El giro del ADN" (6:34–8:35). Four shots across four sets:
//   archive shelves (the file is gone / destroyed) → bust hairs trapped in plaster → dark DNA helix interface
//   with a DOM family tree converging on Carl «Charles» Webb (1905) → lone silhouette by the window + hypothesis cards.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ChapterFrame, FadeTag, GRADE_NOIR, SomertonCanvas, SomertonPost, TypeRow } from "./stage";
import {
  CHAPTER_BY_ID,
  evalCamMove,
  mix,
  progress,
  smoothRamp,
  spanWindow,
  type CamMove,
  type Chapter,
} from "./story";
import { COLORS, FONT_NARROW, FONT_TITLE, TYPEWRITER } from "./theme";
import { useSomertonFonts } from "./fonts";
import { CH5_OFFSETS, applyCh5State, buildCh5World, type Ch5Shot } from "./worldCh5";
import { disposeObject } from "./kit";

const CH = CHAPTER_BY_ID.ch5;

function windows(ch: Chapter) {
  return {
    archive: spanWindow(ch, "seg_43"),
    bustHairs: spanWindow(ch, "seg_44"),
    dna: spanWindow(ch, "seg_45", "seg_49"),
    window: spanWindow(ch, "seg_50", "seg_52"),
  } satisfies Record<Ch5Shot, ReturnType<typeof spanWindow>>;
}
type Wins = ReturnType<typeof windows>;
const ORDER: Ch5Shot[] = ["archive", "bustHairs", "dna", "window"];

const MOVES: Record<Ch5Shot, CamMove> = {
  archive: { from: [3.2, 2.5, 5.4], to: [0.7, 1.7, 3.3], lookFrom: [-0.2, 1.05, -1.6], lookTo: [-0.1, 1.0, -1.3], fovFrom: 37, fovTo: 32 },
  bustHairs: { from: [0.7, 1.85, 1.5], to: [0.15, 1.32, 0.82], lookFrom: [-0.05, 1.0, -0.1], lookTo: [0.0, 1.02, -0.1], fovFrom: 38, fovTo: 33 },
  dna: { from: [3.4, 2.6, 5.6], to: [0.9, 1.8, 3.4], lookFrom: [-0.2, 1.05, -1.7], lookTo: [0.05, 1.0, -1.4], fovFrom: 37, fovTo: 32 },
  window: { from: [2.8, 2.0, 4.2], to: [0.35, 1.45, 2.0], lookFrom: [0.0, 1.08, -1.7], lookTo: [0.45, 1.1, -1.5], fovFrom: 37, fovTo: 32 },
};
const OFFSET_X: Record<Ch5Shot, number> = {
  archive: CH5_OFFSETS.archive,
  bustHairs: CH5_OFFSETS.bust,
  dna: CH5_OFFSETS.dna,
  window: CH5_OFFSETS.window,
};

const Inner: React.FC<{ shot: Ch5Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => buildCh5World(), []);
  const wins = useMemo(() => windows(CH), []);
  const fogs = useMemo(() => ({ room: new THREE.FogExp2("#05070d", 0.05), outside: new THREE.FogExp2("#081120", 0.014) }), []);
  useEffect(() => () => disposeObject(world.root), [world]);

  const win = wins[shot];
  const u = progress(f, win.from, win.to);
  const c = evalCamMove(MOVES[shot], u);
  const ox = OFFSET_X[shot];
  cam.position.set(c.pos[0] + ox, c.pos[1], c.pos[2]);
  cam.lookAt(c.look[0] + ox, c.look[1], c.look[2]);
  cam.fov = c.fov;
  cam.updateProjectionMatrix();

  const isOutside = shot === "window";
  scene.fog = isOutside ? fogs.outside : fogs.room;
  scene.background = new THREE.Color(isOutside ? "#050a13" : "#04060b");
  applyCh5State(world, shot, f / 30);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      <SomertonPost grade={GRADE_NOIR} seed={f} grain={0.02} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------ overlay pieces
const Card: React.FC<{ style?: React.CSSProperties; accent?: string; children: React.ReactNode }> = ({ style, accent = COLORS.amber, children }) => (
  <div style={{ padding: "20px 28px 22px", background: "linear-gradient(180deg, rgba(6,10,17,0.87) 0%, rgba(4,7,12,0.93) 100%)", border: "1px solid rgba(233,224,204,0.18)", borderLeft: `5px solid ${accent}`, boxShadow: "0 22px 64px rgba(0,0,0,0.55)", ...style }}>{children}</div>
);
const Kicker: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({ children, color = COLORS.amber, size = 21 }) => (
  <div style={{ ...TYPEWRITER, fontSize: size, letterSpacing: 3, color, marginBottom: 8 }}>{children}</div>
);
const Headline: React.FC<{ children: React.ReactNode; size?: number; color?: string }> = ({ children, size = 50, color = COLORS.ivory }) => (
  <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: size, lineHeight: 1.03, letterSpacing: 2, color, textShadow: "0 3px 14px rgba(0,0,0,0.8)" }}>{children}</div>
);
const Sub: React.FC<{ children: React.ReactNode; size?: number; color?: string }> = ({ children, size = 25, color = "rgba(244,238,226,0.8)" }) => (
  <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: size, letterSpacing: 1.1, color, marginTop: 10, lineHeight: 1.3 }}>{children}</div>
);

// ------------------------------------------------------------------------------------------------ family tree DOM overlay
const FAMILY_NODE: React.FC<{ name: string; role: string; x: number; y: number; active: number; accent?: string; link?: boolean }> = ({
  name, role, x, y, active, accent = COLORS.uvHi, link,
}) => {
  const o = 0.35 + 0.65 * active;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: link ? 230 : 200,
        opacity: o,
        transform: `translate(${mix(14, 0, active)}px, ${mix(14, 0, active)}px) scale(${mix(0.92, 1, active)})`,
        transformOrigin: "center center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          padding: "10px 14px 11px",
          background: "linear-gradient(180deg, rgba(9,8,24,0.8) 0%, rgba(6,6,16,0.9) 100%)",
          border: `1px solid ${link ? "rgba(170,150,255,0.45)" : "rgba(233,224,204,0.18)"}`,
          borderLeft: `4px solid ${link ? accent : COLORS.amber}`,
          boxShadow: "0 10px 28px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ ...TYPEWRITER, fontSize: 15, letterSpacing: 2.2, color: link ? accent : COLORS.amber, marginBottom: 3 }}>{role}</div>
        <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 26, lineHeight: 1.02, letterSpacing: 1.4, color: COLORS.ivory }}>{name}</div>
      </div>
    </div>
  );
};

const FamilyTree: React.FC<{ f: number; wins: Wins; dnaFrom: number; dnaTo: number; seg47From: number; seg49VoiceEnd: number }> = ({
  f, wins, dnaFrom, dnaTo, seg47From, seg49VoiceEnd,
}) => {
  if (f < wins.dna.from || f >= wins.dna.to) return null;
  const baseK = smoothRamp(f, dnaFrom, dnaFrom + 22) * (1 - smoothRamp(f, dnaTo - 10, dnaTo));
  const t = (frac: number) => seg47From + frac * (seg49VoiceEnd - seg47From);
  const aTree = smoothRamp(f, t(0.05), t(0.05) + 16);
  const aWebb = smoothRamp(f, t(0.42), t(0.42) + 16);
  const aKeane = smoothRamp(f, t(0.78), t(0.78) + 16);

  // node active windows: branches light up as narration progresses
  const activeAbbott = smoothRamp(f, t(0.12), t(0.12) + 14);
  const activeWebb = smoothRamp(f, t(0.42), t(0.42) + 14);
  const activeKeane = smoothRamp(f, t(0.78), t(0.78) + 14);

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, pointerEvents: "none", opacity: baseK }}>
      {/* dark genetic field */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(1400px 800px at 52% 40%, rgba(44,38,100,0.5) 0%, rgba(18,14,42,0.45) 40%, rgba(4,4,10,0) 72%)" }} />
      <div style={{ position: "absolute", inset: 0, border: "1px solid rgba(170,160,255,0.16)" }} />

      {/* connector lines (abstract genealogical branches) */}
      <div style={{ position: "absolute", left: 760, top: 130, width: 400, height: 620 }}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 120,
              top: 90 + i * 150,
              width: 2,
              height: 100,
              background: "linear-gradient(0deg, rgba(170,150,255,0), rgba(170,150,255,0.45), rgba(170,150,255,0))",
              opacity: 0.5 + 0.5 * (i === 0 ? activeAbbott : i === 1 ? activeWebb : i === 2 ? activeKeane : 0.5),
            }}
          />
        ))}
        <div style={{ position: "absolute", left: 118, top: 530, width: 4, height: 4, borderRadius: "50%", background: COLORS.uvHi, boxShadow: `0 0 14px ${COLORS.uvHi}`, opacity: activeWebb > 0.001 ? 1 : 0.35 }} />
      </div>

      {/* generation row */}
      <div style={{ position: "absolute", left: 90, top: 70, width: 1740, display: "flex", justifyContent: "space-between", opacity: aTree > 0.001 ? 1 : 0 }}>
        <FAMILY_NODE name="DEREK ABBOTT" role="GENETISTA FORENSE · 2021" x={130} y={10} active={activeAbbott} accent={COLORS.amber} link />
        <FAMILY_NODE name="COLLEEN FITZPATRICK" role="GENEALÓGENA GENÉTICA" x={940} y={10} active={aTree > 0.5 ? 1 : 0} accent={COLORS.amber} link />
        <FAMILY_NODE name="CARL «CHARLES» WEBB" role="IDENTIFICADO · JULIO DE 2022" x={1560} y={10} active={activeWebb} accent={COLORS.uvHi} link />
      </div>

      {/* Webb card (the answer) */}
      <div style={{ position: "absolute", left: 1480, top: 160, width: 340, opacity: aWebb, transform: `translateX(${mix(26, 0, aWebb)}px)` }}>
        <Card accent={COLORS.uvHi}>
          <Kicker color={COLORS.uvHi}>JULIO DE 2022 · CONFIRMACIÓN PENDIENTE</Kicker>
          <Headline size={40} color={COLORS.uvHi}>CARL «CHARLES» WEBB</Headline>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(170,150,255,0.7), rgba(170,150,255,0))", margin: "10px 0 10px" }} />
          <div style={{ fontSize: 21, letterSpacing: 1.2, color: "rgba(244,238,226,0.85)", lineHeight: 1.4, fontFamily: FONT_NARROW, fontWeight: 700 }}>
            Nacido en Melbourne, 1905 · fabricante de instrumentos eléctricos.
          </div>
          <div style={{ marginTop: 8, fontSize: 20, color: COLORS.amber, ...TYPEWRITER, letterSpacing: 2 }}>HERMANA MAYOR: KEANE</div>
        </Card>
      </div>

      {/* Keane link chip (the tie!) */}
      <div style={{ position: "absolute", left: 90, top: 640, width: 420, opacity: aKeane, transform: `translateX(${-mix(26, 0, aKeane)}px)` }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>EL APELLIDO DE LA CORBATA</Kicker>
          <Headline size={40} color={COLORS.redHi}>T. KEANE · KEANE · KEAN</Headline>
          <Sub size={21}>La hermana mayor de Webb se apellidaba, de casada, Keane.</Sub>
        </Card>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------------------------ chapter overlays
const Ch5Overlays: React.FC<{ wins: Wins }> = ({ wins }) => {
  const f = useCurrentFrame();
  const w = wins;

  return (
    <>
      {/* seg_43 — archive, file gone */}
      <FadeTag frame={f} from={w.archive.from + 20} to={w.archive.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>74 AÑOS DESPUÉS</Kicker>
          <Headline size={46}>EL EXPEDIENTE SE DESVANECIÓ</Headline>
          <Sub size={24}>La maleta fue destruida. El libro original se perdió. Quedaba poco.</Sub>
        </Card>
      </FadeTag>

      {/* seg_44 — hairs in the plaster bust */}
      <FadeTag frame={f} from={w.bustHairs.from + 16} to={w.bustHairs.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 600 }}>
        <Card accent={COLORS.amberHot}>
          <Kicker>CABELLOS EN EL YESO</Kicker>
          <Headline size={48}>UN DETALLE INVISIBLE EN 1949</Headline>
          <Sub size={24}>Atrapados en el yeso del busto había cabellos. Nadie podía descifrarlos entonces.</Sub>
        </Card>
      </FadeTag>

      {/* seg_45 — 2021 exhumation */}
      <FadeTag frame={f} from={w.dna.from + 18} to={w.dna.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card accent={COLORS.uv}>
          <Kicker color={COLORS.uvHi}>2021 · EXHUMACIÓN · ADN</Kicker>
          <Headline size={46}>EL CUERPO VUELVE A HABLAR</Headline>
          <Sub size={24}>La policía autoriza la exhumación para sus propias pruebas.</Sub>
          <div style={{ marginTop: 8 }}>
            <TypeRow k="AÑO" v="2021" size={20} />
            <TypeRow k="MÉTODO" v="rastreo genético forense" size={20} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_46–49 — DNA interface + family tree (exact DOM overlay) */}
      <FamilyTree f={f} wins={w} dnaFrom={w.dna.from} dnaTo={w.dna.to} seg47From={w.dna.from} seg49VoiceEnd={w.dna.voiceEnd} />

      <FadeTag frame={f} from={w.dna.from + 150} to={w.dna.to - 4} style={{ position: "absolute", left: 74, top: 620, width: 560 }}>
        <Card accent={COLORS.uv}>
          <Kicker color={COLORS.uvHi}>GENEALOGÍA FORENSE</Kicker>
          <Headline size={44} color={COLORS.uvHi}>RASTREA FRAGMENTOS · NO NOMBRES</Headline>
          <Sub size={22}>No busca el nombre exacto en una base de datos criminal.</Sub>
        </Card>
      </FadeTag>

      {/* seg_47 — JULIO DE 2022 */}
      <FadeTag frame={f} from={w.dna.from + 250} to={w.dna.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card accent={COLORS.uvHi}>
          <Kicker color={COLORS.uvHi}>JULIO DE 2022</Kicker>
          <Headline size={56} color={COLORS.uvHi}>ANUNCIAN SU HALLAZGO</Headline>
          <Sub size={24}>El hombre de Somerton tenía nombre.</Sub>
        </Card>
      </FadeTag>

      {/* seg_48 — Carl Webb */}
      <FadeTag frame={f} from={w.dna.from + 330} to={w.dna.to - 4} style={{ position: "absolute", right: 74, top: 190, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 3, color: COLORS.uvHi, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>IDENTIFICADO</div>
        <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 42, letterSpacing: 1.6, color: COLORS.ivory, textShadow: "0 3px 14px rgba(0,0,0,0.95)", marginTop: 4 }}>CARL «CHARLES» WEBB</div>
        <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 2, color: "rgba(244,238,226,0.75)", marginTop: 6 }}>Melbourne · 1905</div>
      </FadeTag>

      {/* seg_49 — Keane link */}
      <FadeTag frame={f} from={w.dna.from + 410} to={w.dna.to - 4} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>KEANE · HERMANA MAYOR</Kicker>
          <Headline size={46}>EL APELLIDO DE LA CORBATA</Headline>
          <Sub size={24}>La hermana mayor de Webb se apellidaba, de casada, Keane.</Sub>
        </Card>
      </FadeTag>

      {/* seg_50–52 — lone silhouette + hypothesis cards */}
      <FadeTag frame={f} from={w.window.from + 16} to={w.window.to - 30} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card>
          <Kicker>LA SOMBRA DEL ESPÍA</Kicker>
          <Headline size={46}>SE DESVANECE</Headline>
          <Sub size={24}>La sombra del espía se desvanece y deja paso a algo mucho más humano.</Sub>
        </Card>
      </FadeTag>
      <FadeTag frame={f} from={w.window.from + 100} to={w.window.to - 30} style={{ position: "absolute", right: 74, top: 190, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 19, letterSpacing: 3, color: COLORS.amber, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>SOLO UNA SILUETA · DE ESPALDAS</div>
      </FadeTag>
      <FadeTag frame={f} from={w.window.from + 200} to={w.window.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>HIPÓTESIS · NO PROBADAS</Kicker>
          <Headline size={46}>DOS POSIBILIDADES</Headline>
          <Sub size={24}>Derek Abbott sostiene dos hipótesis principales: que Webb se quitó la vida… o que aquellas cinco letras eran algo más.</Sub>
          <div style={{ marginTop: 8 }}>
            <TypeRow k="H1" v="suicidio · no confirmado" size={20} />
            <TypeRow k="H2" v="código · mensaje sin resolver" vColor={COLORS.redHi} size={20} />
            <TypeRow k="ESTADO" v="confirmación oficial pendiente" size={20} />
          </div>
        </Card>
      </FadeTag>
    </>
  );
};

export const Ch5DnaTwist: React.FC = () => {
  const ready = useSomertonFonts();
  const f = useCurrentFrame();
  const wins = useMemo(() => windows(CH), []);
  let shot: Ch5Shot = "archive";
  for (const k of ORDER) if (f >= wins[k].from) shot = k;
  return (
    <ChapterFrame
      chapter={CH}
      ready={ready}
      fadeInFrames={14}
      fadeOutFrames={26}
      holdBlackFrames={30}
    >
      {ready ? (
        <SomertonCanvas fov={36} far={260}>
          <Inner shot={shot} />
        </SomertonCanvas>
      ) : null}
      <Ch5Overlays wins={wins} />
    </ChapterFrame>
  );
};
