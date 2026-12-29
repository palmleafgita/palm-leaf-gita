import React from "react";
import { AbsoluteFill, Audio, Easing, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, GitaProps, Scene, ramp } from "./Gita";
import { Arrow, Backdrop, Bow, Chariot, Ctx, D, Diya, Fig, Frame, Ground, Hook, Horse, L, P, Pose, Role, SVG, Who, taper, useS } from "./GitaStyles";

// Channel theme: palm-leaf manuscript. Each scene in the script names its artwork ("art").
type LScene = Scene & { art: string; names?: string[] };
const INK = "#3B2110", FAINT = "#A87B4A", RED = "#A8321A";
const T = { fontFamily: "Georgia, Gelasio, serif", fontWeight: 700, fill: INK } as const;

// ---------- poses (hip is 0,0; feet land at y=282 standing) ----------
const LEGS = { kF: [26, 140], fF: [30, 282], kB: [-22, 140], fB: [-28, 282] } as const;
const pose = (o: Partial<Pose>): Pose => ({ neck: [2, -205], eF: [56, -110], hF: [66, -20], eB: [-62, -110], hB: [-26, -24], ...(LEGS as unknown as Pose), ...o });
const SIT = (t: number, o: Partial<Pose> = {}): Pose => pose({ neck: [6, -198 + Math.sin(t * 1.5) * 2], tilt: 4, eF: [74, -104], hF: [150, -92], eB: [-20, -92], hB: [60, -36], kF: [128, 4], fF: [134, 146], kB: [100, 10], fB: [96, 146], ...o });
const TALK = (t: number): Pose => pose({ tilt: 2, eF: [92, -138], hF: [142, -222 + Math.sin(t * 2) * 8] });
const POINT = (t: number): Pose => pose({ neck: [10, -204], eF: [98, -172], hF: [204, -206 + Math.sin(t * 1.8) * 6] });
const NAMASTE = (t: number): Pose => pose({ neck: [10, -204], tilt: 8 + Math.sin(t * 1.3) * 2, eF: [74, -110], hF: [102, -184], eB: [62, -104], hB: [98, -180] });
const HOLD: Pose = pose({ eF: [66, -118], hF: [104, -150] });
const DOWN = (t: number): Pose => pose({ neck: [10, -200], tilt: 12 + Math.sin(t * 1.2) * 2 });

