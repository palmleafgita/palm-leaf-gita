import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Embers, GitaProps, Rain, Scene, groupWords, ramp } from "./Gita";

// Same reel in six looks. Scenes are composed once; a "skin" decides how each shape is painted.
export type StyleId = "silhouette" | "puppet" | "warli" | "goldline" | "manuscript" | "type";
export type Pt = [number, number];
export type Role = "skin" | "krishna" | "cloth" | "cloth2" | "gold" | "hair" | "wood" | "horse" | "leaf" | "leaf2" | "flame" | "flameIn" | "ground" | "far" | "paper" | "detail" | "string" | "glass" | "skin2" | "violet" | "green" | "white";
type Skin = { fill: Partial<Record<Role, string>> & { base: string }; stroke: string; sw: number; draw?: boolean; detail: string; dots?: boolean };

const INK = "#130A18", MUD = "#7C2D1A", CHALK = "#FBF1E2";
const SKINS: Record<StyleId, Skin> = {
  silhouette: { fill: { base: INK, far: "#7B3140", glass: "#2B2148", flame: "#FFC44D", flameIn: "#FFF6D6", paper: "#2A1A2C" }, stroke: "none", sw: 0, detail: "none" },
  puppet: {
    fill: { base: "#7A2413", skin: "#C4682A", krishna: "#1F6F86", cloth: "#B3261B", cloth2: "#E0A21F", gold: "#EBA823", hair: "#2A0F0B", wood: "#8C3B16", horse: "#E9C07A", leaf: "#3F7A34", leaf2: "#6E9A2C", flame: "#F08A1C", flameIn: "#FFE9A0", ground: "#3A130A", far: "#B9692F", paper: "#F0D9A0", glass: "#D98F3E" },
    stroke: "#2A0D08", sw: 5, detail: "#FFE7B0", dots: true,
  },
  warli: { fill: { base: CHALK, ground: "none", glass: "none", far: "#C98F78" }, stroke: "none", sw: 0, detail: MUD },
  goldline: { fill: { base: "#0A0912", flame: "#8A4A12", flameIn: "#FFD58A", glass: "none", far: "none", ground: "none" }, stroke: "#FFCE7A", sw: 4, draw: true, detail: "#D79B45" },
  manuscript: {
    fill: { base: "#D9B57C", skin: "#D79A64", krishna: "#6E8FA0", cloth: "#B5533A", cloth2: "#D6A446", gold: "#D9A33E", hair: "#4A2D1C", wood: "#A8683A", horse: "#EBD7AE", leaf: "#7C8F4E", leaf2: "#93A35C", flame: "#D9762E", flameIn: "#F6DB93", ground: "none", far: "none", paper: "#F1DFB6", glass: "none", skin2: "#B87A4C", violet: "#7B5470", green: "#7F8C52", white: "#F4E9CF" },
    stroke: "#3B2110", sw: 4.5, draw: true, detail: "#5A351B",
  },
  type: { fill: { base: "#14110F", krishna: "#2E6BFF", gold: "#FFC21A", flame: "#FF5A1F", flameIn: "#FFE27A", leaf: "#14110F", leaf2: "#14110F", ground: "none" }, stroke: "none", sw: 0, detail: "none" },
};

export const Ctx = createContext<{ id: StyleId; prog: number; t: number }>({ id: "silhouette", prog: 1, t: 0 });
export const useS = () => { const c = useContext(Ctx); return { ...c, skin: SKINS[c.id] }; };

/** closed, painted shape */
export const P: React.FC<{ d: string; r: Role; sw?: number }> = ({ d, r, sw }) => {
  const { skin, prog } = useS();
  const fill = skin.fill[r] ?? skin.fill.base;
  const line = skin.draw ? { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - prog, strokeOpacity: prog > 0.004 ? 1 : 0 } : {};
  return <path d={d} fill={fill} fillOpacity={skin.draw ? (skin.stroke === "#FFCE7A" ? 1 : Math.max(0, prog * 1.6 - 0.6) * 0.85) : 1} stroke={skin.stroke} strokeWidth={sw ?? skin.sw} strokeLinejoin="round" strokeLinecap="round" {...line} />;
};
/** ornament: perforations on puppets, thin lines elsewhere */
export const D: React.FC<{ d: string; w?: number }> = ({ d, w = 4 }) => {
  const { skin, prog } = useS();
  if (skin.detail === "none") return null;
  return <path d={d} fill="none" stroke={skin.detail} strokeLinecap="round" strokeWidth={skin.dots ? w * 1.5 : w * 0.8} strokeDasharray={skin.dots ? `0.1 ${w * 3.3}` : undefined} opacity={skin.draw ? prog : 1} />;
};
/** open line such as a string, rein or scarf */
export const L: React.FC<{ d: string; w: number; c?: string }> = ({ d, w, c }) => {
  const { id, skin } = useS();
  const col = c ?? { silhouette: INK, puppet: "#2A0D08", warli: CHALK, goldline: "#FFCE7A", manuscript: "#3B2110", type: "#14110F" }[id];
  return <path d={d} fill="none" stroke={col} strokeWidth={skin.draw ? Math.min(w, 5) : w} strokeLinecap="round" strokeLinejoin="round" />;
};

