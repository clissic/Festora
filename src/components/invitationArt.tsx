import type { ReactNode } from 'react';
import type { TemplateId } from '../lib/templates';

type ArtVariant = 'frame' | 'rule';

function cubic(t: number, a: number, b: number, c: number, d: number): number {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

function cubicSlope(t: number, a: number, b: number, c: number, d: number): number {
  const u = 1 - t;
  return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c);
}

function OliveLeaf({ x, y, rotate, s }: { x: number; y: number; rotate: number; s: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(1)}) scale(${s.toFixed(2)})`}>
      <path
        d="M0 1C8-2 13-16 10-32 8-40 4-46 0-50-4-46-8-40-10-32-13-16-8-2 0 1Z"
        fill="currentColor"
      />
      <path d="M0-2v-42" fill="none" stroke="var(--bg)" strokeWidth="0.8" opacity="0.75" />
    </g>
  );
}

function Blossom({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="0" cy="-8" rx="3.6" ry="7.2" fill="var(--accent)" transform={`rotate(${angle})`} />
      ))}
      <circle r="3" fill="var(--bg)" />
      <circle r="1.5" fill="var(--ink)" opacity="0.75" />
    </g>
  );
}

function garland(
  start: [number, number],
  c1: [number, number],
  c2: [number, number],
  end: [number, number],
  count: number,
  outward: number,
  endT = 0.9,
) {
  return Array.from({ length: count }, (_, index) => {
    const t = 0.08 + (index / (count - 1)) * (endT - 0.08);
    const x = cubic(t, start[0], c1[0], c2[0], end[0]);
    const y = cubic(t, start[1], c1[1], c2[1], end[1]);
    const dx = cubicSlope(t, start[0], c1[0], c2[0], end[0]);
    const dy = cubicSlope(t, start[1], c1[1], c2[1], end[1]);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const side = index % 2 === 0 ? 86 : -94;
    return { x, y, rotate: angle + side * outward, s: 0.82 + (index % 3) * 0.16 };
  });
}

function ToscanaFrame() {
  const left: [[number, number], [number, number], [number, number], [number, number]] = [[72, 590], [18, 430], [28, 210], [176, 78]];
  const right: [[number, number], [number, number], [number, number], [number, number]] = [[328, 590], [382, 430], [372, 210], [224, 78]];
  const leftLeaves = garland(...left, 8, 1, 0.8);
  const rightLeaves = garland(...right, 8, -1, 0.8);
  return (
    <svg className="ornament" viewBox="0 0 400 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <g className="sway">
        <path d="M72 590C18 430 28 210 176 78" fill="none" stroke="currentColor" strokeWidth="1.35" />
        {leftLeaves.map((leaf) => (
          <OliveLeaf key={`l-${leaf.x}-${leaf.y}`} {...leaf} />
        ))}
        <Blossom x={48} y={430} s={0.72} />
        <Blossom x={40} y={250} s={0.62} />
      </g>
      <g className="sway sway-late">
        <path d="M328 590C382 430 372 210 224 78" fill="none" stroke="currentColor" strokeWidth="1.35" />
        {rightLeaves.map((leaf) => (
          <OliveLeaf key={`r-${leaf.x}-${leaf.y}`} {...leaf} />
        ))}
        <Blossom x={352} y={430} s={0.72} />
        <Blossom x={360} y={250} s={0.62} />
        <Blossom x={200} y={58} s={0.78} />
      </g>
    </svg>
  );
}

function ToscanaRule() {
  const leaves = garland([16, 36], [80, 8], [170, 58], [250, 28], 9, 1);
  return (
    <svg className="ornament" viewBox="0 0 280 64" aria-hidden="true">
      <path d="M12 36C70 8 160 58 252 30" fill="none" stroke="currentColor" strokeWidth="1.2" />
      {leaves.map((leaf) => (
        <OliveLeaf key={`${leaf.x}-${leaf.y}`} {...leaf} s={leaf.s * 0.72} />
      ))}
      <Blossom x={132} y={34} s={0.7} />
    </svg>
  );
}

function ScrollCorner() {
  return (
    <g>
      <path
        d="M18 92c0-34 22-62 54-58-22 2-36 20-34 40 2 16 14 26 28 24-18 2-32-12-30-26 2-12 12-18 22-16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <path d="M30 78c14-28 36-42 62-44" fill="none" stroke="currentColor" strokeWidth="0.7" />
      <path
        d="M46 70c8 12 4 24-6 28 16-2 26-16 22-28-6 6-12 8-16 0z"
        fill="currentColor"
        opacity="0.45"
      />
      <path
        d="M78 36c10 8 8 20-2 26 8-14 2-24-10-22 6 2 10 0 12-4z"
        fill="currentColor"
        opacity="0.7"
      />
    </g>
  );
}

function ImperialFrame() {
  return (
    <svg className="ornament" viewBox="0 0 400 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <ScrollCorner />
      <g transform="translate(400 0) scale(-1 1)"><ScrollCorner /></g>
      <g transform="translate(0 640) scale(1 -1)"><ScrollCorner /></g>
      <g transform="translate(400 640) scale(-1 -1)"><ScrollCorner /></g>
      <g transform="translate(200 118)">
        <path d="M0-46 28-28v34c0 24-16 40-28 48-12-8-28-24-28-48v-34z" fill="none" stroke="currentColor" strokeWidth="1.15" />
        <path d="M0-34 18-20v24c0 16-10 26-18 32-8-6-18-16-18-32v-24z" fill="currentColor" opacity="0.12" />
        <path d="M0 10C-8-4-10-20-2-32 2-18 2-6 0 10Z" fill="currentColor" />
        <path d="M0 10C8-4 10-20 2-32-2-18-2-6 0 10Z" fill="currentColor" opacity="0.55" />
        <path d="M0-4v16" stroke="var(--bg)" strokeWidth="0.6" />
        <path d="M-22 36h44M-14 42h28" stroke="currentColor" strokeWidth="0.7" />
      </g>
    </svg>
  );
}

function ImperialRule() {
  return (
    <svg className="ornament" viewBox="0 0 280 46" aria-hidden="true">
      <path d="M8 23h78M194 23h78" fill="none" stroke="currentColor" strokeWidth="0.8" />
      <path d="M86 23c6-12 18-16 28-16h24c10 0 22 4 28 16-6 12-18 16-28 16h-24c-10 0-22-4-28-16z" fill="none" stroke="currentColor" strokeWidth="0.9" />
      <path d="M140 12v22M132 23h16" stroke="currentColor" strokeWidth="0.7" />
      <path d="M18 23c8-8 8 8 16 0M246 23c8-8 8 8 16 0" fill="none" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}

function starPath(cx: number, cy: number, r: number, spikes: number): string {
  const inner = r * (spikes === 4 ? 0.34 : 0.46);
  const steps = spikes * 2;
  let d = '';
  for (let index = 0; index < steps; index += 1) {
    const radius = index % 2 === 0 ? r : inner;
    const angle = (Math.PI / spikes) * index - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    d += `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