const Mace: React.FC = () => (<><P r="wood" d={taper([0, 40], [0, -150], 8, 8)} /><P r="gold" d="M0 -246 C46 -246 58 -206 44 -176 C32 -152 -32 -152 -44 -176 C-58 -206 -46 -246 0 -246Z" /><D d="M-46 -200 L46 -200" /><D d="M-40 -176 L40 -176" /><P r="gold" d="M-8 -244 L0 -276 L8 -244Z" /></>);
const Spear: React.FC<{ h?: number }> = ({ h = 420 }) => (<><P r="wood" d={taper([0, 0], [0, -h], 5, 5)} /><P r="gold" d={`M-13 ${-h} L0 ${-h - 52} L13 ${-h}Z`} /></>);
const Flag: React.FC<{ r: Role; h: number; k?: number }> = ({ r, h, k = 0 }) => {
  const { t } = useS(), f = (i: number) => Math.sin(t * 4 + k + i) * 7;
  return <><L w={6} d={`M0 0 L0 ${-h}`} /><P r={r} d={`M0 ${-h} Q 40 ${-h - 8 + f(0)} 104 ${-h + 14 + f(1)} L82 ${-h + 34 + f(1)} L104 ${-h + 56 + f(2)} Q 40 ${-h + 40 + f(0)} 0 ${-h + 56}Z`} /></>;
};
const SBow: React.FC = () => (<><P r="gold" d="M-6 -250 Q 50 -150 56 -20 Q 50 110 -6 210 Q 64 110 70 -20 Q 64 -150 -6 -250Z" /><L w={3} d="M-6 -250 L-6 210" /></>);
/** person holding something in the front hand */
const Armed: React.FC<{ x: number; y: number; s: number; flip?: boolean; who: Who; low?: Role; item: "mace" | "bow" | "spear"; t: number }> = ({ x, y, s, flip, who, low, item, t }) => (
  <g>
    <Fig x={x} y={y} s={s} flip={flip} who={who} low={low} pose={{ ...HOLD, neck: [2, -205 + Math.sin(t * 1.4 + x) * 3] }} />
    <g transform={`translate(${x + (flip ? -1 : 1) * 108 * s} ${y - 150 * s}) scale(${flip ? -s : s} ${s})`}>{item === "mace" ? <Mace /> : item === "bow" ? <SBow /> : <g transform="translate(0 432)"><Spear h={640} /></g>}</g>
  </g>
);
const Throne: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <P r="wood" d="M-96 20 L-112 -300 C-110 -372 -30 -400 -8 -430 C14 -400 40 -380 44 -330 L40 20Z" /><P r="cloth" d="M-74 -4 L-86 -286 C-80 -336 -30 -350 -10 -372 C8 -350 20 -336 22 -300 L22 -4Z" />
    <D d="M-66 -40 L-74 -270" /><D d="M8 -40 L8 -270" /><P r="gold" d="M-8 -430 a16 16 0 1 0 0.1 0Z" />
    <P r="gold" d="M-112 24 L92 24 L92 58 L-112 58Z" /><P r="wood" d="M-100 58 L80 58 L88 156 L-108 156Z" /><D d="M-84 106 L70 106" />
  </g>
);
const Glyph: React.FC<{ x: number; y: number; r: Role; k: number; s?: number }> = ({ x, y, r, k, s = 1 }) => {
  const { t } = useS();
  return <g transform={`translate(${x} ${y + Math.sin(t * 3 + k) * 2.5}) scale(${s})`}><L w={5} d="M30 34 L30 -62" /><P r="gold" d="M22 -60 L30 -84 L38 -60Z" /><P r={r} d="M-24 40 C-26 0 -14 -12 0 -12 C14 -12 26 0 24 40Z" /><P r="skin" d="M0 -46 a17 18 0 1 0 0.1 0Z" /><P r="gold" d="M-17 -36 L0 -62 L17 -36Z" /></g>;
};

