import type { ReactNode } from 'react';
import { detailedArt } from './invitationArt';
import type { TemplateId } from '../lib/templates';

function stroke(d: string, width = 1.4) {
  return <path d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" />;
}

const arts: Record<TemplateId, () => ReactNode> = {
  toscana: () => (
    <>
      {stroke('M20 70c18-28 28-28 40-8 8 14 18 8 28-12 10 18 22 22 36 4')}
      <ellipse cx="80" cy="42" rx="28" ry="18" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M58 46c6-10 14-14 22-8" fill="none" stroke="currentColor" />
    </>
  ),
  imperial: () => (
    <>
      <path d="M80 12l14 16h-8l8 14h-10l6 18H70l6-18H66l8-14h-8z" fill="none" stroke="currentColor" strokeWidth="1.3" />
      {stroke('M28 68h104')}
    </>
  ),
  mediterranea: () => (
    <>
      <path d="M30 70V40a50 50 0 0 1 100 0v30" fill="none" stroke="currentColor" strokeWidth="1.4" />
      {Array.from({ length: 8 }, (_, index) => (
        <rect key={index} x={36 + (index % 4) * 22} y={48 + Math.floor(index / 4) * 12} width="14" height="8" fill="currentColor" opacity={index % 2 ? 0.35 : 0.7} />
      ))}
    </>
  ),
  editorial: () => (
    <>
      {stroke('M24 28h70', 2)}
      {stroke('M96 58h40', 1)}
      <path d="M30 70V36" stroke="currentColor" />
    </>
  ),
  bohemia: () => (
    <>
      {stroke('M20 64c10-20 16-8 24-24 8 16 14 4 22-16')}
      {stroke('M78 64c8-18 14-6 20-22 6 14 12 4 18-14')}
      <path d="M40 28c8 8 16 8 24 0" fill="none" stroke="currentColor" />
    </>
  ),
  vintage: () => (
    <>
      <rect x="28" y="22" width="104" height="52" rx="2" fill="none" stroke="currentColor" />
      <circle cx="108" cy="48" r="12" fill="none" stroke="currentColor" strokeDasharray="2 2" />
    </>
  ),
  eter: () => (
    <>
      {stroke('M24 36h112', 0.8)}
      {stroke('M40 54h80', 0.8)}
    </>
  ),
  amore: () => stroke('M30 48c0-16 18-22 28-8 8-18 32-10 32 8 0 20-28 32-32 36-6-6-28-16-28-36z', 1.3),
  riviera: () => (
    <>
      {stroke('M10 58c16-12 24 8 40 0s24 8 40 0 24 8 40 0')}
      <path d="M108 34c8 4 12 12 8 18" fill="none" stroke="currentColor" />
    </>
  ),
  jardin: () => (
    <>
      <circle cx="46" cy="36" r="7" fill="currentColor" opacity="0.7" />
      <circle cx="92" cy="28" r="9" fill="currentColor" opacity="0.45" />
      <circle cx="118" cy="48" r="6" fill="currentColor" opacity="0.8" />
      {stroke('M40 70c20-30 40-10 50-36')}
    </>
  ),
  safari: () => (
    <>
      {stroke('M16 70c20-40 40-10 54-34 10 20 24 8 40-16')}
      <circle cx="34" cy="58" r="2" fill="currentColor" />
      <circle cx="48" cy="64" r="2" fill="currentColor" />
      <circle cx="62" cy="58" r="2" fill="currentColor" />
    </>
  ),
  orbita: () => (
    <>
      <ellipse cx="80" cy="46" rx="46" ry="16" fill="none" stroke="currentColor" transform="rotate(-18 80 46)" />
      <circle cx="118" cy="38" r="5" fill="currentColor" />
      <circle cx="48" cy="54" r="3" fill="currentColor" />
    </>
  ),
  circo: () => (
    <>
      <path d="M20 70 80 18l60 52" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M36 70c6-14 12-14 18 0s12 14 18 0 12 14 18 0 12 14 18 0" fill="none" stroke="currentColor" />
    </>
  ),
  arcoiris: () => (
    <>
      <path d="M20 64c20-28 100-28 120 0" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.45" />
      <path d="M32 64c16-20 80-20 96 0" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.7" />
      <ellipse cx="46" cy="58" rx="10" ry="6" fill="currentColor" opacity="0.25" />
    </>
  ),
  oceano: () => (
    <>
      <circle cx="80" cy="46" r="24" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="48" cy="62" r="3" fill="currentColor" opacity="0.5" />
      <circle cx="112" cy="28" r="2.5" fill="currentColor" opacity="0.6" />
    </>
  ),
  constelacion: () => (
    <>
      <path d="M96 18a28 28 0 1 0 18 48" fill="none" stroke="currentColor" />
      <path d="M36 60l18-16 14 8 20-22" fill="none" stroke="currentColor" />
      <circle cx="36" cy="60" r="2" fill="currentColor" />
      <circle cx="54" cy="44" r="2" fill="currentColor" />
      <circle cx="88" cy="30" r="2" fill="currentColor" />
    </>
  ),
  ballet: () => (
    <>
      {stroke('M40 20c30 20 10 40 40 24')}
      {stroke('M120 20c-30 20-10 40-40 24')}
    </>
  ),
  cristal: () => <polygon points="80,12 118,40 104,74 56,74 42,40" fill="none" stroke="currentColor" strokeWidth="1.3" />,
  mariposas: () => (
    <>
      <path d="M70 46c-16-20-36-8-28 8 8 10 20 8 28 0z" fill="currentColor" opacity="0.55" />
      <path d="M90 46c16-20 36-8 28 8-8 10-20 8-28 0z" fill="currentColor" opacity="0.55" />
      {stroke('M80 28v40', 1)}
    </>
  ),
  aurora: () => (
    <>
      <path d="M10 50c30-20 40 16 70 0s40 16 70 0" fill="currentColor" opacity="0.18" />
      <path d="M10 62c30-16 40 12 70 0s40 12 70 0" fill="currentColor" opacity="0.28" />
    </>
  ),
  neon: () => (
    <>
      <rect x="28" y="24" width="104" height="42" rx="21" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="40" y="34" width="80" height="22" rx="11" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </>
  ),
  backstage: () => (
    <>
      <rect x="36" y="18" width="88" height="54" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      {stroke('M48 36h64')}
      {stroke('M48 48h40')}
    </>
  ),
  club: () => (
    <>
      <circle cx="80" cy="46" r="10" fill="none" stroke="currentColor" />
      <circle cx="80" cy="46" r="22" fill="none" stroke="currentColor" />
      <circle cx="80" cy="46" r="34" fill="none" stroke="currentColor" />
    </>
  ),
  urbano: () => (
    <>
      <path d="M24 22h70l8 10H40L24 22z" fill="currentColor" opacity="0.75" />
      <path d="M48 40h78l-8 28H36l12-28z" fill="currentColor" opacity="0.35" />
    </>
  ),
  golden: () => (
    <>
      <path d="M80 16l8 20h-16z" fill="currentColor" />
      {stroke('M30 70h100')}
      {stroke('M46 70V42')}
      {stroke('M80 70V30')}
      {stroke('M114 70V42')}
    </>
  ),
  brindis: () => (
    <>
      {stroke('M58 20c0 16-8 20-8 32h20c0-12-8-16-8-32z')}
      {stroke('M102 20c0 16 8 20 8 32H90c0-12 8-16 8-32z')}
      {stroke('M70 28h20')}
    </>
  ),
  retro: () => (
    <>
      {stroke('M8 40c20 16 20-16 40 0s20-16 40 0 20-16 40 0', 3)}
      {stroke('M8 58c20 12 20-12 40 0s20-12 40 0 20-12 40 0', 2)}
    </>
  ),
  tropical: () => (
    <>
      {stroke('M30 74c8-30 4-40 18-58')}
      {stroke('M48 40c-16-8-20 8-8 14')}
      {stroke('M130 74c-8-30-4-40-18-58')}
      {stroke('M112 40c16-8 20 8 8 14')}
    </>
  ),
  disco: () => (
    <>
      <circle cx="80" cy="40" r="22" fill="none" stroke="currentColor" />
      <path d="M64 32h10v10H64zM86 28h8v8h-8zM74 46h12v8H74z" fill="currentColor" />
    </>
  ),
  instantes: () => (
    <>
      <rect x="48" y="16" width="64" height="48" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="28" y="66" width="18" height="12" fill="currentColor" opacity="0.4" />
      <rect x="50" y="66" width="18" height="12" fill="currentColor" opacity="0.65" />
      <rect x="72" y="66" width="18" height="12" fill="currentColor" opacity="0.85" />
    </>
  ),
};

export function CoverArt({ templateId, variant = 'frame' }: { templateId: TemplateId; variant?: 'frame' | 'rule' }) {
  const rich = detailedArt(templateId, variant);
  if (rich) return rich;
  const draw = arts[templateId];
  return (
    <svg className="ornament" viewBox="0 0 160 90" aria-hidden="true">
      {draw()}
    </svg>
  );
}