export const taper = (a: Pt, b: Pt, ra: number, rb: number) => {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, c = Math.cos(an), s = Math.sin(an);
  return `M${a[0] + c * ra} ${a[1] + s * ra} L${b[0] + c * rb} ${b[1] + s * rb} A${rb} ${rb} 0 0 0 ${b[0] - c * rb} ${b[1] - s * rb} L${a[0] - c * ra} ${a[1] - s * ra} A${ra} ${ra} 0 0 0 ${a[0] + c * ra} ${a[1] + s * ra}Z`;
};
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// ---------- people ----------
export type Pose = { neck: Pt; tilt?: number; eF: Pt; hF: Pt; eB: Pt; hB: Pt; kF: Pt; fF: Pt; kB: Pt; fB: Pt };
export type Who = "arjuna" | "krishna" | "student" | "king" | "sanjaya" | "duryo" | "drona" | "hero";
type Look = { sk: Role; up?: Role; low: Role; head: "mukut" | "turban" | "bun" | "hair"; orn: boolean; hair: Role; beard?: Role; tache?: boolean; closed?: boolean };
const LOOK: Record<Who, Look> = {
  arjuna: { sk: "skin", low: "cloth", head: "mukut", orn: true, hair: "hair" },
  krishna: { sk: "krishna", low: "cloth2", head: "mukut", orn: true, hair: "hair" },
  student: { sk: "skin", up: "cloth", low: "wood", head: "hair", orn: false, hair: "hair" },
  king: { sk: "skin", low: "violet", head: "mukut", orn: true, hair: "white", beard: "white", closed: true },
  sanjaya: { sk: "skin2", low: "white", head: "turban", orn: false, hair: "hair" },
  duryo: { sk: "skin2", low: "violet", head: "mukut", orn: true, hair: "hair", tache: true },
  drona: { sk: "skin", up: "white", low: "white", head: "bun", orn: false, hair: "white", beard: "white" },
  hero: { sk: "skin", low: "green", head: "mukut", orn: true, hair: "hair", tache: true },
};
export const Fig: React.FC<{ x: number; y: number; s?: number; flip?: boolean; who: Who; pose: Pose; rods?: boolean; low?: Role }> = ({ x, y, s = 1, flip, who, pose: p, rods = true, low: lowOver }) => {
  const { id } = useS();
  const hip: Pt = [0, 0], T = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;
  const n = p.neck, len = Math.hypot(n[0], n[1]), ux = n[0] / len, uy = n[1] / len, px = -uy, py = ux;   // px,py = towards the front
  const at = (k: number, w: number): Pt => [n[0] * k + px * w, n[1] * k + py * w];
  const tilt = p.tilt ?? 0, sh = at(0.93, 4), lk = LOOK[who], royal = lk.head === "mukut";
  if (id === "warli") {
    const c = at(0.5, 0), a = at(1, 56), b = at(1, -56), e = at(0, 40), f = at(0, -40);
    const head: Pt = [n[0] + Math.sin(tilt / 57.3) * 48, n[1] - Math.cos(tilt / 57.3) * 48];
    return (
      <g transform={T}>
        {[[hip, p.kF, p.fF], [hip, p.kB, p.fB], [a, p.eF, p.hF], [b, p.eB, p.hB]].map((l, i) => <L key={i} w={11} d={`M${l.map((q) => q.join(" ")).join(" L")}`} />)}
        <P r="skin" d={`M${a} L${b} L${c}Z M${e} L${f} L${c}Z`} />
        <L w={9} d={`M${n} L${head}`} />
        <circle cx={head[0]} cy={head[1]} r={30} fill={CHALK} />
        <g transform={`translate(${head}) rotate(${tilt})`}>
          {royal ? <><P r="gold" d="M-28 -22 L0 -78 L28 -22Z" />{who === "krishna" && <><L w={6} d="M4 -70 Q 22 -104 40 -122" /><circle cx={44} cy={-128} r={15} fill="none" stroke={CHALK} strokeWidth={6} /></>}</> : <circle cx={-24} cy={-24} r={13} fill={CHALK} />}
        </g>
      </g>
    );
  }
  const sk = lk.sk, up: Role = lk.up ?? sk, low: Role = lowOver ?? lk.low;
  const arm = (e: Pt, h: Pt) => (
    <g>
      <P r={up} d={taper(sh, e, 25, 19)} /><P r={up} d={taper(e, h, 18, 12)} />
      <P r={sk} d={taper(h, mix(e, h, 1.13), 14, 9)} />
      {royal && <><P r="gold" d={taper(mix(sh, e, 0.5), mix(sh, e, 0.66), 24, 23)} /><P r="gold" d={taper(mix(e, h, 0.78), mix(e, h, 0.92), 16, 15)} /></>}
      <D d={`M${mix(sh, e, 0.2)} L${mix(sh, e, 0.9)}`} /><D d={`M${mix(e, h, 0.15)} L${mix(e, h, 0.72)}`} />
    </g>
  );
  const leg = (k: Pt, f: Pt, dir = 1) => (
    <g>
      <P r={sk} d={taper(k, f, 23, 14)} /><P r={royal ? "gold" : "wood"} d={`M${f[0] - 16} ${f[1] - 6} L${f[0] + 16} ${f[1] - 12} L${f[0] + 54 * dir} ${f[1] + 12} L${f[0] - 18} ${f[1] + 14}Z`} />
      <P r={low} d={taper(hip, mix(k, f, 0.28), 46, 34)} />
      <D d={`M${mix(hip, k, 0.25)} L${mix(k, f, 0.2)}`} /><D d={`M${mix(hip, k, 0.3)[0] + 18} ${mix(hip, k, 0.3)[1]} L${mix(k, f, 0.2)[0] + 16} ${mix(k, f, 0.2)[1]}`} />
    </g>
  );
  return (
    <g transform={T}>
      {id === "puppet" && rods && <g stroke="#3A1509" strokeWidth={5} opacity={0.55}><line x1={p.hF[0]} y1={p.hF[1]} x2={p.hF[0] * 0.7} y2={900} /><line x1={0} y1={0} x2={-10} y2={900} /></g>}
      {arm(p.eB, p.hB)}
      {leg(p.kB, p.fB)}
      <P r={up} d={`M${at(1, 34)} Q${at(1.02, 0)} ${at(0.97, -44)} Q${at(0.6, -58)} ${at(0, -40)} L${at(-0.06, 40)} Q${at(0.55, 62)} ${at(1, 34)}Z`} />
      {royal && <><P r="gold" d={`M${at(0.99, 34)} Q${at(0.72, 14)} ${at(0.96, -42)} Q${at(0.62, 6)} ${at(0.99, 34)}Z`} /><D d={`M${at(0.82, 26)} L${at(0.18, -28)}`} /></>}
      <D d={`M${at(0.62, -34)} L${at(0.62, 40)}`} /><D d={`M${at(0.4, -30)} L${at(0.4, 40)}`} />
      {leg(p.kF, p.fF)}
      <P r="gold" d={`M${at(0.1, 46)} L${at(0.1, -44)} L${at(-0.06, -46)} L${at(-0.06, 46)}Z`} />
      <g transform={`translate(${n}) rotate(${tilt}) translate(0 -56)`}>
        {lk.head !== "hair" && <P r={lk.hair} d="M-22 -30 C-62 -10 -66 40 -52 82 C-40 70 -26 62 -14 60Z" />}
        <P r={sk} d="M-26 62 L-30 24 C-50 -4 -44 -48 -6 -54 C22 -58 40 -44 40 -20 L56 6 L42 11 L45 20 L38 26 L40 37 C34 48 18 48 6 44 L6 62Z" />
        {lk.beard && <P r={lk.beard} d="M10 16 C4 32 -8 44 -20 34 L-24 58 C-14 108 22 128 40 92 C50 70 48 52 42 38 C32 46 16 34 10 16Z" />}
        {(lk.tache || lk.beard) && <path d="M46 23 C36 17 24 24 14 38" fill="none" stroke={lk.beard ? "#8A6A45" : "#2E1A0F"} strokeWidth={7} strokeLinecap="round" />}
        {lk.closed && <><path d="M12 -8 Q 24 0 36 -8" fill="none" stroke="#1B0A06" strokeWidth={4} strokeLinecap="round" /><path d="M8 -24 Q 22 -34 36 -24" fill="none" stroke="#8A6A45" strokeWidth={5} strokeLinecap="round" /></>}
        {id !== "silhouette" && !lk.closed && <><ellipse cx={23} cy={-10} rx={11} ry={6} fill={id === "goldline" ? "none" : "#FFF3DC"} stroke={id === "goldline" ? "#FFCE7A" : "#2A0D08"} strokeWidth={2.5} /><circle cx={26} cy={-10} r={4} fill={id === "goldline" ? "#FFCE7A" : "#1B0A06"} /><path d="M8 -24 Q 22 -34 36 -24" fill="none" stroke={id === "goldline" ? "#FFCE7A" : "#1B0A06"} strokeWidth={4} strokeLinecap="round" /></>}
        {royal ? (
          <>
            <P r="gold" d="M-42 -22 C-42 -66 -26 -98 0 -142 C24 -98 42 -66 44 -30 Q 0 -44 -42 -22Z" />
            <D d="M-38 -44 Q 0 -62 40 -48" /><D d="M-26 -78 Q 0 -92 26 -80" />
            <P r="gold" d="M-20 12 a11 11 0 1 0 0.1 0Z" />
            {who === "krishna" && <g transform="translate(16 -100) rotate(28) scale(.62)"><P r="leaf" d="M0 10 C-46 -40 -44 -120 0 -160 C44 -120 46 -40 0 10Z" /><P r="gold" d="M0 -64 a24 31 0 1 0 0.1 0Z" /><P r="krishna" d="M0 -78 a13 17 0 1 0 0.1 0Z" /></g>}
          </>
        ): lk.head === "turban" ? <><P r="cloth" d="M-42 -14 C-60 -60 -22 -96 12 -88 C50 -78 58 -42 44 -24 Q 0 -46 -42 -14Z" /><D d="M-44 -36 Q 0 -72 48 -46" /><D d="M-34 -62 Q 0 -88 40 -66" /><P r="gold" d="M26 -76 a9 12 0 1 0 0.1 0Z" /></>
          : lk.head === "bun" ? <><P r={lk.hair} d="M-14 -62 C-30 -92 14 -104 14 -70Z" /><P r={lk.hair} d="M-38 12 C-62 -30 -40 -74 2 -72 C36 -70 48 -48 40 -28 C18 -42 0 -30 -8 -8 C-14 4 -22 8 -38 12Z" /></>
          : <P r="hair" d="M-36 26 C-66 -10 -54 -78 0 -80 C38 -82 56 -52 42 -28 C24 -44 4 -36 -4 -16 C-10 0 -18 8 -24 26Z" />}
      </g>
      {arm(p.eF, p.hF)}
    </g>
  );
};