// ---------- artwork ----------
const King: React.FC<{ ask?: boolean }> = ({ ask }) => {
  const { t } = useS();
  return (
    <g>
      <g transform="translate(300 1330)"><L w={8} d="M65 0 L65 -1000" /><P r="cloth2" d="M-200 -930 C-170 -1040 170 -1040 330 -930 Q 296 -904 262 -930 Q 228 -904 194 -930 Q 160 -904 126 -930 Q 92 -904 58 -930 Q 24 -904 -10 -930 Q -44 -904 -78 -930 Q -112 -904 -146 -930 Q -174 -908 -200 -930Z" /><D d="M-150 -958 Q 60 -1016 280 -958" /></g>
      <Throne x={410} y={1092} s={1.5} />
      <Fig x={410} y={1096} s={1.5} who="king" pose={SIT(t, { tilt: 4 + Math.sin(t * 0.9) * 5, hF: [152, -112 + Math.sin(t * 1.7) * 14] })} />
      {ask !== false && [0, 1, 2].map((i) => { const k = ramp(t, 1.4 + i * 0.7, 2 + i * 0.7); return <text key={i} {...T} fontSize={170 - i * 26} textAnchor="middle" x={790 - i * 24 + (i === 1 ? 110 : 0)} y={640 + i * 170} opacity={k * 0.9} fill={i ? INK : RED} transform={`rotate(${Math.sin(t * 1.3 + i) * 6} ${790} ${640 + i * 170})`}>?</text>; })}
    </g>
  );
};
const Soldiers: React.FC<{ x: number; flip?: boolean; low: Role; who: Who; t: number }> = ({ x, flip, low, who, t }) => (
  <>{[[0, 830, 0.52], [150, 850, 0.52], [-10, 1010, 0.62], [160, 1035, 0.62]].map(([dx, y, s], i) => <g key={i} transform={`translate(0 ${Math.abs(Math.sin(t * 3 + i)) * -5})`}><Armed t={t} x={x + (flip ? -dx : dx)} y={y + 100} s={s} flip={flip} who={who} low={low} item={i % 2 ? "spear" : "mace"} /></g>)}</>
);
const Armies: React.FC<{ split?: boolean; at?: [number, number] }> = ({ split, at = [1, 2] }) => {
  const { t } = useS(), inn = split ? 0 : (1 - ramp(t, 0, 1.6, 0, 1, Easing.out(Easing.cubic))) * 460, gap = split ? ramp(t, 0.6, 3, 0, 26) : 0;
  return (
    <g>
      <Ground y={1334} />
      <g transform={`translate(${-inn - gap} 0)`}>{[150, 290, 410].map((x, i) => <g key={x} transform={`translate(${x} ${760 - i * 12})`}><Flag r="violet" h={330 + (i % 2) * 70} k={i} /></g>)}<Soldiers t={t} x={190} low="violet" who="duryo" /></g>
      <g transform={`translate(${inn + gap} 0)`}>{[640, 760, 880].map((x, i) => <g key={x} transform={`translate(${x} ${760 - i * 12})`}><Flag r="cloth" h={330 + ((i + 1) % 2) * 70} k={i + 3} /></g>)}<Soldiers t={t} x={890} flip low="cloth" who="arjuna" /></g>
      {split && <>
        <path d="M540 336 L512 440 L566 560 L508 730 L572 900 L516 1070 L560 1210 L534 1336" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ramp(t, 0.4, 2.4)} fill="none" stroke={RED} strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" opacity={ramp(t, 0.3, 0.5)} />
        <text {...T} fontSize={62} textAnchor="middle" x={290} y={312} opacity={ramp(t, at[0], at[0] + 0.4)}>my sons</text>
        <text {...T} fontSize={62} textAnchor="middle" x={784} y={312} opacity={ramp(t, at[1], at[1] + 0.4)}>Pandu’s sons</text>
      </>}
    </g>
  );
};
const Vision: React.FC = () => {
  const { t } = useS(), k = ramp(t, 0.5, 1.8);
  return (
    <g>
      <Throne x={262} y={1132} s={1.12} /><Fig x={262} y={1136} s={1.12} who="king" pose={SIT(t)} />
      <Fig x={770} y={1050} s={0.98} flip who="sanjaya" pose={TALK(t)} />
      <g opacity={k} transform={`translate(560 486) scale(${0.7 + 0.3 * k})`}>
        <P r="paper" d="M-330 0 a330 218 0 1 0 660 0 a330 218 0 1 0 -660 0Z" /><ellipse rx={308} ry={197} fill="none" stroke={INK} strokeWidth={2} />
        {[-210, -140, -70].map((x, i) => <g key={x}><g transform={`translate(${x - 12} 40) scale(.6)`}><Flag r="violet" h={240 + (i % 2) * 40} k={i} /></g><Glyph x={x} y={90 - (i % 2) * 22} r="violet" k={i} s={1.05} /></g>)}
        {[70, 140, 210].map((x, i) => <g key={x}><g transform={`translate(${x - 12} 40) scale(.6)`}><Flag r="cloth" h={240 + (i % 2) * 40} k={i + 4} /></g><Glyph x={x} y={90 - (i % 2) * 22} r="cloth" k={i + 4} s={1.05} /></g>)}
        <L w={4} d="M-230 134 L236 134" />
      </g>
      {[0, 1, 2].map((i) => <circle key={i} cx={742 - i * 22} cy={750 - i * 4 - i * 14} r={8 + i * 5} fill="#F1DFB6" stroke={INK} strokeWidth={3.5} opacity={ramp(t, 0.2 + i * 0.15, 0.4 + i * 0.15)} />)}
      <Ground y={1334} />
    </g>
  );
};
const Spears: React.FC<{ flags?: boolean }> = ({ flags }) => {
  const { t } = useS(), R: Role[] = ["cloth", "krishna", "green", "cloth2", "violet", "skin"];
  return (
    <g>
      <clipPath id="gnd"><rect width={1080} height={1330} /></clipPath><g clipPath="url(#gnd)">{Array.from({ length: flags ? 6 : 13 }, (_, i) => { const k = ramp(t, 0.15 + i * (flags ? 0.5 : 0.13), 0.9 + i * (flags ? 0.5 : 0.13), 0, 1, Easing.out(Easing.back(1.3))), x = flags ? 520 + i * 74 : 520 + i * 37; return <g key={i} transform={`translate(${x} ${1250 + (1 - k) * 1000}) rotate(${Math.sin(t * 1.4 + i) * 1.4})`}>{flags || i % 4 === 1 ? <Flag r={flags ? R[i] : "cloth"} h={620 + (i % 3) * 120} k={i} /> : <Spear h={560 + random(`q${i}`) * 260} />}</g>; })}</g>
      {[556, 652, 748, 844, 940].map((x, i) => <g key={x} opacity={ramp(t, 0.4 + i * 0.15, 0.8 + i * 0.15)}><Glyph x={x} y={1262} r={i % 2 ? "krishna" : "cloth"} k={i} s={1.75} /></g>)}
      <Fig x={262} y={1000} s={1.18} who="duryo" pose={flags ? POINT(t) : DOWN(t)} />
      {!flags && <g transform="translate(338 1330) scale(1.1)"><g transform="translate(0 -40)"><Mace /></g></g>}
      <Ground y={1334} />
    </g>
  );
};
const Vyuha: React.FC<{ cmd?: boolean }> = ({ cmd }) => {
  const { t } = useS(); let n = 0;
  return (
    <g>
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 - r }, (_, c) => { const i = n++; return <g key={i} opacity={ramp(t, 0.2 + r * 0.32, 0.6 + r * 0.32)}><Glyph x={618 + (c - (5 - r) / 2) * 116} y={374 + r * 108} r={(["cloth", "krishna"] as Role[])[r % 2]} k={i} s={1.05} /></g>; }))}
      {cmd && <g opacity={ramp(t, 3, 3.6)}><Armed t={t} x={600} y={1082} s={0.86} flip who="hero" low="cloth" item="bow" /></g>}
      {cmd ? <><Fig x={212} y={1066} s={0.94} who="duryo" pose={POINT(t)} /><Fig x={880} y={1066} s={0.94} flip who="drona" pose={DOWN(t)} /></>
        : <><Fig x={200} y={1044} s={1.02} who="duryo" pose={POINT(t)} /><Fig x={880} y={1044} s={1.02} flip who="drona" pose={pose({ tilt: -4 })} /></>}
      <Ground y={1334} />
    </g>
  );
};
const Duo: React.FC<{ a: Who; b: Who; pa: Pose; pb: Pose; full?: boolean }> = ({ a, b, pa, pb, full }) => full
  ? <g><Fig x={290} y={978} s={1.26} who={a} pose={pa} /><Fig x={790} y={978} s={1.26} flip who={b} pose={pb} /><Ground y={1334} /></g>
  : <g><Fig x={366} y={672} s={0.8} who={a} pose={pa} /><Fig x={716} y={672} s={0.8} flip who={b} pose={pb} /><L w={5} d="M150 908 Q 540 890 930 908" /></g>;
