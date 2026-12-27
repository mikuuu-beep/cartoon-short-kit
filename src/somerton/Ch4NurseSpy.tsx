// Chapter 4 — "La enfermera y el espía" (4:33–6:34). Seven shots across five sets:
//   map (overhead table: beach <-> Jessica Thomson house, red line "400 METROS"),
//   bust (plaster bust, penumbra, subtle heartbeat), boxall (intact Rubaiyat on the shelf),
//   board (investigation board with red threads, SA map, Cold War silhouette),
//   grave (unnamed grave with fresh flowers) + MID-ROLL #2 at the end.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { ChapterFrame, FadeTag, GRADE_NOIR, SomertonCanvas, SomertonPost, TypeRow } from "./stage";
import {
  CHAPTER_BY_ID,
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
import { CH4_OFFSETS, applyCh4State, buildCh4World, type Ch4Shot } from "./worldCh4";
import { disposeObject } from "./kit";

const CH = CHAPTER_BY_ID.ch4;

function windows(ch: Chapter) {
  return {
    map: spanWindow(ch, "seg_30", "seg_31"),
    bust: spanWindow(ch, "seg_32"),
    heartbeat: spanWindow(ch, "seg_33"),
    back: spanWindow(ch, "seg_34"),
    boxall: spanWindow(ch, "seg_35"),
    board: spanWindow(ch, "seg_36", "seg_37"),
    boardColdWar: spanWindow(ch, "seg_38", "seg_41"),
    grave: spanWindow(ch, "seg_42"),
  } satisfies Record<Ch4Shot, ReturnType<typeof spanWindow>>;
}
type Wins = ReturnType<typeof windows>;
const ORDER: Ch4Shot[] = ["map", "bust", "heartbeat", "back", "boxall", "board", "boardColdWar", "grave"];

const MOVES: Record<Ch4Shot, CamMove> = {
  map: { from: [3.4, 2.6, 6.2], to: [0.6, 1.85, 4.0], lookFrom: [-0.15, 1.02, -0.4], lookTo: [0.05, 1.0, -0.35], fovFrom: 37, fovTo: 33 },
  bust: { from: [0.7, 1.85, 1.5], to: [0.2, 1.35, 0.9], lookFrom: [-0.05, 1.0, -0.1], lookTo: [0.0, 1.02, -0.1], fovFrom: 38, fovTo: 34 },
  heartbeat: { from: [0.55, 1.7, 1.2], to: [0.15, 1.28, 0.62], lookFrom: [-0.05, 0.95, -0.12], lookTo: [0.0, 0.97, -0.14], fovFrom: 38, fovTo: 32 },
  back: { from: [1.5, 1.9, 1.5], to: [1.3, 1.4, 0.9], lookFrom: [0.05, 1.02, -0.18], lookTo: [0.05, 1.02, -0.18], fovFrom: 37, fovTo: 33 },
  boxall: { from: [1.6, 2.2, 1.9], to: [1.0, 1.55, 1.05], lookFrom: [0.55, 1.0, 0.05], lookTo: [0.5, 1.0, 0.0], fovFrom: 38, fovTo: 33 },
  board: { from: [3.2, 2.5, 5.2], to: [0.9, 1.7, 3.3], lookFrom: [-0.2, 1.05, -1.5], lookTo: [-0.1, 1.0, -1.2], fovFrom: 37, fovTo: 32 },
  boardColdWar: { from: [3.6, 2.5, 5.4], to: [1.3, 1.75, 3.1], lookFrom: [0.35, 1.05, -1.5], lookTo: [0.55, 1.05, -1.2], fovFrom: 37, fovTo: 32 },
  grave: { from: [2.6, 2.1, 4.4], to: [0.4, 1.5, 2.2], lookFrom: [0.0, 1.1, -1.6], lookTo: [-0.05, 1.05, -1.4], fovFrom: 37, fovTo: 32 },
};
const OFFSET_X: Record<Ch4Shot, number> = {
  map: CH4_OFFSETS.map,
  bust: CH4_OFFSETS.bust,
  heartbeat: CH4_OFFSETS.bust,
  back: CH4_OFFSETS.bust,
  boxall: CH4_OFFSETS.boxall,
  board: CH4_OFFSETS.board,
  boardColdWar: CH4_OFFSETS.board,
  grave: CH4_OFFSETS.grave,
};

const Inner: React.FC<{ shot: Ch4Shot }> = ({ shot }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const world = useMemo(() => buildCh4World(), []);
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

  const isOutside = shot === "grave";
  scene.fog = isOutside ? fogs.outside : fogs.room;
  scene.background = new THREE.Color(isOutside ? "#050a13" : "#04060b");
  applyCh4State(world, shot, f / 30);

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

// ------------------------------------------------------------------------------------------------ chapter overlays
const Ch4Overlays: React.FC<{ wins: Wins }> = ({ wins }) => {
  const f = useCurrentFrame();
  const w = wins;
  const heartbeatPulse = 0.6 + 0.4 * (0.5 - 0.5 * Math.cos((f / 30) * Math.PI * 2 / 1.6));
  const mapLineK = envelope(f, w.map.from + 10, w.map.to - 2, 14, 16);

  return (
    <>
      {/* seg_30 — map table, red line 400 metros */}
      <FadeTag frame={f} from={w.map.from + 20} to={w.map.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card>
          <Kicker>EL NÚMERO PERTENECE A</Kicker>
          <Headline size={48} color={COLORS.amberHot}>JESSICA THOMSON · 27 AÑOS</Headline>
          <Sub size={24}>Vive a unos 400 metros del punto exacto donde apareció el cuerpo.</Sub>
        </Card>
      </FadeTag>
      {mapLineK > 0.001 ? (
        <div style={{ position: "absolute", left: 70, top: 420, width: 700, opacity: mapLineK, transform: `translateX(${mix(30, 0, mapLineK)}px)` }}>
          <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 5, color: COLORS.redHi, marginBottom: 6 }}>LÍNEA ROJA · 400 METROS</div>
          <div style={{ fontFamily: FONT_BLACK, fontSize: 96, lineHeight: 0.95, color: COLORS.ivory, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>400 m</div>
          <div style={{ width: 220, height: 4, background: COLORS.redHi, marginTop: 14 }} />
          <div style={{ fontFamily: FONT_NARROW, fontWeight: 700, fontSize: 21, color: "rgba(244,238,226,0.75)", marginTop: 6, lineHeight: 1.3 }}>Playa de Somerton → domicilio de la enfermera</div>
        </div>
      ) : null}


      {/* seg_31 — house marker */}
      <FadeTag frame={f} from={w.map.from + (w.map.to - w.map.from) * 0.55} to={w.map.to - 4} style={{ position: "absolute", right: 74, top: 190, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 3, color: COLORS.uvHi, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>MARCADOR · DOMICILIO</div>
        <div style={{ fontFamily: FONT_TITLE, fontWeight: 800, fontSize: 40, letterSpacing: 2, color: COLORS.ivory, textShadow: "0 3px 14px rgba(0,0,0,0.95)", marginTop: 4 }}>JESSICA THOMSON</div>
        <div style={{ ...TYPEWRITER, fontSize: 21, letterSpacing: 2, color: "rgba(244,238,226,0.75)", marginTop: 6 }}>Enfermera · 27 años · Glenelg</div>
      </FadeTag>

      {/* seg_32 — bust reveal */}
      <FadeTag frame={f} from={w.bust.from + 16} to={w.bust.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 560 }}>
        <Card>
          <Kicker>BUSTO DE YESO · MOLDEADO SOBRE EL ROSTRO</Kicker>
          <Headline size={48}>LA LLEVAN A VERLO</Headline>
          <Sub size={24}>Los detectives necesitan comprobar si realmente dice la verdad.</Sub>
        </Card>
      </FadeTag>

      {/* seg_33 — heartbeat reaction */}
      <FadeTag frame={f} from={w.heartbeat.from + 12} to={w.heartbeat.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>REACCIÓN · DESCONCIERTO</Kicker>
          <Headline size={46} color={COLORS.redHi}>«QUEDÓ COMPLETAMENTE DESCONCERTADA»</Headline>
          <div style={{ height: 2, background: "linear-gradient(90deg, rgba(210,58,46,0.8), rgba(210,58,46,0))", margin: "12px 0 10px" }} />
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 1.4, color: "rgba(244,238,226,0.82)", lineHeight: 1.35, textShadow: "0 2px 8px rgba(0,0,0,0.95)", fontFamily: FONT_NARROW }}>
            Apartó la mirada de inmediato y no quiso volver a mirarlo jamás.
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: COLORS.redHi, boxShadow: `0 0 ${12 + 8 * heartbeatPulse}px ${COLORS.redHi}`, opacity: 0.9 }} />
            <div style={{ ...TYPEWRITER, fontSize: 18, letterSpacing: 2, color: COLORS.leadHi }}>PULSAR · SUBE Y BAJA</div>
          </div>
        </Card>
      </FadeTag>

      {/* seg_34 — back / "No lo conozco" */}
      <FadeTag frame={f} from={w.back.from + 12} to={w.back.to - 4} style={{ position: "absolute", left: 74, top: 172, width: 560 }}>
        <Card accent={COLORS.redHi}>
          <Kicker color={COLORS.redHi}>SU RESPUESTA NO CAMBIÓ</Kicker>
          <Headline size={48} color={COLORS.redHi}>«NO LO CONOZCO»</Headline>
          <Sub size={24}>Y aun así, su respuesta no cambió.</Sub>
        </Card>
      </FadeTag>

      {/* seg_35 — Boxall intact copy */}
      <FadeTag frame={f} from={w.boxall.from + 20} to={w.boxall.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 600 }}>
        <Card accent={COLORS.uv}>
          <Kicker color={COLORS.uvHi}>1945 · ALF BOXALL</Kicker>
          <Headline size={48}>UN EJEMPLAR INTACTO</Headline>
          <Sub size={24}>Jessica le había regalado un Rubaiyat al militar Alf Boxall. Su última página sigue intacta.</Sub>
          <div style={{ marginTop: 8 }}>
            <TypeRow k="ESTADO" v="sin páginas arrancadas" size={20} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_36 — board connect */}
      <FadeTag frame={f} from={w.board.from + 18} to={w.board.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card>
          <Kicker>EL ROMPECABEZAS SE ARMÓ</Kicker>
          <Headline size={46}>LA PLAYA · EL NÚMERO · EL LIBRO</Headline>
          <Sub size={24}>El muerto tiene que ser Alf Boxall.</Sub>
        </Card>
      </FadeTag>
      <FadeTag frame={f} from={w.board.from + 150} to={w.board.to - 4} style={{ position: "absolute", right: 74, top: 190, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 20, letterSpacing: 3, color: COLORS.redHi, textShadow: "0 2px 10px rgba(0,0,0,0.95)" }}>HILOS ROJOS · FOTOS · MAPA</div>
      </FadeTag>

      {/* seg_37 — Boxall alive */}
      <FadeTag frame={f} from={w.boardColdWar.from} to={w.boardColdWar.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 620 }}>
        <Card accent={COLORS.amberHot}>
          <Kicker>EL PROBLEMA</Kicker>
          <Headline size={48} color={COLORS.amberHot}>ALF BOXALL ESTÁ VIVO</Headline>
          <Sub size={24}>Trabaja en un depósito de autobuses en Sídney. Y su copia del Rubaiyat está completa.</Sub>
        </Card>
      </FadeTag>

      {/* seg_38 — Cold War silhouette */}
      <FadeTag frame={f} from={w.boardColdWar.from + 60} to={w.boardColdWar.to - 6} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card accent={COLORS.uv}>
          <Kicker color={COLORS.uvHi}>GUERRA FRÍA · 1948</Kicker>
          <Headline size={46}>¿UN ESPÍA SILENCIADO?</Headline>
          <Sub size={24}>Zona de pruebas militares, mina de uranio, una sustancia casi imposible de rastrear: la digitalis.</Sub>
          <div style={{ marginTop: 8 }}>
            <TypeRow k="CONTEXTO" v="Australia del Sur, finales de 1948" size={20} />
            <TypeRow k="SUSTANCIA" v="digitalis · indetectable entonces" vColor={COLORS.redHi} size={20} />
          </div>
        </Card>
      </FadeTag>

      {/* seg_39–41 — legend / theory cards */}
      <FadeTag frame={f} from={w.boardColdWar.from + 150} to={w.boardColdWar.to - 4} style={{ position: "absolute", left: 74, top: 172, width: 640 }}>
        <Card>
          <Kicker>TEORÍA SEDUCTORA · SIN PRUEBAS</Kicker>
          <Headline size={44}>NACE LA LEYENDA</Headline>
          <Sub size={24}>Es una teoría limpia, cinematográfica. El único problema: la policía no puede probar una sola pieza.</Sub>
          <div style={{ marginTop: 8 }}>
            <TypeRow k="ESTADO" v="sin prueba · sin condena" size={20} />
            <TypeRow k="LEYENDA" v="dominó el caso durante generaciones" size={20} />
          </div>
        </Card>
      </FadeTag>
      <FadeTag frame={f} from={w.boardColdWar.from + 150} to={w.boardColdWar.to - 4} style={{ position: "absolute", right: 74, top: 190, textAlign: "right" }}>
        <div style={{ ...TYPEWRITER, fontSize: 19, letterSpacing: 3, color: "rgba(244,238,226,0.7)", textShadow: "0 2px 10px rgba(0,0,0,0.95)", lineHeight: 1.6 }}>
          <div>SILUETA DE LA GUERRA FRÍA</div>
          <div style={{ marginTop: 8, color: COLORS.amber }}>CASO SIN RESOLVER</div>
        </div>
      </FadeTag>

      {/* seg_42 — grave + flowers, into mid-roll #2 */}
      <FadeTag frame={f} from={w.grave.from + 20} to={w.grave.to - 28} style={{ position: "absolute", left: 74, top: 172, width: 600 }}>
        <Card>
          <Kicker>1949 · TUMBA SIN NOMBRE</Kicker>
          <Headline size={46}>ENTERRAN SIN IDENTIDAD</Headline>
          <Sub size={24}>Años después, alguien anónimo comienza a dejar flores sobre su lápida.</Sub>
          <div style={{ marginTop: 8 }}>
            <TypeRow k="UBICACIÓN" v="Cementerio de Adelaida" size={20} />
            <TypeRow k="TRIBUTO" v="flores anónimas · sin remitente" vColor={COLORS.amberHot} size={20} />
          </div>
        </Card>
      </FadeTag>
    </>
  );
};

export const Ch4NurseSpy: React.FC = () => {
  const ready = useSomertonFonts();
  const f = useCurrentFrame();
  const wins = useMemo(() => windows(CH), []);
  let shot: Ch4Shot = "map";
  for (const k of ORDER) if (f >= wins[k].from) shot = k;
  // heartbeat shot is a sub-mode inside the bust slot
  if (shot === "bust") {
    const hb = wins.heartbeat;
    if (f >= hb.from && f < hb.to) shot = "heartbeat";
    else if (f >= wins.back.from) shot = "back";
  }
  const hold = codeHoldWindow(CH);
  const headerO = 1 - smoothRamp(f, hold.from - 40, hold.from - 24);
  void hold;
  return (
    <ChapterFrame
      chapter={CH}
      ready={ready}
      headerOpacity={headerO}
      fadeInFrames={14}
      fadeOutFrames={26}
      holdBlackFrames={62}
      midroll="Mid-roll #2"
    >
      {ready ? (
        <SomertonCanvas fov={36} far={260}>
          <Inner shot={shot} />
        </SomertonCanvas>
      ) : null}
      <Ch4Overlays wins={wins} />
    </ChapterFrame>
  );
};