export const Horse: React.FC<{ x: number; y: number; s: number; phase: number }> = ({ x, y, s, phase }) => {
  const { id, t } = useS();
  const lift = Math.max(0, Math.sin(t * 1.6 + phase)) * 34, nod = Math.sin(t * 1.3 + phase) * 2.2;
  const T = `translate(${x} ${y}) scale(${s})`;
  if (id === "warli") return (
    <g transform={T}>
      {["M85 -190 L92 -90 L84 0", `M85 -190 L${128} ${-104 - lift * 0.4} L108 ${-44 - lift}`, "M-130 -190 L-148 -90 L-134 0", "M-130 -190 L-108 -90 L-104 0"].map((d) => <L key={d} d={d} w={11} />)}
      <P r="horse" d="M-155 -232 L-15 -182 L112 -240 L112 -132 L-15 -170 L-155 -132Z" />
      <L w={24} d="M100 -205 Q 112 -290 138 -318 L182 -276" /><L w={8} d="M132 -322 L128 -354 M146 -320 L150 -350 M-155 -225 Q -200 -190 -192 -110" />
      {[0, 1, 2, 3, 4].map((i) => <L key={i} w={6} d={`M${98 + i * 8} ${-226 - i * 21} l-28 -8`} />)}
    </g>
  );
  return (
    <g transform={T}>
      <P r="horse" d={taper([72, -160], [96, -88], 27, 15)} /><P r="horse" d={taper([96, -88], [82, -8], 14, 11)} />
      <P r="horse" d={taper([-108, -165], [-98, -84], 36, 16)} /><P r="horse" d={taper([-98, -84], [-88, -8], 15, 11)} />
      <P r="hair" d="M-148 -212 C-206 -204 -214 -120 -190 -62 C-178 -110 -164 -140 -138 -172Z" />
      <P r="horse" d="M-150 -212 C-112 -242 -20 -224 32 -238 C62 -250 76 -292 100 -322 L106 -352 L122 -328 C148 -318 176 -284 194 -258 C200 -244 188 -232 172 -236 C154 -242 142 -248 132 -252 C126 -220 116 -186 102 -164 C88 -136 60 -128 30 -130 C-20 -118 -70 -118 -100 -130 C-146 -138 -172 -180 -150 -212Z" />
      <P r="hair" d="M104 -340 C58 -336 34 -286 8 -232 C22 -226 34 -232 44 -240 C44 -228 60 -240 68 -252 C70 -244 82 -262 88 -278 C94 -298 102 -312 114 -326Z" />
      <P r="horse" d={taper([84, -158], [132, -100 - lift * 0.4], 28, 16)} /><P r="horse" d={taper([132, -100 - lift * 0.4], [110, -36 - lift], 14, 11)} />
      <P r="horse" d={taper([-122, -165], [-144, -86], 38, 16)} /><P r="horse" d={taper([-144, -86], [-126, -8], 15, 11)} />
      <P r="cloth" d="M-70 -230 Q -20 -238 22 -236 L16 -160 Q -30 -146 -78 -160Z" /><D d="M-66 -178 Q -26 -166 10 -178" /><D d="M-62 -208 Q -24 -200 12 -210" />
      <P r="gold" d={taper([54, -236], [104, -150], 9, 9)} /><D d="M126 -318 L150 -248 M118 -290 L176 -268" /><circle cx={138} cy={-294} r={5} fill={id === "silhouette" ? "none" : "#1B0A06"} />
      <g transform={`rotate(${nod} 100 -330)`}><P r="hair" d="M108 -350 C126 -346 140 -326 146 -306 C132 -312 116 -322 104 -336Z" /></g>
    </g>
  );
};