const Count: React.FC = () => {
  const { t } = useS();
  const col = (x0: number, n: number, r: Role, at: number) => Array.from({ length: n }, (_, i) => { const k = ramp(t, at + i * 0.13, at + 0.3 + i * 0.13, 0, 1, Easing.out(Easing.back(1.6))); return <g key={`${r}${i}`} transform={`translate(${x0 + (i % 3) * 132} ${570 + Math.floor(i / 3) * 178}) scale(${Math.max(0.001, k)})`}><Flag r={r} h={140} k={i} /></g>; });
  return (
    <g>
      <L w={4} d="M540 270 L540 1290" />
      <text {...T} fontSize={150} textAnchor="middle" x={302} y={370} opacity={ramp(t, 0.5, 0.9)}>11</text><text {...T} fontSize={150} textAnchor="middle" x={780} y={370} fill={RED} opacity={ramp(t, 2.4, 2.8)}>7</text>
      {col(130, 11, "violet", 0.3)}{col(608, 7, "cloth", 2.2)}
      <text {...T} fontSize={52} textAnchor="middle" x={302} y={1286}>Kauravas</text><text {...T} fontSize={52} textAnchor="middle" x={780} y={1286}>Pandavas</text>
    </g>
  );
};
const LessonBow: React.FC = () => {
  const { t } = useS(), rel = 3.4, f = Math.max(0, t - rel), dr = ramp(t, 0.6, 2.6, 0.1, 1), fl = f > 0;
  const hx = fl ? -30 : 196 - 182 * dr, s = 0.9, X = 452, Y = 1076, ax = Math.min(f * 1500, 236);
  return (
    <g>
      <g transform="translate(906 905)">{[112, 78, 44, 16].map((r, i) => <P key={r} r={i % 2 ? "white" : "cloth"} d={`M${-r * 0.5} 0 a${r * 0.5} ${r} 0 1 0 ${r} 0 a${r * 0.5} ${r} 0 1 0 ${-r} 0Z`} />)}<L w={12} d="M-10 112 L-44 428 M10 112 L44 428" /></g>
      <Fig x={176} y={1040} s={1.04} who="drona" pose={POINT(t)} />
      <Fig x={X} y={Y} s={s} who="hero" low="cloth" pose={{ neck: [-4, -205], tilt: 0, eF: [112, -194], hF: [222, -190], eB: [Math.min(hx - 118, 60), -206 + (1 - dr) * 60], hB: [hx, -190], kF: [92, 130], fF: [118, 280], kB: [-72, 136], fB: [-122, 280] }} />
      <g transform={`translate(${X} ${Y}) scale(${s})`}><Bow hx={hx} pull={fl ? 0 : dr} string={fl ? "M165 -484 Q 165 -190 165 104" : `M${165 - dr * 24} -484 L${hx} -190 L${165 - dr * 24} 104`} /><g transform={`translate(${(fl ? 14 : hx) + ax / s * 0.72} -190) scale(.82 1)`}><Arrow /></g></g>
      <Ground y={1334} />
    </g>
  );
};
const Tally: React.FC = () => {
  const { t } = useS();
  return (
    <g>
      {Array.from({ length: 20 }, (_, i) => { const g = Math.floor(i / 5), m = i % 5, k = ramp(t, 0.6 + i * 0.2, 0.75 + i * 0.2), x = 560 + (g % 2) * 220, y = 330 + Math.floor(g / 2) * 250; const [x1, y1, x2, y2] = m < 4 ? [x + m * 40, y, x + m * 40 - 6, y + 170] : [x - 30, y + 130, x + 156, y + 34]; return k > 0 && <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * k} y2={y1 + (y2 - y1) * k} stroke={m === 4 ? RED : INK} strokeWidth={13} strokeLinecap="round" />; })}
      <Fig x={270} y={1000} s={1.18} who="duryo" pose={POINT(t)} />
      {[556, 652, 748, 844, 940].map((x, i) => <Glyph key={x} x={x} y={1262} r={i % 2 ? "krishna" : "cloth"} k={i} s={1.75} />)}
      <Ground y={1334} />
    </g>
  );
};
const LOWS: Role[] = ["cloth", "green", "cloth2", "krishna", "violet", "wood"];
const Heroes: React.FC<{ names: string[]; times: number[] }> = ({ names, times }) => {
  const { t } = useS(), six = names.length > 3, s = six ? 0.86 : 1.08;
  const it = ["bow", "mace", "bow", "spear", "bow", "mace"] as const;
  return (
    <g>{names.map((n, i) => {
      const k = ramp(t, 0.2 + i * 0.35, 0.8 + i * 0.35), nm = ramp(t, times[i] - 0.15, times[i] + 0.15), x = six ? 200 + (i % 3) * 312 : 196 + i * 302, y = six ? 562 + Math.floor(i / 3) * 520 : 930;
      return <g key={n} opacity={k} transform={`translate(0 ${(1 - k) * 60})`}><g transform={six ? `translate(${x} ${y}) scale(.72) translate(${-x} ${-y})` : ""}><Armed t={t} x={x} y={y} s={s} who={i % 2 ? "hero" : "arjuna"} low={LOWS[i]} item={six && it[i] === "spear" ? "mace" : it[i]} /></g><text {...T} fontSize={six ? 35 : 44} opacity={nm} textAnchor="middle" x={six ? x + 12 : x + 24} y={six ? y + 236 : 1316} fill={t < times[i] + 0.9 ? RED : INK}>{n}</text></g>;
    })}</g>
  );
};
const Loom: React.FC = () => {
  const { t } = useS(), k = ramp(t, 0.2, 3.6, 0.75, 1.5, Easing.inOut(Easing.quad));
  return (
    <g>
      <g opacity={0.55} transform={`translate(660 1334) scale(${k}) translate(-660 -1334)`}><Armed t={t} x={660} y={1052} s={1} flip who="hero" low="cloth" item="bow" /></g>
      <Fig x={236} y={1130} s={0.72} who="duryo" pose={pose({ neck: [-14, -204], tilt: -16, eF: [40, -150], hF: [92, -214 + Math.sin(t * 9) * 3] })} />
      <Ground y={1334} />
    </g>
  );
};
const Row: React.FC<{ n: number; y: number; s: number; delay?: number; lone?: boolean; bows?: boolean }> = ({ n, y, s, delay = 0, lone, bows }) => {
  const { t } = useS(), mid = (n - 1) / 2, step = 744 / Math.max(1, n - 1);
  return <>{Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid)).map((i) => {
    const c = i === mid, k = c && lone ? 1 : ramp(t, delay + Math.abs(i - mid) * 0.35, delay + 0.5 + Math.abs(i - mid) * 0.35);
    return <g key={i} opacity={k} transform={`translate(${(i - mid) * (1 - k) * 90} 0)`}><Armed t={t} x={128 + i * step} y={y} s={c && lone ? s * 1.16 : s} who={i % 2 ? "hero" : "arjuna"} low={LOWS[i % 6]} item={bows || c ? "bow" : i % 2 ? "mace" : "spear"} /></g>;
  })}</>;
};
const Arrive: React.FC = () => {
  const { t } = useS(), dx = (1 - ramp(t, 0, 3, 0, 1, Easing.out(Easing.cubic))) * -900;
  const ch = (Chariot as unknown as (p: { x: number; y: number }) => { back: React.ReactNode; front: React.ReactNode })({ x: 352, y: 1330 });
  return (
    <g>
      <g transform={`translate(${dx - 4} 434) scale(.68)`}><g transform="translate(120 0)">{ch.back}<Fig x={340} y={1008} s={0.92} who="hero" low="cloth2" pose={TALK(t)} />{ch.front}<Horse x={866} y={1318} s={0.8} phase={1.4} /><Horse x={820} y={1332} s={0.88} phase={0} /></g></g>
      <g transform="translate(968 1040) scale(-1 1)"><Flag r="cloth" h={520} /></g>
      <Fig x={888} y={1062} s={0.96} flip who="arjuna" pose={NAMASTE(t)} />
      <Ground y={1334} />
    </g>
  );
};