function Star({ x, y, r, spikes = 4, spark = false }: { x: number; y: number; r: number; spikes?: number; spark?: boolean }) {
  return <path className={spark ? 'spark' : undefined} d={starPath(x, y, r, spikes)} fill="var(--accent)" />;
}

const NIGHT_STARS: Array<{ x: number; y: number; r: number; spikes?: number; spark?: boolean }> = [
  { x: 46, y: 54, r: 7, spark: true },
  { x: 118, y: 36, r: 3.2 },
  { x: 168, y: 88, r: 2.2, spikes: 8 },
  { x: 336, y: 48, r: 8, spikes: 8, spark: true },
  { x: 292, y: 96, r: 3 },
  { x: 70, y: 168, r: 2.4 },
  { x: 348, y: 190, r: 4.5, spark: true },
  { x: 28, y: 250, r: 3.4, spikes: 8 },
  { x: 372, y: 280, r: 2.6 },
  { x: 54, y: 430, r: 5, spark: true },
  { x: 24, y: 520, r: 2.8, spikes: 8 },
  { x: 360, y: 470, r: 6.5 },
  { x: 318, y: 560, r: 3, spark: true },
  { x: 86, y: 575, r: 2.2 },
  { x: 200, y: 600, r: 3.6, spikes: 8 },
  { x: 250, y: 46, r: 2 },
  { x: 40, y: 340, r: 1.8 },
  { x: 368, y: 360, r: 2.1, spark: true },
];

function ConstellationFrame() {
  return (
    <svg className="ornament" viewBox="0 0 400 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path
        fill="currentColor"
        d="M188 42c46 8 78 52 74 100-6 52-52 90-104 86 42 6 90-22 102-68 12-46-16-98-72-118z"
      />
      {NIGHT_STARS.map((star) => (
        <Star key={`${star.x}-${star.y}`} {...star} />
      ))}
      <path d="M48 520l28-16 18 10 26-22" fill="none" stroke="var(--accent)" strokeWidth="0.6" opacity="0.8" />
    </svg>
  );
}