export const Chariot: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const { t, id } = useS();
  const fl = (k: number) => Math.sin(t * 4 + k) * 12;
  const wheel = (cx: number) => (
    <g transform={`translate(${cx} -112) rotate(${t * 4})`}>
      <P r="wood" d="M-112 0 a112 112 0 1 0 224 0 a112 112 0 1 0 -224 0Z M-86 0 a86 86 0 1 1 172 0 a86 86 0 1 1 -172 0Z" />
      {Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45})`}><P r="gold" d="M-6 -22 L-10 -90 L10 -90 L6 -22Z" /></g>)}
      <P r="gold" d="M-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0Z" />
      {id === "puppet" && <circle r={99} fill="none" stroke="#FFE7B0" strokeWidth={6} strokeDasharray="0.1 20" strokeLinecap="round" />}
    </g>
  );
  return { back: (
    <g transform={`translate(${x} ${y})`}>
      <P r="gold" d={taper([-196, -200], [-196, -640], 8, 8)} /><P r="gold" d={taper([196, -200], [196, -640], 8, 8)} />
      <L w={9} d="M0 -760 L0 -985" />
      <P r="cloth" d={`M0 -980 Q 70 ${-1000 + fl(0)} 130 ${-968 + fl(1)} T 250 ${-950 + fl(2)} L205 ${-918 + fl(2)} L250 ${-880 + fl(3)} Q 180 ${-860 + fl(1)} 120 ${-885 + fl(1)} T 0 -880Z`} />
      <D d={`M20 -930 Q 90 ${-945 + fl(1)} 190 ${-918 + fl(2)}`} />
      <P r="cloth" d="M-262 -632 C-220 -716 -90 -768 0 -790 C90 -768 220 -716 262 -632Z" /><D d="M-200 -664 Q 0 -748 200 -664" /><D d="M-120 -706 Q 0 -760 120 -706" />
      <P r="gold" d="M-272 -642 L272 -642 L272 -612 L-272 -612Z" />
      {Array.from({ length: 13 }, (_, i) => <P key={i} r="gold" d={`M${-264 + i * 41} -612 l36 0 l-18 34Z`} />)}
      <P r="gold" d="M-14 -790 Q 0 -850 14 -790Z" />
    </g>
  ), front: (
    <g transform={`translate(${x} ${y})`}>
      <P r="wood" d="M236 -212 L520 -196 L520 -182 L236 -188Z" />
      <P r="wood" d="M-250 -262 C-262 -318 -250 -352 -286 -392 C-236 -392 -214 -350 -210 -300 L196 -300 C204 -356 236 -382 268 -398 C250 -340 262 -300 246 -262 L230 -176 L-230 -176Z" />
      <P r="gold" d="M-246 -262 L244 -262 L240 -238 L-242 -238Z" /><D d="M-214 -282 L206 -282" /><D d="M-214 -206 L210 -206" w={6} />
      {wheel(0)}
    </g>
  ) } as unknown as React.ReactElement;
};
const chariotParts = (p: { x: number; y: number }) => p;

export const Bow: React.FC<{ hx: number; pull: number; string: string }> = ({ pull, string }) => (
  <>
    <P r="gold" d={`M${165 - pull * 24} -486 Q 206 -400 222 -300 Q 250 -240 230 -190 Q 250 -140 222 -80 Q 206 20 ${165 - pull * 24} 106 Q 224 20 236 -76 Q 268 -140 248 -190 Q 268 -240 236 -304 Q 224 -400 ${165 - pull * 24} -486Z`} />
    <L w={4} d={string} />
  </>
);
export const Arrow: React.FC = () => (<><L w={7} d="M0 0 L330 0" /><P r="gold" d="M324 -15 L380 0 L324 15 L334 0Z" /><P r="cloth" d="M4 0 L-18 -20 L36 -18 L54 0 L36 18 L-18 20Z" /></>);

export const Diya: React.FC<{ lit: number }> = ({ lit }) => {
  const { t } = useS(), f = Math.sin(t * 11) * 5 + Math.sin(t * 17.3) * 3;
  return (
    <g>
      <g transform={`translate(540 1000) scale(${Math.max(0.001, lit)})`}><P r="flame" d={`M0 0 C -78 -60 -58 -160 ${f} -290 C 62 -160 78 -60 0 0Z`} /><P r="flameIn" d={`M0 -14 C -32 -48 -26 -92 ${f * 0.5} -146 C 28 -92 32 -48 0 -14Z`} /></g>
      <P r="wood" d="M290 1026 Q 540 984 790 1026 Q 760 1180 610 1196 L470 1196 Q 320 1180 290 1026Z" />
      <P r="gold" d="M290 1026 Q 540 984 790 1026 Q 540 1076 290 1026Z" /><P r="wood" d="M440 1196 L640 1196 L676 1226 L404 1226Z" />
      <D w={6} d="M318 1080 Q 540 1130 762 1080" /><D w={6} d="M352 1128 Q 540 1172 728 1128" />
    </g>
  );
};

const Plant: React.FC<{ g: number }> = ({ g }) => {
  const { t, id } = useS(), sway = Math.sin(t * 2) * 9 * g, top = 1280 - g * 640;
  const n = id === "warli" ? 15 : 8;
  return (
    <g>
      <L w={id === "warli" ? 10 : 15} c={id === "puppet" ? "#3F7A34" : undefined} d={`M540 1290 Q 530 ${(1290 + top) / 2} ${540 + sway} ${top}`} />
      {Array.from({ length: n }, (_, i) => {
        const k = 0.2 + (i / n) * 0.76, o = ramp(g, k, k + 0.16), side = i % 2 ? 1 : -1;
        return <g key={i} transform={`translate(${540 + sway * k} ${1280 - k * 640}) rotate(${side * (66 - i * (30 / n)) + sway * 0.4}) scale(${Math.max(0.001, o * (id === "warli" ? 0.62 : 1.02 - k * 0.35))})`}><P r={side > 0 ? "leaf" : "leaf2"} d="M0 0 C -62 -70 -46 -170 0 -224 C 46 -170 62 -70 0 0Z" /><D d="M0 -24 L0 -190" /></g>;
      })}
      {[-1, 1, -0.4, 0.5].map((k) => <path key={k} d={`M540 1290 Q ${540 + k * 60} 1330 ${540 + k * 170} ${1368}`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - g} fill="none" strokeWidth={6} strokeLinecap="round" opacity={g > 0.02 ? 0.8 : 0} stroke={{ silhouette: "#5A3420", puppet: "#E0A21F", warli: CHALK, goldline: "#D79B45", manuscript: "#3B2110", type: "#14110F" }[id]} />)}
    </g>
  );
};

// ---------- backdrops ----------
const SKY: Record<string, string> = {
  hook: "linear-gradient(180deg,#0B1030 0%,#27306B 45%,#6B4A86 72%)", field: "linear-gradient(180deg,#2A1538 0%,#8A2F3F 35%,#EE8A3C 68%)",
  shlok: "linear-gradient(180deg,#1A1038 0%,#7A2E46 32%,#E07A34 50%,#1B0E22 62%)", archer: "linear-gradient(180deg,#1B1538 0%,#5A2745 30%,#C8552F 58%,#F09A45 70%)",
  seed: "linear-gradient(180deg,#16203F 0%,#3E5478 40%,#E2A05C 68%)", end: "radial-gradient(circle at 50% 47%,#F09A3A 0%,#8A3F20 24%,#2D1730 52%,#07071A 82%)",
};
export const Backdrop: React.FC<{ scene: string }> = ({ scene }) => {
  const { id, t, prog } = useS();
  const sun = { hook: [800, 420, 95], field: [760, 560, 210], shlok: [540, 600, 330], archer: [600, 850, 330], seed: [540, 760, 260], end: [540, 860, 330] }[scene] as number[];
  const [sx, sy, sr] = sun;
  if (id === "silhouette") return (
    <AbsoluteFill style={{ background: SKY[scene] }}>
      {scene !== "end" && <svg width={1080} height={1920}><defs><radialGradient id="hz"><stop offset="0" stopColor="#FFE9B0" stopOpacity=".9" /><stop offset=".4" stopColor="#FFB04A" stopOpacity=".45" /><stop offset="1" stopColor="#FF7A2B" stopOpacity="0" /></radialGradient><linearGradient id="su" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3CF" /><stop offset="1" stopColor={scene === "hook" ? "#E8E2F5" : "#F98B35"} /></linearGradient></defs>
        <circle cx={sx} cy={sy} r={sr * 2.5} fill="url(#hz)" opacity={scene === "hook" ? 0.4 : 1} /><circle cx={sx} cy={sy} r={sr} fill="url(#su)" />
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={((i * 460 + t * 24) % 1700) - 300} cy={360 + i * 130} rx={330} ry={15} fill="#FFCE94" opacity={0.15} />)}</svg>}
    </AbsoluteFill>
  );
  if (id === "puppet") {
    const fl = 0.94 + 0.04 * Math.sin(t * 9) + 0.03 * Math.sin(t * 14.7);
    return (
      <AbsoluteFill style={{ background: "#1B0805" }}>
        <AbsoluteFill style={{ opacity: fl, background: "radial-gradient(ellipse 78% 58% at 50% 44%,#FFF0BE 0%,#FBC568 30%,#DD7F2B 58%,#7A2D10 84%,#3A1208 100%)" }} />
        <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg,rgba(90,35,10,.10) 0 2px,transparent 2px 6px),repeating-linear-gradient(90deg,rgba(90,35,10,.08) 0 2px,transparent 2px 6px)" }} />
        <svg width={1080} height={1920}><g fill="none" stroke="#B3441B" strokeWidth={7} opacity={0.55}>{scene !== "hook" && scene !== "end" && <><circle cx={sx} cy={sy} r={sr} />{Array.from({ length: 24 }, (_, i) => <path key={i} transform={`rotate(${i * 15 + t * 3} ${sx} ${sy})`} d={`M${sx - 16} ${sy - sr - 16} L${sx} ${sy - sr - 70} L${sx + 16} ${sy - sr - 16}`} />)}</>}</g></svg>
      </AbsoluteFill>
    );
  }
  if (id === "warli") return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%,#94391F,${MUD} 60%,#5A1E10)` }}>
      <svg width={1080} height={1920}>
        {Array.from({ length: 260 }, (_, i) => <circle key={i} cx={random(`mx${i}`) * 1080} cy={random(`my${i}`) * 1920} r={1 + random(`mr${i}`) * 3.5} fill={i % 2 ? "#4A170B" : "#C06A48"} opacity={0.3} />)}
        {scene !== "end" && scene !== "archer" && scene !== "shlok" && <g fill="none" stroke={CHALK} strokeWidth={6}><circle cx={sx} cy={sy} r={90} /><circle cx={sx} cy={sy} r={62} />{Array.from({ length: 28 }, (_, i) => <line key={i} x1={sx} y1={sy - 104} x2={sx} y2={sy - 138} transform={`rotate(${i * 12.857 + t * 5} ${sx} ${sy})`} />)}</g>}
        {scene === "archer" && <g fill="none" stroke={CHALK} strokeWidth={6}><circle cx={820} cy={380} r={90} /><circle cx={820} cy={380} r={62} />{Array.from({ length: 28 }, (_, i) => <line key={i} x1={820} y1={276} x2={820} y2={242} transform={`rotate(${i * 12.857 + t * 5} 820 380)`} />)}</g>}
      </svg>
    </AbsoluteFill>
  );
  if (id === "goldline") return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%,#241A2E 0%,#0C0A14 55%,#050409 100%)" }}>
      <svg width={1080} height={1920}><g fill="none" stroke="#D79B45" opacity={0.6}>
        {scene !== "end" && <><circle cx={sx} cy={sy} r={sr} strokeWidth={3} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - prog} />
          {scene !== "hook" && Array.from({ length: 60 }, (_, i) => <line key={i} x1={sx} x2={sx} y1={sy - sr - 18} y2={sy - sr - (i % 5 ? 36 : 74) * prog - 18} strokeWidth={2.5} transform={`rotate(${i * 6 + t * 2.5} ${sx} ${sy})`} />)}</>}
      </g></svg>
      <Embers seed={`gl${scene}`} n={40} color="#FFD58A" />
    </AbsoluteFill>
  );
  return (   // palm-leaf manuscript
    <AbsoluteFill style={{ background: "linear-gradient(90deg,#8F5E2C 0%,#D8B077 9%,#E8C991 50%,#D5AC72 91%,#875628 100%)" }}>
      <svg width={1080} height={1920}>
        {Array.from({ length: 150 }, (_, i) => { const y = random(`f${i}`) * 1920; return <path key={i} d={`M0 ${y} Q 540 ${y + random(`g${i}`) * 26 - 13} 1080 ${y + random(`h${i}`) * 12}`} stroke={i % 3 ? "#9A6A35" : "#F7E2B4"} strokeWidth={1 + random(`w${i}`) * 2.4} opacity={0.32} fill="none" />; })}
        {Array.from({ length: 26 }, (_, i) => <ellipse key={i} cx={random(`bx${i}`) * 1080} cy={random(`by${i}`) * 1920} rx={14 + random(`br${i}`) * 60} ry={8 + random(`bs${i}`) * 26} fill="#8A5524" opacity={0.09} />)}
        <g fill="none" stroke="#5A351B"><rect x={52} y={150} width={976} height={1570} strokeWidth={5} /><rect x={68} y={166} width={944} height={1538} strokeWidth={2} />
          {scene !== "end" && scene !== "hook" && <g opacity={0.55}><circle cx={sx} cy={sy} r={sr * 0.8 * Math.max(0.01, prog)} strokeWidth={4} />{Array.from({ length: 32 }, (_, i) => <path key={i} strokeWidth={3} transform={`rotate(${i * 11.25} ${sx} ${sy})`} d={`M${sx} ${sy - sr * 0.8 - 12} q ${i % 2 ? 10 : -10} -22 0 ${-46 * prog}`} />)}</g>}</g>
        {[[540, 78], [540, 1790]].map(([x, y]) => <g key={y}><circle cx={x} cy={y} r={27} fill="#3B2110" /><circle cx={x} cy={y} r={39} fill="none" stroke="#5A351B" strokeWidth={4} /></g>)}
      </svg>
    </AbsoluteFill>
  );
};