const Art: React.FC<{ s: LScene; d: GitaProps; i: number }> = ({ s, d, i }) => {
  const { t } = useS();
  const at = (w: string, n = 0) => { const h = d.words.filter((x) => x.l === i && x.w.toLowerCase().startsWith(w)); return h[n] ? h[n].s - s.start : 1 + n; };
  switch (s.art) {
    case "king": return <King />;
    case "armies": return <Armies />;
    case "split": return <Armies split at={[at("my"), at("pandu")]} />;
    case "vision": return <Vision />;
    case "spears": return <Spears />;
    case "flags": return <Spears flags />;
    case "vyuha": return <Vyuha />;
    case "vyuhaCmd": return <Vyuha cmd />;
    case "rival": return <g><Armed t={t} x={800} y={978} s={1.22} flip who="hero" low="cloth" item="bow" /><Fig x={262} y={978} s={1.22} who="drona" pose={DOWN(t)} />{[430, 540, 640].map((x, k) => <g key={x} transform={`translate(${x} 1330)`} opacity={0.8}><Flag r="cloth" h={820 + (k % 2) * 130} k={k} /></g>)}<Ground y={1334} /></g>;
    case "point": return <Duo full a="duryo" b="drona" pa={POINT(t)} pb={DOWN(t)} />;
    case "count": return <Count />;
    case "lessonBow": return <LessonBow />;
    case "tally": return <Tally />;
    case "heroes": return <Heroes names={s.names!} times={s.names!.map((n) => at(n.toLowerCase().slice(0, 4)))} />;
    case "loom": return <Loom />;
    case "allies": return <g><Row n={5} y={1010} s={0.98} delay={0.7} lone /><Ground y={1334} /></g>;
    case "arrive": return <Arrive />;
    case "kingAsk": return <g><Throne x={360} y={778} s={0.8} /><Fig x={360} y={780} s={0.8} who="king" pose={SIT(t)} /><Fig x={736} y={672} s={0.8} flip who="sanjaya" pose={NAMASTE(t)} /><L w={5} d="M150 908 Q 540 890 930 908" /></g>;
    case "duryoDrona": return <Duo a="duryo" b="drona" pa={TALK(t)} pb={pose({ tilt: 0 })} />;
    case "dronaDuryo": return <Duo a="drona" b="duryo" pa={DOWN(t)} pb={POINT(t)} />;
    case "archers": return <g><Row n={3} y={690} s={0.76} bows /><L w={5} d="M110 908 Q 540 890 970 908" /></g>;
    case "row": return <g><Row n={5} y={690} s={0.76} /><L w={5} d="M110 908 Q 540 890 970 908" /></g>;
    case "diya": return <Diya lit={ramp(t, 0.1, 1)} />;
  }
  return null;
};

