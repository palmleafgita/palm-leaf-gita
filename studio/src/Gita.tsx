import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

// Cinematic Bhagavad Gita Short. Data comes from make_gita.py.
export type Scene = { id: string; say: string; start: number; end: number };
type Word = { w: string; s: number; e: number; l: number };
export type GitaProps = {
  slug: string; lang: "hi" | "en"; ref: string; duration: number;
  scenes: Scene[]; words: Word[]; shlok: { text: string; tr?: string; s: number; e: number }[];
};

const GOLD = "#FFD58A";
const DEVA = "'Nirmala UI','Noto Sans Devanagari', sans-serif";
const SERIF = "Georgia, Gelasio, 'Times New Roman', serif";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const useT = () => useCurrentFrame() / useVideoConfig().fps;
export const ramp = (t: number, a: number, b: number, from = 0, to = 1, easing = Easing.inOut(Easing.cubic)) =>
  interpolate(t, [a, b], [from, to], { ...clamp, easing });

// ---------- atmosphere ----------
export const Embers: React.FC<{ n?: number; seed: string; color?: string }> = ({ n = 36, seed, color = "#FFC46B" }) => {
  const t = useT();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {Array.from({ length: n }, (_, i) => {
        const r = (k: string) => random(`${seed}${k}${i}`);
        const y = 1920 - ((r("y") * 1920 + t * (30 + r("v") * 70)) % 1980);
        const x = r("x") * 1080 + Math.sin(t * (0.4 + r("w")) + i) * 45;
        return <circle key={i} cx={x} cy={y} r={1.5 + r("r") * 4} fill={color} opacity={(0.2 + 0.6 * r("o")) * (0.6 + 0.4 * Math.sin(t * 3 + i * 2))} />;
      })}
    </svg>
  );
};

export const Rain: React.FC<{ n?: number; opacity?: number }> = ({ n = 70, opacity = 0.3 }) => {
  const t = useT();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", opacity }}>
      {Array.from({ length: n }, (_, i) => {
        const v = 1300 + random(`rv${i}`) * 900;
        const y = ((random(`ry${i}`) * 2100 + t * v) % 2100) - 120;
        const x = random(`rx${i}`) * 1150 - y * 0.05;
        return <line key={i} x1={x} y1={y} x2={x - 5} y2={y + 70 + random(`rl${i}`) * 50} stroke="#CFE2FF" strokeWidth={2} opacity={0.3 + random(`ro${i}`) * 0.6} />;
      })}
    </svg>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill style={{
    background: "linear-gradient(180deg, rgba(4,5,16,.62) 0%, transparent 24%, transparent 55%, rgba(4,5,16,.86) 88%), radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(3,4,12,.6) 100%)",
  }} />
);

const Photo: React.FC<{ src: string; p: number; from: number[]; to: number[]; origin?: string }> = ({ src, p, from, to, origin = "50% 50%" }) => {
  const m = (i: number) => from[i] + (to[i] - from[i]) * p;
  return <Img src={staticFile(src)} style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: origin, transform: `translate(${m(1)}px, ${m(2)}px) scale(${m(0)})` }} />;
};

// ---------- drawn scenes ----------
const Sun: React.FC<{ cx: number; cy: number; r: number; id: string }> = ({ cx, cy, r, id }) => (
  <>
    <defs>
      <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFE9B0" stopOpacity=".95" /><stop offset=".3" stopColor="#FFB04A" stopOpacity=".55" /><stop offset="1" stopColor="#FF7A2B" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3CF" /><stop offset=".55" stopColor="#FFC765" /><stop offset="1" stopColor="#F4732C" /></linearGradient>
    </defs>
    <circle cx={cx} cy={cy} r={r * 2.5} fill={`url(#${id}g)`} />
    <circle cx={cx} cy={cy} r={r} fill={`url(#${id}s)`} />
  </>
);