/** frame that sits on top of the picture */
export const Frame: React.FC = () => {
  const { id } = useS();
  if (id === "puppet") return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {[0, 1].map((k) => <g key={k} transform={k ? "translate(0 1920) scale(1 -1)" : ""}><rect width={1080} height={96} fill="#5E130C" /><rect y={96} width={1080} height={12} fill="#EBA823" />{Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${i * 60} 108 l60 0 l-30 44Z`} fill="#5E130C" stroke="#EBA823" strokeWidth={4} />)}{Array.from({ length: 18 }, (_, i) => <circle key={i} cx={30 + i * 60} cy={56} r={10} fill="#EBA823" />)}</g>)}
    </svg>
  );
  if (id === "warli") return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}><g stroke={CHALK} fill="none" strokeWidth={5}><rect x={34} y={34} width={1012} height={1852} /><rect x={84} y={84} width={912} height={1752} /></g>
      <g fill={CHALK}>{Array.from({ length: 24 }, (_, i) => [40, 1842].map((y) => <path key={`${i}${y}`} d={`M${48 + i * 41} ${y + 38} l20 -36 l20 36Z`} />))}{Array.from({ length: 43 }, (_, i) => [40, 1000].map((x) => <path key={`${i}${x}`} d={`M${x} ${92 + i * 41} l38 20 l-38 20Z`} />))}</g></svg>
  );
  if (id === "silhouette") return <AbsoluteFill style={{ background: "linear-gradient(180deg,rgba(4,5,16,.45),transparent 22%,transparent 60%,rgba(4,5,16,.8) 88%)" }} />;
  if (id === "manuscript") return <AbsoluteFill style={{ boxShadow: "inset 0 0 200px rgba(60,30,8,.75)" }} />;
  return null;
};

export const Ground: React.FC<{ y: number; w?: number }> = ({ y, w = 1080 }) => {
  const { id } = useS();
  const line = `M-200 ${y} Q ${w * 0.3} ${y - 16} ${w * 0.6} ${y + 6} T ${w + 200} ${y}`;
  if (id === "silhouette" || id === "puppet") return <P r="ground" d={`${line} L${w + 200} 2000 L-200 2000Z`} />;
  return <><L w={id === "warli" ? 7 : 4} d={line} />{id === "warli" && Array.from({ length: Math.ceil(w / 60) + 6 }, (_, i) => <L key={i} w={4} d={`M${-180 + i * 60} ${y + 22} l14 20 l14 -20`} />)}{id === "manuscript" && Array.from({ length: Math.ceil(w / 48) }, (_, i) => <L key={i} w={3} d={`M${i * 48} ${y + 16 + (i % 3) * 9} l22 0`} />)}</>;
};

export const SVG: React.FC<{ children: React.ReactNode; tf?: string }> = ({ children, tf }) => {
  const { id } = useS();
  return <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", transform: tf, filter: id === "goldline" ? "drop-shadow(0 0 9px rgba(255,180,80,.75))" : id === "puppet" ? "drop-shadow(0 0 12px rgba(120,40,5,.45))" : undefined }}>{children}</svg>;
};

// ---------- scenes ----------
export const Hook: React.FC<{ sym?: string }> = ({ sym = "?" }) => {
  const { t, id } = useS(), br = Math.sin(t * 1.6) * 3;
  return (
    <>
      <SVG tf={`scale(${1 + t * 0.012})`}>
        <P r="glass" d="M560 250 L960 250 L960 860 L560 860Z" />
        {[[590, 640, 80], [690, 560, 90], [800, 690, 70], [880, 600, 60]].map(([x, y, w], i) => <g key={i}><P r="far" d={`M${x} 860 L${x} ${y} L${x + w} ${y} L${x + w} 860Z`} />{id !== "warli" && [0, 1, 2, 3].map((k) => <rect key={k} x={x + 14 + (k % 2) * 28} y={y + 22 + Math.floor(k / 2) * 52} width={13} height={20} fill={id === "goldline" || id === "manuscript" ? "none" : "#FFD58A"} stroke={id === "goldline" ? "#D79B45" : id === "manuscript" ? "#5A351B" : "none"} strokeWidth={2} />)}</g>)}
        <L w={12} d="M560 250 L960 250 L960 860 L560 860Z M760 250 L760 860" />
        <P r="wood" d="M320 1128 L520 1128 L520 1152 L492 1152 L492 1330 L470 1330 L470 1152 L368 1152 L368 1330 L346 1330 L346 1152 L320 1152Z" />
        <Fig x={420} y={1086 + br * 0.3} s={1.12} who="student" rods={false} pose={{ neck: [92, -178 + br], tilt: 34, eF: [212, -58], hF: [196, -196 + br], eB: [170, -50], hB: [270, -46], kF: [150, 30], fF: [146, 206], kB: [120, 34], fB: [96, 206] }} />
        <P r="wood" d="M560 1036 L990 1036 L990 1064 L964 1064 L964 1330 L936 1330 L936 1064 L560 1064Z" />
        {[0, 1, 2, 3].map((i) => <P key={i} r={(["cloth", "cloth2", "leaf", "paper"] as Role[])[i]} d={`M${800 + (i % 2) * 14} ${1036 - i * 32} l150 0 l0 -30 l-150 0Z`} />)}
        <P r="paper" d="M670 1032 Q 720 1006 770 1030 Q 742 1036 720 1036 Q 690 1036 670 1032Z" />
        {[0, 1, 2].map((i) => { const y = 430 + ((t * 46 + i * 190) % 520); return <g key={i} opacity={ramp(t, i * 0.5, i * 0.5 + 0.4)} transform={`translate(${175 + i * 92} ${y - 60}) rotate(${Math.sin(t * 1.4 + i * 2) * 16})`}><P r="paper" d="M-46 -60 L46 -60 L46 60 L-46 60Z" /><text y={32} textAnchor="middle" fontFamily="Georgia, Gelasio, serif" fontWeight={700} fontSize={92} fill={{ silhouette: "#FFC765", puppet: "#7A2413", warli: MUD, goldline: "#FFCE7A", manuscript: "#8A2E18", type: "#000" }[id]}>{sym}</text></g>; })}
      </SVG>
      {id !== "puppet" && <Rain n={26} opacity={0.14} />}
      <SVG><Ground y={1334} /></SVG>
    </>
  );
};

const Field: React.FC<{ len: number }> = ({ len }) => {
  const { t, id } = useS();
  const ch = (Chariot as unknown as (p: { x: number; y: number }) => { back: React.ReactNode; front: React.ReactNode });
  return (
    <>
      <SVG tf={`translate(${22 - t * 7}px,0) scale(${(1.03 + (t / len) * (id === "warli" || id === "manuscript" ? 0.04 : 0.12)) * (id === "warli" || id === "manuscript" ? 0.86 : 1)})`}>
        {Array.from({ length: 22 }, (_, i) => { const x = i * 54 - 30, h = 120 + random(`sp${i}`) * 120; return <g key={i} opacity={0.75}><L w={5} c={id === "silhouette" ? "#7B3140" : id === "puppet" ? "#A8501F" : id === "warli" ? "#E0B9A4" : id === "goldline" ? "#6E5028" : "#A87B4A"} d={`M${x} 1160 L${x + 8} ${1160 - h}`} />{i % 3 === 0 && <path d={`M${x + 8} ${1160 - h} l${52 + Math.sin(t * 4 + i) * 6} 16 l-52 20Z`} fill={id === "silhouette" ? "#7B3140" : id === "puppet" ? "#A8501F" : id === "warli" ? "#E0B9A4" : "none"} stroke={id === "goldline" ? "#6E5028" : id === "manuscript" ? "#A87B4A" : "none"} strokeWidth={3} />}<circle cx={x} cy={1150} r={17} fill={id === "silhouette" ? "#7B3140" : id === "puppet" ? "#A8501F" : id === "warli" ? "#E0B9A4" : "none"} stroke={id === "goldline" ? "#6E5028" : id === "manuscript" ? "#A87B4A" : "none"} strokeWidth={3} /></g>; })}
        <ChariotPart x={352} y={1330} part="back" ch={ch} />
        <Horse x={866} y={1318} s={0.8} phase={1.4} /><Horse x={820} y={1332} s={0.88} phase={0} />
        <Fig x={236} y={1004} s={0.86} who="arjuna" rods={false} pose={{ neck: [64, -160 + Math.sin(t * 1.5) * 3], tilt: 38, eF: [104, -62], hF: [112, 22], eB: [70, -56], hB: [92, 28], kF: [118, 4], fF: [112, 110], kB: [92, 12], fB: [74, 110] }} />
        <Fig x={512} y={1010} s={0.82} flip who="krishna" rods={false} pose={{ neck: [6, -190], tilt: 6, eF: [84, -112], hF: [128, -176 + Math.sin(t * 2) * 6], eB: [-50, -96], hB: [-34, -14], kF: [84, 10], fF: [80, 110], kB: [50, 14], fB: [40, 110] }} />
        <ChariotPart x={352} y={1330} part="front" ch={ch} />
        <Ground y={1334} />
      </SVG>
      {id === "silhouette" && <Embers seed="fd" n={44} />}
    </>
  );
};
const ChariotPart: React.FC<{ x: number; y: number; part: "back" | "front"; ch: (p: { x: number; y: number }) => { back: React.ReactNode; front: React.ReactNode } }> = ({ x, y, part, ch }) => <>{ch(chariotParts({ x, y }))[part]}</>;

const Dancer: React.FC<{ a: number; R: number }> = ({ a, R }) => (
  <g transform={`rotate(${a}) translate(0 ${-R})`}><L w={6} d="M0 0 L-16 26 L-10 50 M0 0 L16 26 L12 50 M-22 -40 L-46 -20 M22 -40 L46 -20" /><P r="skin" d="M-22 -42 L22 -42 L0 -18Z M-18 4 L18 4 L0 -18Z" /><circle cy={-60} r={13} fill={CHALK} /></g>
);
const Teach: React.FC<{ d: GitaProps; abs: number }> = ({ d, abs }) => {
  const { id, t } = useS(), up = Math.sin(t * 1.5) * 7;
  const dark = id === "manuscript", col = dark ? "#4A2411" : id === "puppet" ? "#FFF0C4" : id === "warli" ? CHALK : "#FFD58A";
  const w = id === "warli";
  return (
    <>
      <SVG>
        {w && <g transform={`translate(540 590) rotate(${t * 9})`}>{Array.from({ length: 24 }, (_, i) => <Dancer key={i} a={i * 15} R={325} />)}</g>}
        {id === "silhouette" && <P r="ground" d="M-20 905 Q 300 875 560 895 T 1100 900 L1100 2000 L-20 2000Z" />}
        <g transform={w ? "translate(130 151) scale(.72)" : ""}>
          <Fig x={380} y={672} s={0.8} who="krishna" rods={false} pose={{ neck: [2, -205], tilt: 3, eF: [92, -138], hF: [142, -226 + up], eB: [-62, -110], hB: [-26, -24], kF: [26, 140], fF: [30, 282], kB: [-22, 140], fB: [-28, 282] }} />
          <Fig x={742} y={796} s={0.8} flip who="arjuna" rods={false} pose={{ neck: [30, -190], tilt: -10, eF: [84, -84], hF: [122, -168], eB: [70, -80], hB: [118, -164], kF: [112, 0], fF: [106, 128], kB: [20, 118], fB: [-92, 126] }} />
          {id !== "silhouette" && !w && <L w={5} d="M150 908 Q 540 890 930 908" />}
        </g>
      </SVG>
      {id === "puppet" && <div style={{ position: "absolute", top: 950, left: 60, right: 60, height: 680, borderRadius: 24, background: "#4A120A", border: "8px solid #EBA823", opacity: ramp(abs, d.shlok[0].s - 0.7, d.shlok[0].s) }} />}
      <div style={{ position: "absolute", top: w ? 1010 : 985, width: 1080, textAlign: "center" }}>
        {d.shlok.map((l, i) => {
          const on = ramp(abs, l.s - 0.25, l.s + 0.35), live = (abs >= l.s - 0.1 && abs < l.e) || abs >= d.shlok[3].e;
          return <div key={i} style={{ opacity: on * (live ? 1 : 0.6), marginBottom: d.lang === "en" ? 14 : 34 }}>
            <div style={{ fontFamily: "'Nirmala UI','Noto Sans Devanagari'", fontWeight: 700, fontSize: 72, lineHeight: 1.35, color: col, textShadow: dark || w ? "none" : `0 0 ${live ? 40 : 14}px rgba(255,180,70,.7), 0 4px 10px #000` }}>{l.text}</div>
            {d.lang === "en" && <div style={{ fontFamily: "Georgia, Gelasio, serif", fontStyle: "italic", fontSize: 38, color: dark ? "#5A351B" : "#F2E6CF" }}>{l.tr}</div>}
          </div>;
        })}
      </div>
    </>
  );
};

