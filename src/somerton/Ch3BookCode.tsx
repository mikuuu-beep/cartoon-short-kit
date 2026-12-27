// Chapter 3 — "El libro y el código" (2:50–4:33). Ten segments on five sets:
//   pocket (June 1949 watch pocket) / slip (Tamám Shud under the magnifier) / book (open Rubaiyat quote) /
//   torn (mutilated last page) / car (Glenelg convertible at night) / fit (torn corner fits back) /
//   uv (back cover under UV light -> the five pencilled lines as an opaque DOM evidence panel, held static for the
//   full 4.0 s silence, then annotated during seg_27) / phone (pencil phone number) / fade + MID-ROLL #1.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ChapterFrame, FadeTag, GRADE_NOIR, SomertonCanvas, SomertonPost, Tag, TypeRow } from "./stage";
import {
  CHAPTER_BY_ID,
  CODE_LINES,
  STRIKE_LINE_INDEX,
  codeHoldWindow,
  envelope,
  evalCamMove,
  mix,
  progress,
  smoothRamp,
  spanWindow,
  type CamMove,
  type Chapter,
} from "./story";
import { COLORS, FONT_BLACK, FONT_NARROW, FONT_TITLE, TYPEWRITER } from "./theme";
import { useSomertonFonts } from "./fonts";
import { CH3_OFFSETS, applyCh3State, buildCh3World, type Ch3Shot } from "./worldCh3";
import { disposeObject } from "./kit";

const CH = CHAPTER_BY_ID.ch3;

function windows(ch: Chapter) {
  return {
    pocket: spanWindow(ch, "seg_20"),
    slip: spanWindow(ch, "seg_21"),
    book: spanWindow(ch, "seg_22"),
    torn: spanWindow(ch, "seg_23"),
    car: spanWindow(ch, "seg_24"),
    fit: spanWindow(ch, "seg_25"),
    uv: spanWindow(ch, "seg_26", "seg_27"),
    phone: spanWindow(ch, "seg_28", "seg_29"),
  } satisfies Record<Ch3Shot, ReturnType<typeof spanWindow>>;
}
type Wins = ReturnType<typeof windows>;
const ORDER: Ch3Shot[] = ["pocket", "slip", "book", "torn", "car", "fit", "uv", "phone"];

const MOVES: Record<Ch3Shot, CamMove> = {
  pocket: { from: [1.85, 2.72, 2.72], to: [0.88, 1.34, 0.95], lookFrom: [0.14, 1.05, 0.12], lookTo: [0.56, 1.11, -0.08], fovFrom: 37, fovTo: 33.5 },
  slip: { from: [0.42, 1.8, 1.35], to: [0.22, 1.58, 1.02], lookFrom: [0.02, 0.985, 0.08], lookTo: [0.06, 0.985, 0.09], fovFrom: 36.5, fovTo: 33 },
  book: { from: [1.8, 2.5, 2.3], to: [1.48, 1.88, 1.45], lookFrom: [1.08, 1.04, 0.1], lookTo: [1.2, 1.04, 0.0], fovFrom: 38, fovTo: 33.2 },
  torn: { from: [1.72, 2.42, 2.15], to: [1.62, 2.02, 1.62], lookFrom: [1.1, 1.04, 0.16], lookTo: [1.2, 1.04, 0.26], fovFrom: 37.5, fovTo: 34 },
  car: { from: [6.2, 2.9, 5.4], to: [2.95, 2.3, 1.35], lookFrom: [0.6, 1.0, -1.1], lookTo: [0.3, 1.18, -1.2], fovFrom: 36, fovTo: 31.5, arc: [-0.7, 0.05, -0.25] },
  fit: { from: [1.86, 2.42, 2.25], to: [1.68, 2.02, 1.72], lookFrom: [1.3, 1.03, 0.3], lookTo: [1.26, 1.03, 0.34], fovFrom: 37, fovTo: 34 },
  uv: { from: [0.95, 2.4, 2.2], to: [0.5, 1.7, 1.1], lookFrom: [0.33, 1.07, 0.05], lookTo: [0.36, 1.06, 0.05], fovFrom: 37, fovTo: 32 },
  phone: { from: [0.82, 1.98, 1.58], to: [0.44, 1.5, 0.98], lookFrom: [0.32, 1.08, 0.25], lookTo: [0.32, 1.08, 0.27], fovFrom: 36, fovTo: 31.5 },
};
const OFFSET_X: Record<Ch3Shot, number> = {
  pocket: CH3_OFFSETS.pocket,
  slip: CH3_OFFSETS.slip,
  book: CH3_OFFSETS.book,
  torn: CH3_OFFSETS.book,
  fit: CH3_OFFSETS.book,
  uv: CH3_OFFSETS.uv,
  phone: CH3_OFFSETS.uv,
  car: CH3_OFFSETS.car,
};