function ConstellationRule() {
  const points: Array<[number, number]> = [[18, 24], [46, 14], [70, 28], [102, 12], [128, 26], [160, 16], [188, 30], [214, 18]];
  const d = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point[0]} ${point[1]}`).join(' ');
  return (
    <svg className="ornament" viewBox="0 0 232 42" aria-hidden="true">
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="0.7" />
      {points.map((point, index) => (
        <Star key={point.join('-')} x={point[0]} y={point[1]} r={index % 2 === 0 ? 3.2 : 1.8} spark={index % 3 === 0} />
      ))}
    </svg>
  );
}

const DIGIT_POINTS: Record<string, Array<[number, number]>> = {
  '0': [[6, 3], [10, 3], [12, 7], [12, 16], [10, 20], [6, 20], [4, 16], [4, 7], [6, 3]],
  '1': [[6, 5], [9, 2], [9, 20], [6, 20], [12, 20]],
  '2': [[4, 7], [6, 3], [10, 3], [12, 6], [12, 9], [4, 20], [12, 20]],
  '3': [[4, 4], [10, 3], [12, 7], [9, 11], [12, 15], [10, 20], [4, 19]],
  '4': [[10, 2], [4, 14], [13, 14], [10, 2], [10, 20]],
  '5': [[12, 3], [4, 3], [4, 10], [10, 9], [12, 13], [11, 19], [5, 20], [4, 17]],
  '6': [[11, 5], [8, 2], [4, 7], [4, 15], [7, 20], [11, 17], [12, 13], [8, 11], [4, 12]],
  '7': [[4, 3], [12, 3], [7, 20], [12, 3], [8, 11]],
  '8': [[8, 2], [12, 5], [11, 9], [8, 11], [5, 9], [4, 5], [8, 2], [4, 15], [6, 20], [11, 20], [12, 15], [8, 11]],
  '9': [[8, 11], [5, 10], [4, 6], [6, 2], [10, 2], [12, 6], [12, 15], [9, 20], [5, 18]],
};

export function ConstellationDigits({ digits }: { digits: string }) {
  const chars = [...digits].filter((char) => DIGIT_POINTS[char]);
  const width = Math.max(chars.length, 1) * 18;
  return (
    <svg className="constellation-digits" viewBox={`0 0 ${width} 24`} aria-hidden="true">
      {chars.map((char, index) => {
        const pts = DIGIT_POINTS[char].map(([x, y]) => [x + index * 18, y] as [number, number]);
        const d = pts.map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'}${point[0]} ${point[1]}`).join(' ');
        const seen = new Set<string>();
        const unique = pts.filter((point) => {
          const key = point.join(',');
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        return (
          <g key={`${char}-${index}`}>
            <path d={d} fill="none" stroke="var(--accent)" strokeWidth="0.35" />
            {unique.map((point) => (
              <circle key={point.join(',')} cx={point[0]} cy={point[1]} r="0.55" fill="var(--accent)" />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function CanopyLeaf({ d, rotate, x, y, s = 1, peek = false }: { d: string; rotate: number; x: number; y: number; s?: number; peek?: boolean }) {
  const leaf = (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
      <path d={d} fill="currentColor" />
      <path d="M0 0c2-24 3-62 1-100" fill="none" stroke="var(--bg)" strokeWidth="1.4" opacity="0.45" />
    </g>
  );
  if (!peek) return leaf;
  return <g className="peek">{leaf}</g>;
}

const BROAD_LEAF = 'M0 4C26-6 40-58 6-118-28-58-24-6 0 4Z';
const SLIM_LEAF = 'M0 2C14-4 18-48 2-96-16-48-12-4 0 2Z';

function SafariFrame() {
  return (
    <svg className="ornament" viewBox="0 0 400 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <CanopyLeaf d={BROAD_LEAF} x={-20} y={150} rotate={16} s={1.05} />
      <CanopyLeaf d={BROAD_LEAF} x={78} y={128} rotate={-12} s={0.92} />
      <CanopyLeaf d={SLIM_LEAF} x={168} y={118} rotate={8} s={1} />
      <CanopyLeaf d={BROAD_LEAF} x={268} y={146} rotate={-18} s={1.08} peek />
      <CanopyLeaf d={BROAD_LEAF} x={352} y={138} rotate={20} s={0.95} />
      <CanopyLeaf d={SLIM_LEAF} x={20} y={150} rotate={70} s={0.9} />
      <CanopyLeaf d={SLIM_LEAF} x={390} y={180} rotate={-80} s={1} />
      <CanopyLeaf d={BROAD_LEAF} x={8} y={560} rotate={150} s={1.1} />
      <CanopyLeaf d={BROAD_LEAF} x={300} y={590} rotate={-150} s={1.15} />
      <CanopyLeaf d={SLIM_LEAF} x={210} y={620} rotate={190} s={0.85} />

      <g transform="translate(236 18)">
        <path d="M70 168c-4-52 8-104 16-150l18 4c-10 46-16 100-14 146z" fill="var(--accent)" />
        <ellipse cx="82" cy="48" rx="7" ry="10" fill="var(--bg)" opacity="0.5" transform="rotate(-16 82 48)" />
        <ellipse cx="90" cy="86" rx="8" ry="11" fill="var(--bg)" opacity="0.42" transform="rotate(10 90 86)" />
        <ellipse cx="80" cy="124" rx="7" ry="10" fill="var(--bg)" opacity="0.45" />
        <path d="M104 28c-20-12-52-6-60 14-8 18 10 32 36 28 16-2 28-8 24-42z" fill="var(--accent)" />
        <path d="M62 22v-18" stroke="var(--accent)" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="62" cy="2" r="3.4" fill="currentColor" />
        <path d="M80 16v-20" stroke="var(--accent)" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="80" cy="-6" r="3.4" fill="currentColor" />
        <path d="M98 30c10-12 18-8 16 2-2 8-12 10-16-2z" fill="currentColor" />
        <circle cx="58" cy="40" r="2.1" fill="var(--ink)" />
        <path d="M46 48c8 5 16 4 20-1" fill="none" stroke="var(--ink)" strokeWidth="1.1" />
      </g>

      <g transform="translate(36 470)">
        <path d="M34 58c-28-6-40-34-28-58 6-12 22-20 36-16 18 6 28 2 40-8 10 14 8 32-2 44-8 8-6 20 4 30-16 6-28 14-50 8z" fill="var(--accent)" />
        <path d="M18 18c-8-16-2-28 6-30 6 8 4 20-2 28-2 2-4 3-4 2z" fill="currentColor" />
        <path d="M62 8c10-14 22-12 24-2-8 4-16 8-24 2z" fill="currentColor" />
        <ellipse cx="46" cy="36" rx="16" ry="12" fill="var(--bg)" />
        <circle cx="40" cy="34" r="1.6" fill="var(--ink)" />
        <circle cx="54" cy="33" r="1.6" fill="var(--ink)" />
        <path d="M44 42c3 3 8 3 11 0" fill="none" stroke="var(--ink)" strokeWidth="1" />
        <path d="M48 40c1.4 2 1.2 3.2-.2 3.6-1.6-.2-2-1.6-1.4-3.2z" fill="var(--ink)" />
        <path d="M8 40c6 2 8 6 6 10M78 28c-4 4-4 10-1 14M24 64c8 3 16 3 24 0" stroke="var(--bg)" strokeWidth="1.3" opacity="0.7" />
      </g>

      <g transform="translate(250 500)">
        <path d="M70 40c18-8 36 6 34 28-2 16-16 24-28 18 6 10 2 22-10 24-8-16-4-28 4-34-14 2-28-8-30-22 2-16 16-20 30-14z" fill="var(--accent)" opacity="0.95" />
        <path d="M78 48c12-2 22 6 20 16-8 2-18-2-22-10 0-2 1-5 2-6z" fill="var(--bg)" opacity="0.55" />
        <path d="M28 70c-6 16-20 28-22 46 10-6 22-8 30-2-2-16 0-28-8-44z" fill="var(--accent)" />
        <circle cx="86" cy="58" r="1.5" fill="var(--ink)" />
        <path d="M96 66c6 2 8 6 6 8" fill="none" stroke="var(--ink)" strokeWidth="0.9" />
      </g>
    </svg>
  );
}

function Paw({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} fill="currentColor">
      <ellipse cx="0" cy="5" rx="7" ry="5.2" />
      <ellipse cx="-6" cy="-4" rx="2.3" ry="3" transform="rotate(-18 -6 -4)" />
      <ellipse cx="0" cy="-6.2" rx="2.2" ry="3.1" />
      <ellipse cx="6" cy="-4" rx="2.3" ry="3" transform="rotate(18 6 -4)" />
    </g>
  );
}

function SafariRule() {
  return (
    <svg className="ornament" viewBox="0 0 220 36" aria-hidden="true">
      <Paw x={28} y={16} rotate={-12} />
      <Paw x={78} y={20} rotate={8} />
      <Paw x={128} y={15} rotate={-6} />
      <Paw x={178} y={21} rotate={14} />
    </svg>
  );
}

const detailed: Partial<Record<TemplateId, (variant: ArtVariant) => ReactNode>> = {
  toscana: (variant) => (variant === 'rule' ? <ToscanaRule /> : <ToscanaFrame />),
  imperial: (variant) => (variant === 'rule' ? <ImperialRule /> : <ImperialFrame />),
  constelacion: (variant) => (variant === 'rule' ? <ConstellationRule /> : <ConstellationFrame />),
  safari: (variant) => (variant === 'rule' ? <SafariRule /> : <SafariFrame />),
};

export function detailedArt(templateId: TemplateId, variant: ArtVariant): ReactNode | null {
  const draw = detailed[templateId];
  return draw ? draw(variant) : null;
}