const Archer: React.FC<{ rel: number }> = ({ rel }) => {
  const { t, id } = useS();
  const draw = ramp(t, 0.2, 2, 0.1, 1), f = Math.max(0, t - rel), fl = f > 0;
  const hx = fl ? 14 - Math.min(1, f * 6) * 44 : 196 - 182 * draw, snap = fl ? Math.exp(-f * 7) * Math.cos(f * 60) * 14 : 0;
  const ax = fl ? 1500 * (1 - Math.exp(-f * 1.1)) + 90 * f : 0;
  const cam = (fl ? ramp(f, 0.05, 1.9) : 0) * 1330 + (fl ? 62 * Math.max(0, f - 1.2) : 0);
  const wy = fl ? -130 * ramp(f, 1, 3.6) : 0, tilt = fl ? -12 * ramp(f, 0.9, 2.4) + Math.sin(f * 9) * 1.5 * ramp(f, 0.8, 1.5) : 0, wind = ramp(f, 0.7, 1.8);
  const s = 1.12, X = 400, Y = 1010, pull = fl ? 0 : draw;
  const windC = { silhouette: "#FFEFD2", puppet: "#8A2E10", warli: CHALK, goldline: "#FFCE7A", manuscript: "#5A351B", type: "#fff" }[id];
  return (
    <SVG tf={`scale(${1 + ramp(t, 0, rel) * 0.05})`}>
      <g transform={`translate(${-cam * 0.25} 0)`}><P r="far" d="M-100 1330 L160 1130 L330 1240 L560 1090 L820 1250 L1050 1120 L1300 1260 L1600 1130 L1900 1330Z" /></g>
      <g transform={`translate(${-cam} 0)`}>
        <Ground y={1336} w={2800} />
        {[1250, 1750, 2300].map((x, i) => <g key={x} transform={`translate(${x} 1336) scale(${0.8 + i * 0.1}) skewX(${-wind * 7 - Math.sin(t * 3 + i) * 2})`}>{id === "warli" ? <><L w={9} d="M0 0 L0 -250" />{[...Array(9)].map((_, k) => <L key={k} w={6} d={`M0 ${-70 - k * 21} l${66 - k * 4} -46 M0 ${-70 - k * 21} l${-66 + k * 4} -46`} />)}</> : <><P r="wood" d="M-13 0 L-8 -170 L8 -170 L13 0Z" /><P r="leaf" d="M0 -140 C-120 -140 -130 -260 -60 -290 C-50 -370 60 -370 66 -290 C130 -260 116 -140 0 -140Z" /></>}</g>)}
        <g transform={`translate(${X} ${Y}) scale(${s})`}>
          <L w={18} c={id === "puppet" ? "#B3261B" : undefined} d={`M-20 -190 ${Array.from({ length: 8 }, (_, i) => `L${-50 - i * 26} ${-180 + i * 6 + Math.sin(t * 5 - i * 0.75) * (3 + i * 3)}`).join(" ")}`} />
          <P r="wood" d="M-72 -205 L-36 -216 L0 -50 L-34 -40Z" />{[0, 1, 2].map((i) => <L key={i} w={6} d={`M${-66 + i * 11} -208 L${-80 + i * 11} -268`} />)}
        </g>
        <Fig x={X} y={Y} s={s} who="arjuna" rods={!fl} pose={{ neck: [-4, -205], tilt: 0, eF: [112, -194], hF: [222, -190], eB: [Math.min(hx - 118, 60), -206 + (1 - draw) * 60], hB: [hx, -190], kF: [92, 130], fF: [118, 280], kB: [-72, 136], fB: [-122, 280] }} />
        <g transform={`translate(${X} ${Y}) scale(${s})`}>
          <Bow hx={hx} pull={pull} string={fl ? `M165 -484 Q ${165 + snap} -190 165 104` : `M${165 - pull * 24} -484 L${hx} -190 L${165 - pull * 24} 104`} />
          <g transform={`translate(${(fl ? 14 : hx) + ax / s} ${-190 + wy}) rotate(${tilt} 170 0) scale(.82 1)`}><Arrow /></g>
        </g>
      </g>
      {Array.from({ length: 14 }, (_, i) => { const y = 480 + random(`wy${i}`) * 760, x = ((random(`wx${i}`) * 1800 + t * (700 + random(`wv${i}`) * 500)) % 1900) - 400; return <path key={i} d={id === "warli" || id === "manuscript" ? `M${x} ${y} q 60 -40 120 0 t 120 0 q 40 -40 0 -46` : `M${x} ${y} q 120 -22 250 -4 t 190 -26`} fill="none" stroke={windC} strokeWidth={4} strokeLinecap="round" opacity={wind * 0.6} />; })}
    </SVG>
  );
};

