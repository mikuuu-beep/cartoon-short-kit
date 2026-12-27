// Chapter 1 — "El gancho" (0:00–~0:50). Five sustained shots (5–8 s cameras, slow push-ins / lateral pan):
//   1. beach_wide   seg_01  dawn beach, reclining silhouette against the seawall, cigarette ember, magnifier
//   2. beach_pan    seg_02  lateral truck along the shore while the sky warms toward sunrise
//   3. beach_close  seg_03  close on the sleeping-looking silhouette
//   4. paper       seg_04-05  amber desk insert: the Persian paper "تمام شد / TAMÁM SHUD", magnifier, «Se acabó»
//   5. title_card   seg_06  wide silhouette + 2.0 s title hold "TAMÁM SHUD"
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ChapterFrame, FadeTag, GRADE_NOIR, SomertonCanvas, SomertonPost } from "./stage";
import { CHAPTER_BY_ID, evalCamMove, progress, ramp, smooth, spanWindow, type CamMove, type Chapter } from "./story";
import { COLORS, FONT_BLACK, FONT_TITLE, TYPEWRITER } from "./theme";
import { useSomertonFonts } from "./fonts";
import { buildCh1World, updateCh1World } from "./worldCh1";
import { disposeObject } from "./kit";

const CH = CHAPTER_BY_ID.ch1;

function shotWindows(ch: Chapter) {
  return {
    wide: spanWindow(ch, "seg_01"),
    pan: spanWindow(ch, "seg_02"),
    close: spanWindow(ch, "seg_03"),
    paper: spanWindow(ch, "seg_04", "seg_05"),
    title: spanWindow(ch, "seg_06"),
  };
}

type Win = ReturnType<typeof shotWindows>;
type ShotKey = keyof Win;

const MOVES: Record<ShotKey, CamMove> = {
  wide: { from: [7.8, 2.55, 9.8], to: [5.0, 1.85, 7.1], lookFrom: [-0.1, 1.05, -1.15], lookTo: [-0.55, 0.98, -1.2], fovFrom: 34, fovTo: 32, arc: [0.35, 0.05, 0.0] },
  pan: { from: [9.4, 1.8, 6.0], to: [0.9, 1.55, 6.6], lookFrom: [3.1, 1.25, -2.2], lookTo: [-0.5, 1.0, -1.3], fovFrom: 33, fovTo: 32, ease: 0 },
  close: { from: [1.75, 1.55, 2.4], to: [0.52, 1.28, 1.52], lookFrom: [-0.85, 1.05, -1.0], lookTo: [-0.98, 1.1, -1.05], fovFrom: 31, fovTo: 28.5 },
  paper: { from: [1.35, 3.2, 3.0], to: [1.3, 2.78, 2.55], lookFrom: [1.02, 1.0, 0.3], lookTo: [0.98, 1.0, 0.32], fovFrom: 34, fovTo: 31.5 },
  title: { from: [11.2, 3.25, 12.0], to: [9.0, 2.72, 10.2], lookFrom: [-0.45, 1.45, -1.35], lookTo: [-0.7, 1.35, -1.35], fovFrom: 33, fovTo: 32 },
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => buildCh1World(), []);
  const wins = useMemo(() => shotWindows(CH), []);
  const fogs = useMemo(() => ({ beach: new THREE.FogExp2("#0a1626", 0.016), paper: new THREE.FogExp2("#060a12", 0.05) }), []);
  useEffect(() => () => disposeObject(world.root), [world]);

  let key: ShotKey = "wide";
  if (f >= wins.title.from) key = "title";
  else if (f >= wins.paper.from) key = "paper";
  else if (f >= wins.close.from) key = "close";
  else if (f >= wins.pan.from) key = "pan";

  const win = wins[key];
  const u = progress(f, win.from, win.to);
  const c = evalCamMove(MOVES[key], u);
  cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
  cam.lookAt(c.look[0], c.look[1], c.look[2]);
  cam.fov = c.fov;
  cam.updateProjectionMatrix();

  const isPaper = key === "paper";
  world.beach.visible = !isPaper;
  world.paper.visible = isPaper;
  scene.fog = isPaper ? fogs.paper : fogs.beach;
  scene.background = new THREE.Color(isPaper ? "#050810" : "#040912");

  // dawn progresses across seg_01 -> seg_02, stays warm for the close-up and the title
  const dawn = smooth(ramp(f, wins.wide.from + 24, wins.pan.to - 6));
  updateCh1World(world, f / 30, dawn);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      <SomertonPost grade={GRADE_NOIR} seed={f} grain={0.02} />
    </>
  );
};