const Feather: React.FC<{ sway: number }> = ({ sway }) => {
  // stem runs from (0,0) up to the eye at (0,-470)
  const barbs = [];
  for (let i = 0; i < 74; i++) {
    const k = i / 73, y = -110 - k * 400;
    const len = 34 + 118 * Math.sin(Math.PI * Math.min(1, 0.1 + k * 0.8)) ** 0.9;
    for (const s of [-1, 1]) {
      const lift = 60 + k * 70;
      barbs.push(<path key={`${i}${s}`} d={`M0 ${y} Q ${s * len * 0.55} ${y - lift * 0.35} ${s * len} ${y - lift}`} fill="none"
        stroke={["#1F8A6D", "#2BB38A", "#7FB347", "#C9A64B"][(i + (s > 0 ? 1 : 0)) % 4]} strokeWidth={3} opacity={0.85} />);
    }
  }
  return (
    <g transform={`rotate(${sway})`}>
      {barbs}
      <path d="M0 40 Q 7 -220 0 -500" fill="none" stroke="#E9D59A" strokeWidth={6} strokeLinecap="round" />
      <ellipse cx={0} cy={-478} rx={86} ry={108} fill="#B98B2E" />
      <ellipse cx={0} cy={-472} rx={70} ry={90} fill="#2FB58B" />
      <ellipse cx={0} cy={-462} rx={52} ry={66} fill="#18A7C9" />
      <path d="M0 -418 C -46 -432 -44 -506 -12 -500 Q 0 -488 12 -500 C 44 -506 46 -432 0 -418Z" fill="#1B1F6B" />
    </g>
  );
};