const Seed: React.FC<{ len: number }> = ({ len }) => {
  const { t, id } = useS();
  const fall = ramp(t, 0.1, 0.9, 0, 1, Easing.in(Easing.quad)), g = ramp(t, 1.1, len, 0, 1, Easing.out(Easing.quad));
  const c = { silhouette: "#DCE9FF", puppet: "#8A2E10", warli: CHALK, goldline: "#D79B45", manuscript: "#5F7F92", type: "#fff" }[id];
  return (
    <SVG>
      {[150, 400, 660, 900].map((x, i) => <g key={x} transform={`translate(${x + Math.sin(t * 0.5 + i) * 26} ${330 + (i % 2) * 70})`}><P r={id === "puppet" ? "krishna" : id === "silhouette" ? "glass" : "far"} d="M-130 40 C-170 -20 -110 -70 -64 -46 C-40 -110 50 -104 62 -46 C120 -66 160 -10 120 40Z" /></g>)}
      {Array.from({ length: 34 }, (_, i) => { const y = 460 + ((random(`dy${i}`) * 850 + t * 620) % 850), x = 110 + random(`dx${i}`) * 860; return <line key={i} x1={x} x2={x - 5} y1={y} y2={y + 38} stroke={c} strokeWidth={5} strokeLinecap="round" opacity={0.55 * ramp(t, 0.6, 1.2)} />; })}
      <Ground y={1290} />
      <Plant g={g} />
      <g transform={`translate(540 ${480 + fall * 815}) rotate(${fall * 200})`} opacity={1 - ramp(g, 0, 0.1)}><P r="gold" d="M0 -30 C 24 -14 24 16 0 30 C -24 16 -24 -14 0 -30Z" /></g>
    </SVG>
  );
};

const End: React.FC<{ card: number; hi?: boolean; verse: string }> = ({ card, hi, verse }) => {
  const { t, id } = useS(), lit = ramp(t, 0.1, 1.1);
  const ray = { silhouette: "#FFD58A", puppet: "#B3441B", warli: CHALK, goldline: "#FFCE7A", manuscript: "#8A4A20", type: "#000" }[id];
  const col = { silhouette: "#FFD58A", puppet: "#FFF0C4", warli: CHALK, goldline: "#FFD58A", manuscript: "#4A2411", type: "#000" }[id];
  return (
    <>
      <SVG>
        <g opacity={lit * (id === "silhouette" ? 0.25 : 0.85)}>{Array.from({ length: 36 }, (_, i) => <line key={i} x1={540} x2={540} y1={590 - (i % 2) * 34} y2={520 - (i % 2) * 60 - Math.sin(t * 3 + i) * 10} stroke={ray} strokeWidth={6} strokeLinecap="round" transform={`rotate(${i * 10} 540 870)`} />)}</g>
        <Diya lit={lit} />
      </SVG>
      {id === "silhouette" && <Embers seed="en" n={40} />}
      <div style={{ position: "absolute", top: 1378, width: 1080, textAlign: "center", opacity: card, fontFamily: hi ? "'Nirmala UI','Noto Sans Devanagari'" : "Georgia, Gelasio, serif", color: col, textShadow: id === "manuscript" || id === "warli" ? "none" : "0 3px 10px #000" }}>
        <div style={{ fontWeight: 700, fontSize: 82 }}>{hi ? "श्रीमद्भगवद्गीता" : "Bhagavad Gita"}</div><div style={{ fontSize: 50, marginTop: 8 }}>{hi ? `अध्याय ${verse.split(".")[0]} · श्लोक ${verse.split(".")[1]}` : `Chapter ${verse.split(".")[0]} · Verse ${verse.split(".")[1]}`}</div>
      </div>
    </>
  );
};