const Ch1Overlays: React.FC<{ wins: Win }> = ({ wins }) => {
  const f = useCurrentFrame();
  const dateFrom = wins.wide.from + 22;
  const dateTo = wins.pan.from + Math.round((wins.pan.to - wins.pan.from) * 0.72);
  const quoteFrom = spanWindow(CH, "seg_05").from + 2;
  const quoteTo = wins.paper.to - 2;
  const persianFrom = wins.paper.from + 34;
  const persianTo = quoteFrom - 10;
  const titleFrom = wins.title.voiceEnd - 6;
  const titleTo = wins.title.to + 4;
  const titleK = Math.min(1, Math.max(0, (f - titleFrom) / 12)) * Math.min(1, Math.max(0, (titleTo - f) / 10));
  if (titleK <= 0.001 && f < dateFrom) return null;

  return (
    <>
      {/* archival date + location under the chapter header */}
      <FadeTag
        frame={f}
        from={dateFrom}
        to={dateTo}
        style={{ position: "absolute", left: 74, top: 168, display: "flex", flexDirection: "column", gap: 4 }}
      >
        <div style={{ ...TYPEWRITER, fontSize: 28, letterSpacing: 2.6, color: COLORS.amberHot, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>1 DE DICIEMBRE DE 1948</div>
        <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 34, letterSpacing: 2.6, color: COLORS.ivory, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>PLAYA DE SOMERTON, AUSTRALIA</div>
      </FadeTag>

      {/* seg_04: Persian paper card (right side; the 3D paper sits left of frame) */}
      <FadeTag frame={f} from={persianFrom} to={persianTo} fade={16} style={{ position: "absolute", left: 1150, top: 250, width: 700 }}>
        <div style={{ padding: "26px 34px 28px", background: "linear-gradient(180deg, rgba(6,10,17,0.86) 0%, rgba(4,7,12,0.92) 100%)", border: "1px solid rgba(233,224,204,0.18)", borderLeft: `5px solid ${COLORS.amber}`, boxShadow: "0 24px 70px rgba(0,0,0,0.55)" }}>
          <div style={{ ...TYPEWRITER, fontSize: 21, letterSpacing: 3.2, color: COLORS.amber }}>BOLSILLO OCULTO · PAPEL ENROLLADO</div>
          <div style={{ direction: "rtl", fontFamily: "Tahoma, 'DejaVu Sans', Arial, sans-serif", fontWeight: 700, fontSize: 94, lineHeight: 1.25, color: COLORS.ivory, marginTop: 14, textShadow: "0 4px 20px rgba(0,0,0,0.8)" }}>
            تمام شد
          </div>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(255,180,92,0.85), rgba(255,180,92,0))", margin: "10px 0 14px" }} />
          <div style={{ ...TYPEWRITER, fontSize: 44, letterSpacing: 5, color: COLORS.amberHot }}>TAMÁM SHUD</div>
          <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 32, letterSpacing: 2, color: "rgba(244,238,226,0.82)", marginTop: 8 }}>Dos palabras en persa: «Se acabó»</div>
        </div>
      </FadeTag>

      {/* seg_05: «Se acabó» replaces the caption */}
      {f >= quoteFrom && f < quoteTo ? (
        <div style={{ position: "absolute", left: 1110, top: 420, width: 740, textAlign: "center", opacity: Math.min(1, (f - quoteFrom) / 10) * Math.min(1, (quoteTo - f) / 12) }}>
          <div style={{ fontFamily: FONT_BLACK, fontSize: 112, lineHeight: 1, letterSpacing: -1, color: COLORS.ivory, textShadow: "0 6px 30px rgba(0,0,0,0.9), 0 0 60px rgba(255,180,92,0.25)" }}>«Se acabó»</div>
          <div style={{ ...TYPEWRITER, fontSize: 24, letterSpacing: 5, color: COLORS.amber, marginTop: 22 }}>TAMÁM SHUD · FIN DE LA FRASE</div>
        </div>
      ) : null}

      {/* seg_06 tail: 2.0 s title hold */}
      {titleK > 0.001 ? (
        <div style={{ position: "absolute", inset: 0, opacity: titleK }}>
          <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 72% 62% at 50% 48%, rgba(3,6,11,0.62) 0%, rgba(3,6,11,0.86) 62%, rgba(3,6,11,0.94) 100%)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ ...TYPEWRITER, fontSize: 26, letterSpacing: 8, color: COLORS.amber, marginBottom: 22 }}>EXPEDIENTE SOMERTON · 1948</div>
            <div style={{ fontFamily: FONT_BLACK, fontSize: 164, lineHeight: 0.96, letterSpacing: 4, color: COLORS.ivory, textShadow: "0 10px 50px rgba(0,0,0,0.9), 0 0 80px rgba(255,180,92,0.22)" }}>TAMÁM SHUD</div>
            <div style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 26 }}>
              <div style={{ width: 160, height: 3, background: COLORS.redHi }} />
              <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 46, letterSpacing: 7, color: COLORS.amberHot }}>EL CASO DEL HOMBRE DE SOMERTON</div>
              <div style={{ width: 160, height: 3, background: COLORS.redHi }} />
            </div>
            <div style={{ ...TYPEWRITER, fontSize: 24, letterSpacing: 3.4, color: "rgba(244,238,226,0.72)", marginTop: 26 }}>1 DE DICIEMBRE DE 1948 · PLAYA DE SOMERTON, AUSTRALIA</div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export const Ch1Hook: React.FC = () => {
  const ready = useSomertonFonts();
  const f = useCurrentFrame();
  const wins = useMemo(() => shotWindows(CH), []);
  const titleFrom = wins.title.voiceEnd - 6;
  return (
    <ChapterFrame chapter={CH} ready={ready} header={f < titleFrom} skipSubtitleSegments={["seg_05"]} fadeInFrames={20} fadeOutFrames={24}>
      {ready ? (
        <SomertonCanvas fov={34} far={260}>
          <Inner />
        </SomertonCanvas>
      ) : null}
      <Ch1Overlays wins={wins} />
    </ChapterFrame>
  );
};