export const GitaLeaf: React.FC<GitaProps> = (d) => {
  const t = useCurrentFrame() / useVideoConfig().fps, X = 0.45, five = d.shlok.length > 4;
  const [ch, vs] = d.ref.split(".");
  return (
    <AbsoluteFill style={{ background: "#2A170A" }}>
      {(d.scenes as LScene[]).map((s, i) => {
        const a = i ? s.start : 0, last = i === d.scenes.length - 1, b = last ? d.duration + 1 : s.end;
        if (t < a - 0.01 || t >= b + X) return null;
        const inn = i ? ramp(t, a, a + X) : 1, sh = s.id === "shlok", lt = t - a, card = last ? ramp(t, s.end - 0.05, s.end + 0.4) : 0;
        // the first scene opens part-drawn, so the very first frame is never blank
        const prog = i ? ramp(lt, 0.1, 1.5) : ramp(lt, 0, 0.8, 0.74, 1);
        const pic = <Art s={s} d={d} i={i} />;
        return (
          <Ctx.Provider key={i} value={{ id: "manuscript", t: lt, prog }}>
            <AbsoluteFill style={{ transform: `translateY(${(1 - inn) * 1920}px)`, boxShadow: "0 -20px 60px rgba(0,0,0,.6)" }}>
              <Backdrop scene={sh ? "shlok" : last || ["count", "tally", "heroes", "desk", "vision"].includes(s.art) ? "end" : "archer"} />
              <AbsoluteFill style={{ clipPath: "inset(168px 70px 200px 70px)" }}>
                {s.art === "desk" ? <AbsoluteFill style={{ transform: "scale(.93)", transformOrigin: "50% 1334px" }}><Hook sym="★" /></AbsoluteFill> : <SVG tf={sh || last ? undefined : `scale(${1 + Math.min(lt, 9) * 0.004})`}>
                  {last && <g opacity={ramp(lt, 0.1, 1)}>{Array.from({ length: 36 }, (_, k) => <line key={k} x1={540} x2={540} y1={590 - (k % 2) * 34} y2={520 - (k % 2) * 60 - Math.sin(t * 3 + k) * 10} stroke="#8A4A20" strokeWidth={6} strokeLinecap="round" transform={`rotate(${k * 10} 540 870)`} />)}</g>}
                  {pic}
                </SVG>}
              </AbsoluteFill>
              {sh && <div style={{ position: "absolute", top: five ? 945 : 985, width: 1080, textAlign: "center" }}>
                {d.shlok.map((l, k) => { const on = ramp(t, l.s - 0.25, l.s + 0.3), live = (t >= l.s - 0.1 && t < l.e) || t >= d.shlok[d.shlok.length - 1].e; return (
                  <div key={k} style={{ opacity: on * (live ? 1 : 0.6), marginBottom: five ? 8 : 16 }}>
                    <div style={{ fontFamily: "'Nirmala UI','Noto Sans Devanagari'", fontWeight: 700, fontSize: five ? (k ? 64 : 50) : 72, lineHeight: 1.35, color: five && !k ? RED : "#4A2411" }}>{l.text}</div>
                    <div style={{ fontFamily: "Georgia, Gelasio, serif", fontStyle: "italic", fontSize: five ? 34 : 38, color: "#5A351B" }}>{l.tr}</div>
                  </div>); })}
              </div>}
              {last && <div style={{ position: "absolute", top: 1390, width: 1080, textAlign: "center", opacity: card, fontFamily: "Georgia, Gelasio, serif", color: "#4A2411" }}><div style={{ fontWeight: 700, fontSize: 82 }}>Bhagavad Gita</div><div style={{ fontSize: 50, marginTop: 8 }}>Chapter {ch} · Verse {vs}</div></div>}
              <Frame />
              {!last && <div style={{ position: "absolute", top: 186, width: 1080, textAlign: "center", fontFamily: "Georgia, Gelasio, serif", fontSize: 38, letterSpacing: 2, color: "#5A351B" }}>Bhagavad Gita · {d.ref}</div>}
            </AbsoluteFill>
          </Ctx.Provider>
        );
      })}
      <Captions d={d} look={{ color: INK, on: RED, shadow: "none", top: 1430 }} />
      <AbsoluteFill style={{ background: "#000", opacity: ramp(t, d.duration - 0.4, d.duration) }} />
      <Audio src={staticFile(`${d.slug}/voice-${d.lang}.wav`)} /><Audio src={staticFile(`${d.slug}/music-${d.lang}.wav`)} volume={0.6} />
    </AbsoluteFill>
  );
};
