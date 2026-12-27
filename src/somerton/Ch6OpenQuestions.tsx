// Chapter 6 — "Preguntas abiertas" (8:35–9:27.80). One sustained set: the grey sea at dawn with the investigator
// seen from behind. Five translucent question lines drift over the horizon (seg_53–56), a final question card
// (seg_57), then the magnifier stopping on the "Tamám Shud" paper before the cut to black (seg_58).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ChapterFrame, FadeTag, GRADE_NOIR, SomertonCanvas, SomertonPost } from "./stage";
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
import { CH6_OFFSETS, applyCh6State, buildCh6World, type Ch6Shot } from "./worldCh6";
import { disposeObject } from "./kit";

const CH = CHAPTER_BY_ID.ch6;

const QUESTION_LINES = [
  "¿Cómo murió aquella madrugada?",
  "¿Por qué llegó a Adelaida, lejos de Melbourne?",
  "¿Quién era realmente el hombre de Somerton?",
  "¿Qué significan las cinco letras?",
  "¿Y cuál era su secreto?",
];

function windows(ch: Chapter) {
  return {
    sea: spanWindow(ch, "seg_53", "seg_57"),
    magnifier: spanWindow(ch, "seg_58"),
  } satisfies Record<Ch6Shot, ReturnType<typeof spanWindow>>;
}
type Wins = ReturnType<typeof windows>;
const ORDER: Ch6Shot[] = ["sea", "magnifier"];

const MOVES: Record<Ch6Shot, CamMove> = {
  sea: { from: [2.2, 2.1, 4.6], to: [0.35, 1.5, 2.1], lookFrom: [0.0, 1.1, -1.9], lookTo: [0.0, 1.05, -1.7], fovFrom: 37, fovTo: 32 },
  magnifier: { from: [1.1, 1.9, 2.0], to: [0.15, 1.4, 0.6], lookFrom: [0.05, 1.2, -0.9], lookTo: [0.05, 1.0, -0.3], fovFrom: 36, fovTo: 30 },
};
const OFFSET_X: Record<Ch6Shot, number> = {
  sea: CH6_OFFSETS.sea,
  magnifier: CH6_OFFSETS.sea,
};

const Inner: React.FC<{ shot: Ch6Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => buildCh6World(), []);
  const wins = useMemo(() => windows(CH), []);
  const fogs = useMemo(() => ({ outside: new THREE.FogExp2("#081120", 0.014) }), []);
  useEffect(() => () => disposeObject(world.root), [world]);

  const win = wins[shot];
  const u = progress(f, win.from, win.to);
  const c = evalCamMove(MOVES[shot], u);
  const ox = OFFSET_X[shot];
  cam.position.set(c.pos[0] + ox, c.pos[1], c.pos[2]);
  cam.lookAt(c.look[0] + ox, c.look[1], c.look[2]);
  cam.fov = c.fov;
  cam.updateProjectionMatrix();

  scene.fog = fogs.outside;
  scene.background = new THREE.Color("#050a13");
  applyCh6State(world, shot, f / 30);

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