const Inner: React.FC<{ shot: Ch3Shot; fit: number }> = ({ shot, fit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => buildCh3World(), []);
  const wins = useMemo(() => windows(CH), []);
  const fogs = useMemo(() => ({ room: new THREE.FogExp2("#05070d", 0.052), car: new THREE.FogExp2("#081120", 0.011) }), []);
  useEffect(() => () => disposeObject(world.root), [world]);

  const win = wins[shot];
  const u = progress(f, win.from, win.to);
  const c = evalCamMove(MOVES[shot], u);
  const ox = OFFSET_X[shot];
  cam.position.set(c.pos[0] + ox, c.pos[1], c.pos[2]);
  cam.lookAt(c.look[0] + ox, c.look[1], c.look[2]);
  cam.fov = c.fov;
  cam.updateProjectionMatrix();

  const isCar = shot === "car";
  scene.fog = isCar ? fogs.car : fogs.room;
  scene.background = new THREE.Color(isCar ? "#050a13" : "#04060b");
  applyCh3State(world, shot, f / 30, fit);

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
const Headline: React.FC<{ children: React.ReactNode; size?: number; color?: string }> = ({ children, size = 52, color = COLORS.ivory }) => (
  <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: size, lineHeight: 1.03, letterSpacing: 2, color, textShadow: "0 3px 14px rgba(0,0,0,0.8)" }}>{children}</div>
);
const Sub: React.FC<{ children: React.ReactNode; size?: number; color?: string }> = ({ children, size = 25, color = "rgba(244,238,226,0.8)" }) => (
  <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: size, letterSpacing: 1.1, color, marginTop: 10, lineHeight: 1.3 }}>{children}</div>
);

// ------------------------------------------------------------------------------------------------ code panel
const CODE_FONT_SIZE = 104;
const CODE_TRACK = 16;
const CODE_LINE_H = 120;
/** Approximate rendered width of the longest line (13 monospace glyphs at 0.6em + tracking). */
const CODE_BLOCK_W = 13 * CODE_FONT_SIZE * 0.6 + 12 * CODE_TRACK;
const CENTER_LEFT = Math.round((1920 - CODE_BLOCK_W) / 2);
const SIDE_LEFT = 150;

const MS: Record<number, number[]> = { 0: [], 1: [0], 2: [4], 3: [0], 4: [6, 10] };

