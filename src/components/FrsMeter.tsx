'use client';

import React from 'react';

interface FrsMeterProps {
  score: number;
  maxScore?: number;
  size?: 'sm' | 'lg';
}

const SEGMENTS = [
  { a1: 181, a2: 215, color: '#EF4444', label: 'Red (1-20)' },
  { a1: 217, a2: 251, color: '#F97316', label: 'Orange (21-40)' },
  { a1: 253, a2: 287, color: '#FACC15', label: 'Yellow (41-60)' },
  { a1: 289, a2: 323, color: '#84CC16', label: 'Light Green (61-80)' },
  { a1: 325, a2: 359, color: '#15803D', label: 'Dark Green (81-100)' },
];

export default function FrsMeter({ score, maxScore = 100, size = 'lg' }: FrsMeterProps) {
  const safeMax = maxScore > 0 ? maxScore : 100;
  const clamped = Math.max(0, Math.min(safeMax, Number.isFinite(score) ? score : 0));
  // Proportional angle from 180deg (0) to 360deg (maxScore)
  const needleAngle = 180 + (clamped / safeMax) * 180;

  const isSmall = size === 'sm';

  return (
    <svg
      viewBox="0 0 360 205"
      className={isSmall ? 'w-14 h-8 flex-shrink-0' : 'w-full h-auto'}
      role="img"
      aria-label={`Fundability Readiness Score Meter: ${clamped} out of ${safeMax}`}
    >
      {SEGMENTS.map((seg, idx) => {
        const rad = (deg: number) => (deg * Math.PI) / 180;
        const cx = 180;
        const cy = 180;
        const R = 142;
        const r = 88;
        const x1 = cx + R * Math.cos(rad(seg.a1));
        const y1 = cy + R * Math.sin(rad(seg.a1));
        const x2 = cx + R * Math.cos(rad(seg.a2));
        const y2 = cy + R * Math.sin(rad(seg.a2));
        const x3 = cx + r * Math.cos(rad(seg.a2));
        const y3 = cy + r * Math.sin(rad(seg.a2));
        const x4 = cx + r * Math.cos(rad(seg.a1));
        const y4 = cy + r * Math.sin(rad(seg.a1));
        const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${r} ${r} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
        return <path key={idx} d={d} fill={seg.color} />;
      })}

      {/* Dynamic Proportional Needle */}
      <g
        style={{
          transform: `translate(180px, 180px) rotate(${needleAngle}deg)`,
          transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <polygon points="-6,-6 106,0 -6,6" fill="#171A2E" />
        <circle cx="0" cy="0" r="13" fill="#171A2E" />
        <circle cx="0" cy="0" r="6" fill="#FFFFFF" />
      </g>
    </svg>
  );
}