// ---------- style 6: moving type ----------
const TYPE_BG: Record<string, [string, string, string]> = { hook: ["#FFC21A", "#14110F", "#E5301E"], field: ["#E5301E", "#FFF7E8", "#FFC21A"], intro: ["#2440D8", "#FFF7E8", "#FFC21A"], shlok: ["#FF8A1F", "#14110F", "#FFF7E8"], archer1: ["#FFF7E8", "#14110F", "#E5301E"], archer2: ["#14A38B", "#FFF7E8", "#FFE27A"], seed: ["#B9DD3B", "#14110F", "#E5301E"], end: ["#14110F", "#FFF7E8", "#FFC21A"] };
const KEY = /anxious|result|kurukshetra|arjuna|krishna|right|action|never|fruits|release|wind|reward|stop|work|task|whole|heart/i;
const TypeReel: React.FC<{ d: GitaProps }> = ({ d }) => {
  const frame = useCurrentFrame(), t = frame / useVideoConfig().fps;
  let li = d.scenes.findIndex((s) => t < s.end); if (li < 0) li = d.scenes.length - 1;
  const s = d.scenes[li], [bg, fg, ac] = TYPE_BG[s.id];
  const { txt, ws, groups } = groupWords(d, li);
  const done = t >= s.end;
  let gi = 0; groups.forEach((g, i) => { if (g.length && t >= ws[g[0]].s - 0.06) gi = i; });
  const g = groups[gi] ?? [], lt = t - s.start;
  const pop = (a: number) => { const k = ramp(t, a - 0.05, a + 0.13, 0, 1, Easing.out(Easing.back(2.2))); return k; };
  const icon: Record<string, React.ReactNode> = {
    hook: <g transform={`translate(540 470) rotate(${Math.sin(t * 5) * 6})`}><path d="M-190 170 L-190 -170 L190 -170 L190 170Z" fill="#fff" stroke={fg} strokeWidth={16} /><polyline points={`-140,110 -60,30 0,70 ${140},${-100 + Math.sin(t * 7) * 40}`} fill="none" stroke={ac} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" /></g>,
    field: <g transform={`translate(540 470) rotate(${t * 40})`} fill="none" stroke={fg}><circle r={180} strokeWidth={34} />{[0, 1, 2, 3].map((i) => <line key={i} x1={-165} x2={165} transform={`rotate(${i * 45})`} strokeWidth={18} />)}<circle r={36} fill={ac} strokeWidth={12} /></g>,
    intro: <g transform={`translate(540 700) rotate(${10 + Math.sin(t * 2) * 5}) scale(1.35)`}><path d="M0 0 C-120 -90 -110 -300 0 -370 C110 -300 120 -90 0 0Z" fill="#14A38B" /><ellipse cy={-235} rx={62} ry={80} fill={ac} /><ellipse cy={-228} rx={38} ry={50} fill="#14110F" /><path d="M0 60 L0 -150" stroke={fg} strokeWidth={10} /></g>,
    archer1: <g transform="translate(540 470)">{[190, 130, 70].map((r, i) => <circle key={r} r={r} fill={i % 2 ? "#fff" : ac} stroke={fg} strokeWidth={8} />)}<circle r={22} fill={fg} /></g>,
    archer2: <g transform={`translate(${-300 + Math.max(0, lt) * 330} ${470 - Math.max(0, lt - 2.4) * 60}) rotate(${-Math.max(0, lt - 2.4) * 9})`}><path d="M0 0 L380 0" stroke={fg} strokeWidth={22} /><path d="M370 -48 L470 0 L370 48Z" fill={ac} /><path d="M0 0 L-60 -50 L30 -50 L80 0 L30 50 L-60 50Z" fill={ac} /></g>,
    seed: <g transform="translate(540 680)"><path d={`M0 0 L0 ${-330 * ramp(lt, 0, 2.2)}`} stroke={fg} strokeWidth={24} strokeLinecap="round" />{[0, 1, 2, 3].map((i) => <path key={i} transform={`translate(0 ${-90 - i * 62}) rotate(${i % 2 ? 58 : -58}) scale(${Math.max(0.001, pop(s.start + 0.6 + i * 0.4))})`} d="M0 0 C-50 -50 -40 -130 0 -170 C40 -130 50 -50 0 0Z" fill={i % 2 ? ac : fg} />)}<path d="M-190 6 L190 6" stroke={fg} strokeWidth={20} strokeLinecap="round" /></g>,
    end: <g transform="translate(540 480)"><path transform={`scale(${1 + Math.max(0, Math.sin(t * 7)) * 0.1})`} d="M0 180 C-260 0 -190 -190 -70 -170 C-30 -164 -8 -130 0 -104 C8 -130 30 -164 70 -170 C190 -190 260 0 0 180Z" fill={ac} /></g>,
  };
  const F = "'Segoe UI Black','Arial Black',sans-serif";
  if (s.id === "shlok") {
    let k = 0; d.shlok.forEach((l, i) => { if (t >= l.s - 0.1) k = i; });
    const l = d.shlok[k], p = pop(l.s);
    return <AbsoluteFill style={{ background: [bg, "#2440D8", "#E5301E", "#14A38B"][k], justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}><g transform={`translate(540 940) rotate(${t * 8})`} opacity={0.16}>{Array.from({ length: 16 }, (_, i) => <path key={i} d="M0 0 L-90 -1300 L90 -1300Z" fill="#fff" transform={`rotate(${i * 22.5})`} />)}</g></svg>
      <div style={{ transform: `scale(${0.6 + p * 0.4})`, opacity: Math.min(1, p), width: 980, position: "relative", top: -40 }}>
        <div style={{ fontFamily: "'Nirmala UI','Noto Sans Devanagari'", fontWeight: 700, fontSize: 124, lineHeight: 1.35, color: "#fff", textShadow: "0 8px 0 rgba(0,0,0,.25)" }}>{l.text}</div>
        <div style={{ fontFamily: F, fontSize: 48, color: k ? "#FFE27A" : "#14110F", marginTop: 26 }}>{l.tr}</div>
      </div>
    </AbsoluteFill>;
  }
  return (
    <AbsoluteFill style={{ background: bg }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}><g transform={`translate(0 60)`}>{icon[s.id]}</g></svg>
      <div style={{ position: "absolute", top: 800, height: 720, left: 60, right: 60, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center", fontFamily: F, lineHeight: 1.02 }}>
        {done && s.id === "end" ? <><div style={{ fontSize: 122, color: ac }}>BHAGAVAD GITA</div><div style={{ fontSize: 66, color: fg, marginTop: 30 }}>2.47</div></>
          : g.map((i) => { const w = txt[i], k = pop(ws[i].s), key = KEY.test(w); return <div key={i} style={{ fontSize: Math.min(key ? 210 : 140, 930 / (Math.max(2, w.length) * 0.74)), color: key ? ac : fg, opacity: Math.min(1, k * 1.4), transform: `scale(${0.5 + k * 0.5}) rotate(${(1 - k) * (i % 2 ? 7 : -7)}deg)` }}>{w.toUpperCase()}</div>; })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- reel ----------
export const GitaStyled: React.FC<GitaProps & { styleId: StyleId }> = ({ styleId: id, ...d }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const fade = <AbsoluteFill style={{ background: "#000", opacity: ramp(t, d.duration - 0.5, d.duration) }} />;
  if (id === "type") return <AbsoluteFill><TypeReel d={d} />{fade}</AbsoluteFill>;
  const S = Object.fromEntries(d.scenes.map((s) => [s.id, s])) as Record<string, Scene>, X = 0.45;
  const shots: [string, number, number, React.ReactNode][] = [
    ["hook", 0, S.field.start, <Hook />],
    ["field", S.field.start, S.intro.start, <Field len={S.intro.start - S.field.start} />],
    ["shlok", S.intro.start, S.archer1.start, <Teach d={d} abs={t} />],
    ["archer", S.archer1.start, S.seed.start, <Archer rel={S.archer2.start + 1.2 - S.archer1.start} />],
    ["seed", S.seed.start, S.end.start, <Seed len={S.end.start - S.seed.start} />],
    ["end", S.end.start, d.duration + 1, <End hi={d.lang === "hi"} verse={d.ref} card={ramp(t, S.end.end - 0.1, S.end.end + 0.4)} />],
  ];
  const look = {
    silhouette: {}, goldline: { on: "#FFCE7A" },
    puppet: { on: "#FFC93A", box: "#4A120A" }, warli: { on: "#FFC46B", shadow: "none", top: 1425 },
    manuscript: { color: "#3B2110", on: "#A8321A", shadow: "none", top: 1420 },
  }[id];
  return (
    <AbsoluteFill style={{ background: "#05050F" }}>
      {shots.map(([k, a, b, el], i) => {
        if (t < a - 0.01 || t >= b + X) return null;
        const inn = i ? ramp(t, a, a + X) : 1, leaf = id === "manuscript";
        return (
          <Ctx.Provider key={k} value={{ id, t: t - a, prog: ramp(t, a + 0.1, a + (k === "hook" ? 1.1 : 1.7), 0, 1, Easing.inOut(Easing.quad)) }}>
            <AbsoluteFill style={leaf ? { transform: `translateY(${(1 - inn) * 1920}px)`, boxShadow: "0 -20px 60px rgba(0,0,0,.6)" } : { opacity: inn }}><Backdrop scene={k} /><AbsoluteFill style={{ clipPath: id === "warli" ? "inset(88px)" : leaf ? "inset(168px 70px 200px 70px)" : undefined }}>{el}</AbsoluteFill>{id === "silhouette" && k === "shlok" ? null : <Frame />}</AbsoluteFill>
          </Ctx.Provider>
        );
      })}
      <Captions d={d} look={look} />
      {fade}
    </AbsoluteFill>
  );
};