const CodeLine: React.FC<{
  text: string;
  index: number;
  reveal: number;
  strikeK: number;
  strikeEmph: number;
  mK: number;
  mPulse: number;
}> = ({ text, index, reveal, strikeK, strikeEmph, mK, mPulse }) => {
  const mPos = MS[index] ?? [];
  const struck = index === STRIKE_LINE_INDEX;
  return (
    <div style={{ height: CODE_LINE_H, display: "flex", alignItems: "center", opacity: reveal > 0.001 ? 1 : 0, clipPath: `inset(-24px ${Math.round((1 - reveal) * 100)}% -24px -24px)` }}>
      <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap", ...TYPEWRITER, fontSize: CODE_FONT_SIZE, lineHeight: 1, letterSpacing: CODE_TRACK, color: "#f1ecff", textShadow: "0 0 22px rgba(150,140,255,0.55), 0 0 3px rgba(255,255,255,0.55)" }}>
        {text.split("").map((ch, i) => {
          const isM = ch === "M" && mPos.includes(i);
          if (!isM) return <span key={i}>{ch}</span>;
          const glow = 0.5 + 0.5 * mPulse;
          return (
            <span
              key={i}
              style={{
                position: "relative",
                color: mK > 0.001 ? `rgb(${Math.round(mix(241, 255, mK))}, ${Math.round(mix(236, 196, mK))}, ${Math.round(mix(255, 110, mK))})` : undefined,
                background: mK > 0.001 ? `rgba(255,150,50,${(0.14 + 0.1 * glow) * mK})` : undefined,
                boxShadow: mK > 0.001 ? `0 0 0 3px rgba(255,150,50,${(0.1 + 0.1 * glow) * mK}), 0 0 34px rgba(255,150,60,${(0.3 + 0.2 * glow) * mK})` : undefined,
                borderRadius: 6,
              }}
            >
              {ch}
            </span>
          );
        })}
        {struck && strikeK > 0.001 ? (
          <span
            style={{
              position: "absolute",
              left: -16,
              top: "49%",
              height: 8,
              width: `calc(${Math.round(strikeK * 100)}% + ${Math.round(strikeK * 24)}px)`,
              marginTop: -4,
              borderRadius: 4,
              transform: "rotate(-1.6deg)",
              transformOrigin: "left center",
              background: strikeEmph > 0.001 ? `linear-gradient(90deg, ${COLORS.redHi}, ${COLORS.amberHot})` : "linear-gradient(90deg, #f4eee2, #ffd590)",
              boxShadow: strikeEmph > 0.001 ? `0 0 ${18 + 26 * strikeEmph}px rgba(255,120,60,${0.55 + 0.35 * strikeEmph})` : "0 0 14px rgba(255,213,144,0.55)",
              opacity: 0.96,
              pointerEvents: "none",
            }}
          />
        ) : null}
      </span>
    </div>
  );
};

const AnnoChip: React.FC<{ k: number; kicker: string; title: string; sub?: string; accent?: string; children?: React.ReactNode }> = ({ k, kicker, title, sub, accent = COLORS.amber, children }) => {
  if (k <= 0.001) return null;
  return (
    <div
      style={{
        opacity: k,
        transform: `translateX(${mix(26, 0, k)}px)`,
        padding: "12px 18px 13px",
        background: "linear-gradient(180deg, rgba(9,8,26,0.82) 0%, rgba(6,6,18,0.9) 100%)",
        border: "1px solid rgba(170,160,255,0.22)",
        borderLeft: `4px solid ${accent}`,
        boxShadow: "0 12px 34px rgba(0,0,0,0.5)",
      }}
    >
      <div style={{ ...TYPEWRITER, fontSize: 16, letterSpacing: 2.4, color: accent, marginBottom: 4 }}>{kicker}</div>
      <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 31, lineHeight: 1.02, letterSpacing: 1.6, color: COLORS.ivory }}>{title}</div>
      {sub ? <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: 20, letterSpacing: 0.8, color: "rgba(244,238,226,0.78)", marginTop: 4, lineHeight: 1.25 }}>{sub}</div> : null}
      {children}
    </div>
  );
};

