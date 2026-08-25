import React from 'react';
import { motion } from 'framer-motion';

// A closed traverse loop, A→B→C→D→E→A, plotted on a coordinate grid —
// the actual shape the app's Compass/Transit adjustment produces.
const stations = [
  { id: 'A', x: 70, y: 210, benchmark: true },
  { id: 'B', x: 60, y: 90 },
  { id: 'C', x: 190, y: 40 },
  { id: 'D', x: 300, y: 95 },
  { id: 'E', x: 270, y: 205 },
];
const loopPath =
  stations.map((s, i) => `${i === 0 ? 'M' : 'L'} ${s.x} ${s.y}`).join(' ') +
  ` L ${stations[0].x} ${stations[0].y}`;

const legLabels = [
  { x: 50, y: 150, text: "N42°18'E", sub: '64.22 m' },
  { x: 245, y: 55, text: "S118°42'E", sub: '58.91 m' },
];

const TraversePlot = ({ className = '' }) => (
  <div
    className={`relative w-full aspect-[4/3] bg-white border border-gray-200 rounded-xl overflow-hidden ${className}`}
  >
    <svg viewBox="0 0 360 260" className="w-full h-full">
      <defs>
        <pattern id="plotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f1f1" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="360" height="260" fill="url(#plotGrid)" />

      <g transform="translate(322,26)" stroke="#9ca3af" strokeWidth="1.5">
        <line x1="0" y1="22" x2="0" y2="0" />
        <path d="M -4 6 L 0 0 L 4 6" fill="none" />
        <text x="0" y="34" textAnchor="middle" fontSize="9" fill="#9ca3af" fontFamily="ui-monospace, monospace" stroke="none">
          N
        </text>
      </g>

      <motion.path
        d={loopPath}
        fill="none"
        stroke="#111827"
        strokeWidth="2"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: 'easeInOut' }}
      />

      {legLabels.map((l) => (
        <text
          key={l.text}
          x={l.x}
          y={l.y}
          fontSize="9"
          fontFamily="ui-monospace, monospace"
          fill="#6b7280"
        >
          <tspan x={l.x} dy="0">{l.text}</tspan>
          <tspan x={l.x} dy="11">{l.sub}</tspan>
        </text>
      ))}

      {stations.map((s) => (
        <g key={s.id}>
          {s.benchmark ? (
            <g stroke="#facc15" strokeWidth="1.5" fill="none">
              <circle cx={s.x} cy={s.y} r="8" />
              <line x1={s.x - 12} y1={s.y} x2={s.x + 12} y2={s.y} />
              <line x1={s.x} y1={s.y - 12} x2={s.x} y2={s.y + 12} />
            </g>
          ) : (
            <circle cx={s.x} cy={s.y} r="3.5" fill="#111827" />
          )}
          <text
            x={s.x}
            y={s.y - 14}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fontFamily="ui-monospace, monospace"
            fill="#111827"
          >
            {s.id}
          </text>
        </g>
      ))}
    </svg>
    <div className="absolute top-3 left-3 text-[10px] font-mono text-gray-400 uppercase tracking-wider">
      Closed traverse · adjusted
    </div>
    <div className="absolute bottom-3 right-3 text-[10px] font-mono text-gray-400">
      misclosure 0.014 m
    </div>
  </div>
);

export default TraversePlot;