// ------------------------------------------------------------------------------------------------ question lines over horizon
const QuestionLines: React.FC<{ f: number; wins: Wins; seaFrom: number; voiceEnd: number }> = ({ f, wins, seaFrom, voiceEnd }) => {
  if (f < wins.sea.from || f >= wins.sea.to) return null;
  // lines fade in across seg_55->seg_56 and stay translucent over the horizon through seg_57
  const baseK = smoothRamp(f, seaFrom + 90, seaFrom + 130) * (1 - smoothRamp(f, wins.magnifier.from - 10, wins.magnifier.from));
  const t = (frac: number) => seaFrom + frac * (voiceEnd - seaFrom);
  const ks = QUESTION_LINES.map((_, i) => smoothRamp(f, t(0.18 + i * 0.14), t(0.18 + i * 0.14) + 14));
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 330,
        width: 1920,
        height: 220,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        pointerEvents: "none",
        opacity: baseK > 0.001 ? baseK : 0,
      }}
    >
      {QUESTION_LINES.map((line, i) => (
        <div
          key={line}
          style={{
            ...TYPEWRITER,
            fontSize: 30,
            letterSpacing: 2.6,
            color: `rgba(170,150,255,${0.42 + 0.3 * ks[i]})`,
            textShadow: "0 2px 12px rgba(0,0,0,0.9)",
            textAlign: "center",
            opacity: ks[i],
            transform: `translateY(${mix(16, 0, ks[i])}px)`,
            mixBlendMode: "screen",
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};

// ------------------------------------------------------------------------------------------------ chapter overlays
const Ch6Overlays: React.FC<{ wins: Wins }> = ({ wins }) => {
  const f = useCurrentFrame();
  const w = wins;

  return (
    <>
      {/* seg_53 — 74 años */}
      <FadeTag frame={f} from={w.sea.from + 20} to={w.sea.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card>
          <Kicker>74 AÑOS DESPUÉS</Kicker>
          <Headline size={48}>EL GIRO FINAL</Headline>
          <Sub size={24}>Aunque los investigadores dan el caso por identificado, aún queda un giro.</Sub>
        </Card>
      </FadeTag>

      {/* seg_54 — preguntas abiertas */}
      <FadeTag frame={f} from={w.sea.from + 130} to={w.sea.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card accent={COLORS.amberHot}>
          <Kicker color={COLORS.amberHot}>PREGUNTAS ABIERTAS</Kicker>
          <Headline size={48}>LO QUE AÚN NOS QUEDA POR SABER</Headline>
          <Sub size={24}>Miremos las preguntas que siguen sobre la mesa.</Sub>
        </Card>
      </FadeTag>

      {/* seg_55–57 — five translucent question lines over the horizon */}
      <QuestionLines f={f} wins={w} seaFrom={w.sea.from} voiceEnd={w.sea.voiceEnd} />

      {/* seg_57 — final question card */}
      <FadeTag frame={f} from={w.sea.from + 420} to={w.sea.to - 26} style={{ position: "absolute", left: 74, top: 172, width: 660 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>¿APUESTAS, POEMA O MENSAJE?</Kicker>
          <Headline size={46}>UNA ÚLTIMA PREGUNTA</Headline>
          <Sub size={24}>¿Creen que esas letras eran solo apuestas de caballos, un poema íntimo… o un mensaje que nunca llegó a destino?</Sub>
        </Card>
      </FadeTag>
      <FadeTag frame={f} from={w.sea.from + 420} to={w.sea.to - 26} style={{ position: "absolute", right: 74, top: 190, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 19, letterSpacing: 3, color: "rgba(244,238,226,0.7)", textShadow: "0 2px 10px rgba(0,0,0,0.95)", lineHeight: 1.6 }}>
          <div>INVESTIGADOR · DE ESPALDAS</div>
          <div style={{ marginTop: 8, color: COLORS.amber }}>MIRANDO AL MAR GRIS</div>
        </div>
      </FadeTag>

      {/* seg_58 — magnifier on the Tamám Shud paper */}
      <FadeTag frame={f} from={w.magnifier.from + 12} to={w.magnifier.to - 26} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card>
          <Kicker>TODAVÍA NO SE ACABÓ</Kicker>
          <Headline size={48}>EL PAPEL SIGUE AHÍ</Headline>
          <Sub size={24}>»Porque este caso, a pesar de lo que decía aquel papel… todavía no se acabó.»</Sub>
        </Card>
      </FadeTag>
    </>
  );
};

export const Ch6OpenQuestions: React.FC = () => {
  const ready = useSomertonFonts();
  const f = useCurrentFrame();
  const wins = useMemo(() => windows(CH), []);
  let shot: Ch6Shot = "sea";
  for (const k of ORDER) if (f >= wins[k].from) shot = k;
  return (
    <ChapterFrame
      chapter={CH}
      ready={ready}
      fadeInFrames={14}
      fadeOutFrames={30}
      holdBlackFrames={82}
    >
      {ready ? (
        <SomertonCanvas fov={36} far={260}>
          <Inner shot={shot} />
        </SomertonCanvas>
      ) : null}
      <Ch6Overlays wins={wins} />
    </ChapterFrame>
  );
};