const CodePanel: React.FC<{ f: number; hold: { from: number; voiceEnd: number; to: number }; uvTo: number; uvVoiceEnd: number; seg27From: number }> = ({ f, hold, uvTo, uvVoiceEnd, seg27From }) => {
  const panelIn = hold.from - 50;
  const panelOut = uvTo - 8;
  if (f < panelIn || f >= uvTo) return null;
  const baseK = smoothRamp(f, panelIn, hold.from - 36) * (1 - smoothRamp(f, panelOut, uvTo));
  // the five lines are written between hold.from-40 and hold.from, then stay perfectly static through the 4.0 s silence
  const lineStart = hold.from - 40;
  const STAGGER = 7;
  const WRITE = 12;
  const reveals = CODE_LINES.map((_, i) => smoothRamp(f, lineStart + i * STAGGER, lineStart + i * STAGGER + WRITE));
  const strikeK = smoothRamp(f, lineStart + 2 * STAGGER + WRITE - 2, lineStart + 2 * STAGGER + WRITE + 8);

  // seg_27 annotations, spread over the narration of seg_27
  const vs = seg27From;
  const vd = Math.max(1, uvVoiceEnd - vs);
  const t = (frac: number) => vs + frac * vd;
  const aM = smoothRamp(f, t(0.15), t(0.15) + 14);
  const aStrike = smoothRamp(f, t(0.225), t(0.225) + 14);
  const aInit = smoothRamp(f, t(0.275), t(0.275) + 14);
  const aDec = smoothRamp(f, t(0.53), t(0.53) + 14);
  const aShort = smoothRamp(f, t(0.72), t(0.72) + 14);
  const strikeEmph = aStrike > 0.001 ? (0.55 + 0.45 * (0.5 - 0.5 * Math.cos(((f - t(0.225)) / 46) * Math.PI * 2))) * aStrike : 0;
  const mPulse = 0.5 - 0.5 * Math.cos(((f - t(0.15)) / 52) * Math.PI * 2);
  // at the start of seg_27 the block glides left to make room for the annotation column
  const shiftK = smoothRamp(f, seg27From - 4, seg27From + 24);
  const left = mix(CENTER_LEFT, SIDE_LEFT, shiftK);

  return (
    <AbsoluteFill style={{ opacity: baseK, pointerEvents: "none" }}>
      {/* deep violet UV field */}
      <AbsoluteFill style={{ background: "radial-gradient(1250px 780px at 46% 46%, rgba(92,86,222,0.44) 0%, rgba(44,38,128,0.34) 36%, rgba(9,8,24,0) 72%), linear-gradient(180deg, #090817 0%, #0b0a1f 52%, #05050d 100%)" }} />
      {/* the back cover board */}
      <div
        style={{
          position: "absolute",
          left: 92,
          top: 150,
          width: 1736,
          height: 800,
          background: "linear-gradient(155deg, rgba(44,36,104,0.62) 0%, rgba(26,20,68,0.78) 46%, rgba(14,11,38,0.9) 100%)",
          border: "1px solid rgba(170,160,255,0.26)",
          boxShadow: "inset 0 0 130px rgba(4,3,14,0.82), 0 30px 100px rgba(0,0,0,0.6)",
          overflow: "hidden",
        }}
      >
        {/* cloth grain + faint corner wear */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.022) 0 2px, rgba(0,0,0,0) 2px 7px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.06) 0 2px, rgba(0,0,0,0) 2px 9px)", opacity: 0.9 }} />
        <div style={{ position: "absolute", inset: 18, border: "2px solid rgba(190,170,110,0.34)", boxShadow: "inset 0 0 0 5px rgba(10,8,28,0.4), inset 0 0 0 6px rgba(190,170,110,0.16)" }} />
        <div style={{ position: "absolute", left: 40, top: 28, ...TYPEWRITER, fontSize: 19, letterSpacing: 3.2, color: "rgba(196,190,255,0.72)" }}>CONTRAPORTADA · THE RUBAIYAT OF OMAR KHAYYAM</div>
        <div style={{ position: "absolute", right: 40, top: 28, ...TYPEWRITER, fontSize: 19, letterSpacing: 3.2, color: "rgba(196,190,255,0.72)" }}>LUZ ULTRAVIOLETA · 1949</div>
        <div style={{ position: "absolute", left: 40, bottom: 24, ...TYPEWRITER, fontSize: 18, letterSpacing: 3, color: "rgba(196,190,255,0.52)" }}>EVIDENCIA 03-B · EXPEDIENTE SOMERTON</div>
        <div style={{ position: "absolute", right: 40, bottom: 24, ...TYPEWRITER, fontSize: 18, letterSpacing: 3, color: "rgba(196,190,255,0.52)" }}>MARCAS DE LÁPIZ · 5 LÍNEAS</div>
        {/* UV hot spot behind the writing */}
        <div style={{ position: "absolute", left: 40, top: 20, width: 1150, height: 720, background: "radial-gradient(closest-side, rgba(140,130,255,0.24), rgba(90,84,220,0.08) 55%, rgba(0,0,0,0) 78%)" }} />
      </div>

      {/* the five lines (exact text, never altered) */}
      <div style={{ position: "absolute", left, top: 236, width: CODE_BLOCK_W + 80 }}>
        {CODE_LINES.map((line, i) => (
          <CodeLine key={line} text={line} index={i} reveal={reveals[i]} strikeK={strikeK} strikeEmph={strikeEmph} mK={aM} mPulse={mPulse} />
        ))}
      </div>

      {/* seg_27 annotation column */}
      <div style={{ position: "absolute", left: 1236, top: 246, width: 560, display: "flex", flexDirection: "column", gap: 14 }}>
        <AnnoChip k={aM} kicker="PATRÓN · LA LETRA M" title="SE REPITE CINCO VECES" sub="En cuatro de las cinco líneas.">
          <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
            {["M", "M", "M", "M", "M"].map((c, i) => (
              <span key={i} style={{ width: 46, height: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", ...TYPEWRITER, fontSize: 30, color: COLORS.amberHot, border: "1px solid rgba(255,170,80,0.55)", background: "rgba(255,150,50,0.12)", boxShadow: `0 0 ${10 + 10 * mPulse}px rgba(255,150,60,0.25)` }}>
                {c}
              </span>
            ))}
          </div>
        </AnnoChip>
        <AnnoChip k={aStrike} kicker="LÍNEA TACHADA" title="MLIAOI" sub="Alguien la cruzó con una raya horizontal." accent={COLORS.redHi} />
        <AnnoChip k={aInit} kicker="HIPÓTESIS · INICIALES" title="¿INICIALES DE PALABRAS?" sub="La estructura lo sugiere… pero no forma frase alguna." accent={COLORS.uvHi} />
        <AnnoChip k={aDec} kicker="CRIPTÓGRAFOS · MILITARES · AFICIONADOS" title="MÁS DE 7 DÉCADAS" sub="Estudiándola sin una solución que convenza a todos." />
        <AnnoChip k={aShort} kicker="EL PROBLEMA" title="DEMASIADO CORTO" sub="Insuficiente para una certeza estadística." accent={COLORS.uvHi} />
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ chapter overlays
const Ch3Overlays: React.FC<{ wins: Wins }> = ({ wins }) => {
  const f = useCurrentFrame();
  const w = wins;
  const hold = useMemo(() => codeHoldWindow(CH), []);
  const fitEnd = w.fit.from + 0.6 * (w.fit.voiceEnd - w.fit.from);
  const coincideK = envelope(f, fitEnd - 4, w.fit.to + 2, 10, 12);

  return (
    <>
      {/* seg_20 — the hidden watch pocket */}
      <FadeTag frame={f} from={w.pocket.from + 26} to={w.pocket.to - 8} style={{ position: "absolute", left: 74, top: 172 }}>
        <Tag kicker="JUNIO DE 1949 · SEIS MESES DESPUÉS" text="REVISAN LAS COSTURAS DEL PANTALÓN" size={36} />
      </FadeTag>
      <FadeTag frame={f} from={w.pocket.from + 300} to={w.pocket.to - 6} fade={14} style={{ position: "absolute", right: 74, top: 214, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 22, letterSpacing: 2.8, color: COLORS.amber, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>PRETINA · BOLSILLO OCULTO</div>
        <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 40, letterSpacing: 2, color: COLORS.ivory, textShadow: "0 3px 14px rgba(0,0,0,0.95)", marginTop: 4 }}>PENSADO PARA UN RELOJ ANTIGUO</div>
        <div style={{ ...TYPEWRITER, fontSize: 21, letterSpacing: 2, color: "rgba(244,238,226,0.75)", marginTop: 6 }}>DIMINUTO · CASI INVISIBLE</div>
      </FadeTag>

      {/* seg_21 — Tamám Shud slip under the magnifier */}
      <FadeTag frame={f} from={w.slip.from + 6} to={w.slip.to - 3} style={{ position: "absolute", left: 74, top: 172, width: 560 }}>
        <Card>
          <Kicker>DENTRO · PAPEL ENROLLADO</Kicker>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <Headline size={52} color={COLORS.amberHot}>TAMÁM SHUD</Headline>
            <div style={{ direction: "rtl", fontFamily: "Tahoma, 'DejaVu Sans', Arial, sans-serif", fontWeight: 700, fontSize: 44, color: COLORS.ivory }}>تمام شد</div>
          </div>
          <Sub size={24}>Dos palabras en persa: «Se acabó».</Sub>
        </Card>
      </FadeTag>

      {/* seg_22 — the Rubaiyat identified */}
      <FadeTag frame={f} from={w.book.from + 26} to={w.book.to - 8} style={{ position: "absolute", left: 74, top: 172, width: 600 }}>
        <Card>
          <Kicker>LOS BIBLIOTECARIOS LO IDENTIFICAN</Kicker>
          <Headline size={50} color={COLORS.amberHot}>RUBAIYAT · OMAR KHAYYAM</Headline>
          <Sub size={25}>Colección de poemas del siglo XI sobre la fugacidad de la existencia.</Sub>
          <div style={{ marginTop: 10 }}>
            <TypeRow k="TEMA" v="el final inevitable de la vida" size={21} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_23 — mutilated copy */}
      <FadeTag frame={f} from={w.torn.from + 60} to={w.torn.to - 8} style={{ position: "absolute", left: 74, top: 172, width: 560 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>EJEMPLAR MUTILADO</Kicker>
          <Headline size={50}>LE ARRANCARON LA PÁGINA</Headline>
          <Sub size={25}>La policía lanza un llamado público para encontrar el libro.</Sub>
        </Card>
      </FadeTag>

      {/* seg_24 — Glenelg convertible */}
      <FadeTag frame={f} from={w.car.from + 130} to={w.car.to - 8} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card>
          <Kicker>GLENELG · AUSTRALIA DEL SUR</Kicker>
          <Headline size={50}>UN LIBRO EN UN DESCAPOTABLE</Headline>
          <Sub size={25}>Estacionado a poca distancia de la playa. Nadie lo reclamó.</Sub>
        </Card>
      </FadeTag>

      {/* seg_25 — the fragment fits */}
      <FadeTag frame={f} from={w.fit.from + 14} to={w.fit.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 600 }}>
        <Card>
          <Kicker>LA ÚLTIMA PÁGINA</Kicker>
          <Headline size={46}>FALTA UN FRAGMENTO EN LA ESQUINA</Headline>
        </Card>
      </FadeTag>
      {coincideK > 0.001 ? (
        <div style={{ position: "absolute", left: 70, top: 380, opacity: coincideK, transform: `scale(${mix(1.12, 1, coincideK)})`, transformOrigin: "left center" }}>
          <div style={{ ...TYPEWRITER, fontSize: 24, letterSpacing: 5, color: COLORS.amber, marginBottom: 6 }}>EL TROZO ENCAJA</div>
          <div style={{ fontFamily: FONT_BLACK, fontSize: 112, lineHeight: 0.95, color: COLORS.ivory, textShadow: "0 8px 38px rgba(0,0,0,0.92), 0 0 64px rgba(255,170,80,0.25)" }}>COINCIDE</div>
          <div style={{ width: 240, height: 4, background: COLORS.redHi, marginTop: 16 }} />
        </div>
      ) : null}

      {/* seg_26 (before the code takes over) — UV inspection of the back cover */}
      <FadeTag frame={f} from={w.uv.from + 18} to={hold.from - 60} style={{ position: "absolute", left: 74, top: 172 }}>
        <Tag kicker="CONTRAPORTADA · A CONTRALUZ" text="MARCAS DE LÁPIZ CASI BORRADAS" size={36} />
      </FadeTag>
      <FadeTag frame={f} from={w.uv.from + 40} to={hold.from - 60} style={{ position: "absolute", right: 74, top: 180 }}>
        <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 3, color: "rgba(190,184,255,0.78)", textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>UV · 365 nm · CONTRASTE FORZADO</div>
      </FadeTag>

      {/* seg_26 tail + seg_27 — opaque evidence panel with the five exact lines */}
      <CodePanel f={f} hold={hold} uvTo={w.uv.to} uvVoiceEnd={w.uv.voiceEnd} seg27From={hold.to} />

      {/* seg_28 — pencil phone number (no digits are invented) */}
      <FadeTag frame={f} from={w.phone.from + 14} to={w.phone.to - 30} style={{ position: "absolute", left: 74, top: 172, width: 580 }}>
        <Card accent={COLORS.amberHot}>
          <Kicker>JUNTO A LAS LETRAS ILEGIBLES</Kicker>
          <Headline size={54} color={COLORS.amberHot}>NÚMERO DE TELÉFONO</Headline>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(255,180,92,0.75), rgba(255,180,92,0))", margin: "12px 0 10px" }} />
          <Sub size={25}>Escrito a lápiz en la contraportada.</Sub>
          <Sub size={25} color={COLORS.ivory}>Esta vez no hace falta descifrar nada.</Sub>
        </Card>
      </FadeTag>
      <FadeTag frame={f} from={w.phone.from + 30} to={w.phone.to - 30} style={{ position: "absolute", right: 74, top: 182, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 3, color: "rgba(244,238,226,0.72)", textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>LÁPIZ SOBRE CUBIERTA DE CUERO</div>
      </FadeTag>
    </>
  );
};

export const Ch3BookCode: React.FC = () => {
  const ready = useSomertonFonts();
  const f = useCurrentFrame();
  const wins = useMemo(() => windows(CH), []);
  let shot: Ch3Shot = "pocket";
  for (const k of ORDER) if (f >= wins[k].from) shot = k;
  const fitStart = wins.fit.from + 0.28 * (wins.fit.voiceEnd - wins.fit.from);
  const fitEnd = wins.fit.from + 0.6 * (wins.fit.voiceEnd - wins.fit.from);
  const fitK = smoothRamp(f, fitStart, fitEnd);
  // hide the header while the opaque code panel owns the screen
  const hold = useMemo(() => codeHoldWindow(CH), []);
  const headerO = 1 - smoothRamp(f, hold.from - 52, hold.from - 36) * (1 - smoothRamp(f, wins.uv.to - 8, wins.uv.to));
  return (
    <ChapterFrame
      chapter={CH}
      ready={ready}
      headerOpacity={headerO}
      fadeInFrames={14}
      fadeOutFrames={30}
      holdBlackFrames={34}
      midroll="Mid-roll #1"
    >
      {ready ? (
        <SomertonCanvas fov={36} far={260}>
          <Inner shot={shot} fit={fitK} />
        </SomertonCanvas>
      ) : null}
      <Ch3Overlays wins={wins} />
    </ChapterFrame>
  );
};