const ShlokScene: React.FC<{ d: GitaProps }> = ({ d }) => {
  const t = useT();
  const s = d.scenes.find((x) => x.id === "intro")!;
  const glow = 0.75 + 0.25 * Math.sin(t * 1.4);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 33%, #7A4316 0%, #35193A 38%, #0B0B24 78%)" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs><radialGradient id="halo"><stop offset="0" stopColor="#FFE3A0" stopOpacity=".85" /><stop offset=".45" stopColor="#FFB14A" stopOpacity=".28" /><stop offset="1" stopColor="#FFB14A" stopOpacity="0" /></radialGradient></defs>
        <g transform={`translate(540 560) rotate(${t * 3})`} opacity={0.13 * glow + 0.05}>
          {Array.from({ length: 24 }, (_, i) => <path key={i} d="M0 0 L -48 -1500 L 48 -1500Z" fill="#FFD58A" transform={`rotate(${i * 15})`} />)}
        </g>
        <circle cx={540} cy={560} r={520} fill="url(#halo)" opacity={glow} />
        <g transform="translate(540 560)" stroke={GOLD} fill="none" opacity={0.5}>
          <circle r={352} strokeWidth={3} /><circle r={372} strokeWidth={1.5} />
          <g transform={`rotate(${-t * 5})`}>{Array.from({ length: 36 }, (_, i) => <circle key={i} cx={0} cy={-362} r={4} fill={GOLD} stroke="none" transform={`rotate(${i * 10})`} />)}</g>
        </g>
        <g transform={`translate(540 850) scale(${ramp(t, s.start - 0.4, s.start + 2, 0.86, 1)})`}><Feather sway={7 + Math.sin(t * 1.1) * 4} /></g>
      </svg>
      <Embers seed="sh" n={44} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, transparent 45%, rgba(6,6,20,.75) 65%)" }} />
      <div style={{ position: "absolute", top: 985, width: 1080, textAlign: "center" }}>
        {d.shlok.map((l, i) => {
          const on = ramp(t, l.s - 0.25, l.s + 0.35), live = t >= l.s - 0.1 && t < l.e;
          return (
            <div key={i} style={{ opacity: on * (live || t >= d.shlok[3].e ? 1 : 0.62), transform: `translateY(${(1 - on) * 26}px)`, marginBottom: d.lang === "en" ? 14 : 24 }}>
              <div style={{ fontFamily: DEVA, fontWeight: 700, fontSize: 74, lineHeight: 1.35, color: live ? "#FFF1CC" : GOLD, textShadow: `0 0 ${live ? 44 : 16}px rgba(255,180,70,.75), 0 4px 10px #000` }}>{l.text}</div>
              {d.lang === "en" && <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 38, color: "#EADFC8", textShadow: "0 2px 8px #000" }}>{l.tr}</div>}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const INK = "#120B18";
const ArcherScene: React.FC<{ d: GitaProps }> = ({ d }) => {
  const t = useT();
  const a = d.scenes.find((x) => x.id === "archer1")!, b = d.scenes.find((x) => x.id === "archer2")!;
  const rel = b.start + 1.0;                               // moment of release
  const draw = ramp(t, a.start, a.start + 1.8, 0.15, 1);
  const f = Math.max(0, t - rel), flown = f > 0;
  const snap = flown ? Math.exp(-f * 7) * Math.cos(f * 60) * 14 : 0;
  const hx = flown ? 440 - Math.min(1, f * 6) * 34 : 650 - 205 * draw, hy = 872;   // drawing hand
  const ax = flown ? 1500 * (1 - Math.exp(-f * 1.1)) + 90 * f : 0;
  const cam = flown ? ramp(f, 0.05, 1.9, 0, 1) : 0;         // camera follows the arrow
  const camX = cam * 1330 + (flown ? 62 * Math.max(0, f - 1.2) : 0);
  const windY = flown ? -150 * ramp(f, 1.0, 3.6) : 0, tilt = flown ? -13 * ramp(f, 0.9, 2.4) + Math.sin(f * 9) * 1.6 * ramp(f, 0.8, 1.5) : 0;
  const zoom = 1.02 + 0.06 * ramp(t, a.start, rel);
  const scarf = Array.from({ length: 9 }, (_, i) => `${470 - i * 32},${868 + i * 7 + Math.sin(t * 5 - i * 0.75) * (3 + i * 3.4)}`);
  const wind = ramp(f, 0.7, 1.8);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #1B1538 0%, #5A2745 30%, #C8552F 58%, #F09A45 70%)" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", transform: `scale(${zoom})` }}>
        <g transform={`translate(${-camX * 0.12} 0)`}><Sun cx={600} cy={900} r={330} id="as" /></g>
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={((i * 420 + t * 26 - camX * 0.2 + 3000) % 1900) - 300} cy={430 + i * 95} rx={330} ry={16 + i * 3} fill="#FFCE94" opacity={0.16} />
        ))}
        <path transform={`translate(${-camX * 0.25} 0)`} d="M-100 1290 L160 1130 L330 1240 L560 1090 L820 1250 L1050 1120 L1300 1260 L1600 1130 L1900 1290 L1900 1950 L-100 1950Z" fill="#7B3140" opacity={0.75} />
        <g transform={`translate(${-camX} 0)`}>
          <path d="M-200 1335 Q 500 1300 1100 1345 T 2900 1330 L2900 1980 L-200 1980Z" fill={INK} />
          {Array.from({ length: 90 }, (_, i) => {
            const x = -150 + i * 31 + random(`g${i}`) * 20, h = 26 + random(`h${i}`) * 50, bend = 8 + wind * 26 + Math.sin(t * 3 + i * 0.6) * 9;
            return <path key={i} d={`M${x} 1345 Q ${x + 3} ${1345 - h * 0.6} ${x + bend} ${1345 - h}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />;
          })}
          {/* archer */}
          <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <polyline points={scarf.join(" ")} fill="none" strokeWidth={24} />
            <path d="M428 1062 L330 1325 L392 1332 L487 1130 L610 1332 L676 1325 L560 1062Z" strokeWidth={18} />
            <path d="M425 1050 Q 372 1190 398 1232 Q 480 1168 586 1226 Q 612 1170 560 1050Z" strokeWidth={10} />
            <path d="M322 1340 L396 1340 L390 1318 L330 1318Z M606 1340 L704 1340 Q 690 1318 616 1318Z" strokeWidth={8} />
            <path d="M432 862 Q 500 838 556 866 Q 572 960 552 1066 L 436 1066 Q 446 960 432 862Z" strokeWidth={10} />
            <path d="M478 860 L480 806 L526 806 L530 860Z" />
            <ellipse cx={506} cy={782} rx={42} ry={50} strokeWidth={2} />
            <path d="M544 772 l14 20 l-14 6Z" strokeWidth={3} />
            <path d="M458 762 L556 762 L548 722 L532 738 L512 690 L490 738 L468 720Z" strokeWidth={5} />
            <path d="M466 765 Q 442 800 456 846 L486 830Z" />
            <path d="M392 838 L428 826 L470 1010 L436 1022Z" strokeWidth={6} />
            {[0, 1, 2].map((i) => <path key={i} d={`M${398 + i * 11} 838 L${382 + i * 11} 772`} strokeWidth={6} />)}
            <path d="M548 886 L728 880" strokeWidth={34} fill="none" />
            <path d={`M446 888 L${hx - 122 + (1 - draw) * 100} ${870 + (1 - draw) * 40} L${hx} ${hy}`} strokeWidth={34} fill="none" />
            <circle cx={hx} cy={hy} r={18} /><circle cx={730} cy={880} r={20} />
          </g>
          <path d={`M${668 - draw * (flown ? 0 : 26)} 560 Q 700 620 716 720 Q 752 800 734 880 Q 752 960 716 1040 Q 700 1140 ${668 - draw * (flown ? 0 : 26)} 1200`} fill="none" stroke={INK} strokeWidth={15} strokeLinecap="round" />
          <path d={flown ? `M668 560 Q ${668 + snap} 880 668 1200` : `M${668 - draw * 26} 560 L${hx} ${hy} L${668 - draw * 26} 1200`} fill="none" stroke="#2A1822" strokeWidth={4} />
          {/* arrow */}
          <g transform={`translate(${(flown ? 445 : hx) + ax} ${875 + windY}) rotate(${tilt} 170 0)`} stroke={INK} fill={INK}>
            <path d="M0 0 L345 3" strokeWidth={8} /><path d="M340 -15 L392 3 L340 21Z" />
            <path d="M4 0 L-14 -18 L36 -16 L52 0 L36 16 L-14 18Z" strokeWidth={2} />
          </g>
        </g>
        {Array.from({ length: 16 }, (_, i) => {
          const y = 520 + random(`wy${i}`) * 760, x = ((random(`wx${i}`) * 1800 + t * (700 + random(`wv${i}`) * 500)) % 1900) - 400;
          return <path key={i} d={`M${x} ${y} q 120 -22 250 -4 t 190 -26`} fill="none" stroke="#FFEFD2" strokeWidth={3.5} strokeLinecap="round" opacity={wind * 0.5} />;
        })}
      </svg>
      <Embers seed="ar" n={26} color="#FFE1AE" />
    </AbsoluteFill>
  );
};

const SeedScene: React.FC<{ s: Scene }> = ({ s }) => {
  const t = useT() - s.start;
  const L = s.end - s.start;
  const fall = ramp(t, 0.1, 1.0, 0, 1, Easing.in(Easing.quad));
  const g = ramp(t, 1.4, L, 0, 1, Easing.out(Easing.cubic));   // growth
  const seedY = 520 + fall * 830, topY = 1250 - g * 470, sway = Math.sin(t * 2) * 10 * g;
  const leaf = (k: number, side: number, size: number) => {
    const o = ramp(g, k, k + 0.28), y = 1250 - k * 470 - 20;
    return <path key={k} transform={`translate(${540 + sway * k} ${y}) rotate(${side * (62 - o * 14) + sway * 0.3}) scale(${o * size})`} d="M0 0 C -62 -70 -46 -170 0 -224 C 46 -170 62 -70 0 0Z" fill={side > 0 ? "url(#lf1)" : "url(#lf2)"} />;
  };
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #131A38 0%, #2C3D63 38%, #B7744A 65%)" }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A3420" /><stop offset=".25" stopColor="#331C14" /><stop offset="1" stopColor="#0F0809" /></linearGradient>
          <linearGradient id="stem" gradientUnits="userSpaceOnUse" x1="532" y1="0" x2="550" y2="0"><stop offset="0" stopColor="#2F6B35" /><stop offset="1" stopColor="#A9D06A" /></linearGradient>
          <linearGradient id="lf1" x1="0" y1="1" x2=".6" y2="0"><stop offset="0" stopColor="#2F6B35" /><stop offset="1" stopColor="#C5DB73" /></linearGradient>
          <linearGradient id="lf2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#234F30" /><stop offset="1" stopColor="#7DB457" /></linearGradient>
          <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE2A3" stopOpacity=".6" /><stop offset="1" stopColor="#FFE2A3" stopOpacity="0" /></linearGradient>
        </defs>
        <path d="M430 0 L660 0 L900 1290 L180 1290Z" fill="url(#shaft)" opacity={0.25 + g * 0.6} style={{ filter: "blur(38px)" }} />
        {Array.from({ length: 11 }, (_, i) => <ellipse key={i} cx={i * 118 - 40 + Math.sin(t * 0.3 + i) * 30} cy={130 + (i % 3) * 66} rx={190} ry={92} fill={["#1A2140", "#222B4E", "#2B3558"][i % 3]} opacity={0.72} />)}
        <path d="M0 1262 Q 270 1222 540 1252 T 1080 1244 L1080 1920 L0 1920Z" fill="url(#soil)" />
        {Array.from({ length: 60 }, (_, i) => <ellipse key={i} cx={random(`sx${i}`) * 1080} cy={1285 + random(`sy${i}`) * 420} rx={5 + random(`sr${i}`) * 13} ry={4 + random(`sq${i}`) * 7} fill="#7A4A2E" opacity={0.35} />)}
        {[-1, 1, 0].map((k) => <path key={k} d={`M540 1355 Q ${540 + k * 50} 1420 ${540 + k * 130} ${1475 + (k === 0 ? 70 : 0)}`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - g} stroke="#D9B98A" strokeWidth={7} fill="none" strokeLinecap="round" opacity={g > 0.01 ? 1 : 0} />)}
        <path d={`M540 1350 Q ${532} ${(1350 + topY) / 2} ${540 + sway} ${topY}`} stroke="url(#stem)" strokeWidth={15} fill="none" strokeLinecap="round" opacity={g > 0.01 ? 1 : 0} />
        {leaf(0.3, -1, 0.8)}{leaf(0.42, 1, 0.9)}{leaf(0.6, -1, 0.85)}{leaf(0.68, 1, 0.8)}
        <ellipse cx={540} cy={seedY} rx={20} ry={28} fill="#E8B65C" transform={`rotate(${fall * 200} 540 ${seedY})`} />
      </svg>
      <Rain opacity={0.42 * ramp(t, 0.8, 1.6)} />
      <Embers seed="se" n={18} />
    </AbsoluteFill>
  );
};

const DiyaScene: React.FC<{ d: GitaProps }> = ({ d }) => {
  const t = useT(), s = d.scenes.find((x) => x.id === "end")!;
  const lit = ramp(t, s.start + 0.1, s.start + 1.1);
  const fl = Math.sin(t * 11) * 5 + Math.sin(t * 17.3) * 3;
  const card = ramp(t, s.end - 0.1, s.end + 0.5);
  return (
    <AbsoluteFill style={{ background: "#07071A" }}>
      <AbsoluteFill style={{ opacity: lit * (0.93 + 0.07 * Math.sin(t * 13)), background: "radial-gradient(circle at 50% 46%, #E58A35 0%, #8A3F20 20%, #2D1730 48%, #07071A 80%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#FF7A1F" /><stop offset=".4" stopColor="#FFC44D" /><stop offset="1" stopColor="#FFF6D6" /></linearGradient>
          <linearGradient id="br" x1="0" x2="1"><stop offset="0" stopColor="#5E3413" /><stop offset=".45" stopColor="#E3A548" /><stop offset="1" stopColor="#6B3B16" /></linearGradient>
        </defs>
        <ellipse cx={540} cy={1218} rx={330} ry={30} fill="#000" opacity={0.45} />
        <g transform={`translate(540 1000) scale(${lit})`}>
          <path d={`M0 0 C -78 -60 -58 -160 ${fl} -290 C 62 -160 78 -60 0 0Z`} fill="url(#fl)" />
          <path d={`M0 -8 C -34 -44 -26 -92 ${fl * 0.5} -150 C 28 -92 34 -44 0 -8Z`} fill="#FFFBEA" opacity={0.9} />
        </g>
        <path d="M534 1040 L536 985 L546 985 L548 1040Z" fill="#2A1408" />
        <ellipse cx={540} cy={1040} rx={250} ry={40} fill="#3A1D0C" /><ellipse cx={540} cy={1044} rx={216} ry={27} fill="#C98A2E" opacity={0.3 + lit * 0.6} />
        <path d="M290 1040 Q 320 1185 470 1196 L610 1196 Q 760 1185 790 1040 Q 700 1086 540 1086 Q 380 1086 290 1040Z" fill="url(#br)" />
        <path d="M440 1196 L640 1196 L672 1222 L408 1222Z" fill="url(#br)" />
      </svg>
      <Embers seed="di" n={40} />
      <div style={{ position: "absolute", top: 1370, width: 1080, textAlign: "center", opacity: card, transform: `translateY(${(1 - card) * 24}px)` }}>
        <div style={{ fontFamily: DEVA, fontWeight: 700, fontSize: 82, color: GOLD, textShadow: "0 0 34px rgba(255,170,60,.6)" }}>{d.lang === "hi" ? "श्रीमद्भगवद्गीता" : <span style={{ fontFamily: SERIF }}>Bhagavad Gita</span>}</div>
        <div style={{ fontFamily: SERIF, fontSize: 50, color: "#F4E8D0", marginTop: 8 }}>{d.lang === "hi" ? <span style={{ fontFamily: DEVA }}>अध्याय 2 · श्लोक 47</span> : "Chapter 2 · Verse 47"}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- captions ----------
export const groupWords = (d: GitaProps, li: number) => {
  const ws = d.words.filter((w) => w.l === li);
  const raw = d.scenes[li].say.split(" ");                 // the script keeps the punctuation
  const txt = raw.length === ws.length ? raw : ws.map((w) => w.w);
  // split at punctuation, then into even chunks of at most 4 words
  const phrases: number[][] = [[]];
  txt.forEach((w, i) => { phrases[phrases.length - 1].push(i); if (/[.,?!।]$/.test(w) && i < txt.length - 1) phrases.push([]); });
  const groups = phrases.flatMap((ph) => {
    const n = Math.ceil(ph.length / 4), size = Math.ceil(ph.length / n);
    return Array.from({ length: n }, (_, k) => ph.slice(k * size, (k + 1) * size));
  });
  return { ws, txt, groups };
};

type Look = { color?: string; on?: string; shadow?: string; box?: string; top?: number };
export const Captions: React.FC<{ d: GitaProps; look?: Look }> = ({ d, look = {} }) => {
  const t = useT();
  const li = d.scenes.findIndex((s) => t >= s.start && t < s.end);
  if (li < 0 || d.scenes[li].id === "shlok") return null;
  const { ws, txt, groups } = groupWords(d, li);
  const g = groups.findIndex((x, i) => i === groups.length - 1 || t < ws[groups[i + 1][0]].s - 0.05);
  const first = ws[groups[g][0]].s, on = ramp(t, first - 0.12, first + 0.14);
  return (
    <div style={{ position: "absolute", top: look.top ?? 1385, left: 70, right: 70, textAlign: "center", fontFamily: d.lang === "hi" ? DEVA : SERIF, fontWeight: 700, fontSize: d.lang === "hi" ? 76 : 70, lineHeight: 1.32, opacity: on, transform: `translateY(${(1 - on) * 14}px)`, textShadow: look.shadow ?? "0 3px 5px #000, 0 0 26px rgba(0,0,0,.85)" }}>
      <span style={look.box ? { background: look.box, padding: "10px 30px", borderRadius: 18, display: "inline-block" } : {}}>{groups[g].map((i) => <span key={i} style={{ color: t >= ws[i].s - 0.04 && t < (ws[i + 1] ? Math.min(ws[i + 1].s - 0.04, ws[i].e + 0.25) : ws[i].e + 0.25) ? look.on ?? GOLD : look.color ?? "#fff" }}>{txt[i]}{" "}</span>)}</span>
    </div>
  );
};

export const Gita: React.FC<GitaProps> = (d) => {
  const t = useT();
  const S = Object.fromEntries(d.scenes.map((s) => [s.id, s])) as Record<string, Scene>;
  const X = 0.45;
  const shots: [number, number, React.ReactNode][] = [
    [0, S.field.start, <><Photo src="gita/student.jpg" p={ramp(t, 0, S.field.start + X, 0, 1, Easing.linear)} from={[1.04, 0, 0]} to={[1.2, 0, -30]} origin="50% 42%" /><Rain n={40} opacity={0.16} /><Vignette /></>],
    [S.field.start, S.intro.start, <><Photo src="gita/chariot.jpg" p={ramp(t, S.field.start, S.intro.start + X, 0, 1, Easing.out(Easing.quad))} from={[1.05, 0, 0]} to={[1.75, 90, 40]} origin="50% 52%" /><Embers seed="ch" n={50} /><Vignette /></>],
    [S.intro.start, S.archer1.start, <ShlokScene d={d} />],
    [S.archer1.start, S.seed.start, <><ArcherScene d={d} /><Vignette /></>],
    [S.seed.start, S.end.start, <><SeedScene s={S.seed} /><Vignette /></>],
    [S.end.start, d.duration + 1, <DiyaScene d={d} />],
  ];
  return (
    <AbsoluteFill style={{ background: "#05050F" }}>
      {shots.map(([a, b, el], i) => t >= a - 0.01 && t < b + X ? <AbsoluteFill key={i} style={{ opacity: i ? ramp(t, a, a + X) : 1 }}>{el}</AbsoluteFill> : null)}
      <Captions d={d} />
      <AbsoluteFill style={{ background: "#000", opacity: ramp(t, d.duration - 0.5, d.duration) }} />
      <Audio src={staticFile(`${d.slug}/voice-${d.lang}.wav`)} />
      <Audio src={staticFile(`${d.slug}/music-${d.lang}.wav`)} volume={0.6} />
    </AbsoluteFill>
  );
};
