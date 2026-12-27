import React, { useMemo } from 'react';

// Voute celeste fine : champ d'etoiles deterministe en trois profondeurs,
// voie lactee en voile diagonal, arcs d'ecliptique en filets dores et
// constellations discretes. Aucune image, uniquement SVG + gradients.

interface Star {
  x: number;
  y: number;
  r: number;
  opacity: number;
  warm: boolean;
}

// Generateur pseudo-aleatoire a graine fixe : meme ciel a chaque ouverture.
function seededStars(count: number, seed: number, maxR: number): Star[] {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: next() * 1440,
    y: next() * 900,
    r: 0.4 + next() * maxR,
    opacity: 0.25 + next() * 0.75,
    warm: next() > 0.72,
  }));
}

interface NamedConstellation {
  name: string;
  labelAt: [number, number];
  labelColor: string;
  points: Array<[number, number]>;
}

const NAMED_CONSTELLATIONS: NamedConstellation[] = [
  {
    name: 'GRANDE OURSE',
    labelAt: [92, 118],
    labelColor: '#a8c8ff',
    points: [[92, 96], [150, 82], [208, 90], [252, 68], [312, 76], [368, 54], [428, 66]],
  },
  {
    name: 'CASSIOPÉE',
    labelAt: [1152, 92],
    labelColor: '#f2d98c',
    points: [[1052, 62], [1132, 104], [1212, 58], [1292, 108], [1368, 52]],
  },
  {
    name: 'ORION',
    labelAt: [118, 806],
    labelColor: '#cdb4ff',
    points: [[120, 700], [196, 688], [158, 748], [176, 756], [194, 764], [128, 812], [224, 806]],
  },
];

const CONSTELLATIONS: Array<Array<[number, number]>> = [
  [
    [120, 180],
    [210, 140],
    [310, 210],
    [265, 300],
    [150, 260],
    [120, 180],
  ],
  [
    [1080, 150],
    [1180, 110],
    [1290, 175],
    [1235, 265],
    [1340, 315],
  ],
  [
    [85, 620],
    [195, 570],
    [280, 650],
    [410, 615],
  ],
  [
    [1040, 670],
    [1160, 610],
    [1265, 695],
    [1360, 640],
  ],
  [
    [520, 90],
    [610, 140],
    [700, 105],
    [790, 160],
  ],
];

export const CelestialVaultBackground: React.FC = React.memo(() => {
  const farStars = useMemo(() => seededStars(270, 1234567, 0.8), []);
  const midStars = useMemo(() => seededStars(135, 7654321, 1.2), []);
  const nearStars = useMemo(() => seededStars(46, 24681357, 1.7), []);

  const renderStars = (stars: Star[], keyPrefix: string) =>
    stars.map((star, i) => (
      <circle
        key={`${keyPrefix}-${i}`}
        cx={star.x}
        cy={star.y}
        r={star.r}
        fill={star.warm ? '#fde68a' : '#e0e7ff'}
        fillOpacity={star.opacity}
      />
    ));

  return (
    <div
      aria-hidden="true"
      className="celestial-vault no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Voiles nebuleux tres fins */}
      <div className="absolute -top-40 -left-32 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(88,60,160,0.20)_0%,rgba(88,60,160,0)_68%)]" />
      <div className="absolute top-1/4 -right-32 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(43,74,150,0.18)_0%,rgba(43,74,150,0)_68%)]" />
      <div className="absolute -bottom-40 left-1/3 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(180,120,40,0.10)_0%,rgba(180,120,40,0)_68%)]" />
      {/* Voie lactee : bande diagonale poudreuse */}
      <div className="absolute left-1/2 top-1/2 h-[180vh] w-[34vw] -translate-x-1/2 -translate-y-1/2 rotate-[24deg] bg-[linear-gradient(90deg,transparent_0%,rgba(203,213,255,0.045)_38%,rgba(253,230,180,0.07)_50%,rgba(203,213,255,0.045)_62%,transparent_100%)] blur-md" />
      {/* Lueur d'horizon */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(to_top,rgba(30,41,82,0.35),transparent)]" />

      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Arcs d'ecliptique et cercles de repere */}
        <g stroke="#fde68a" strokeWidth="0.7">
          <circle cx="720" cy="450" r="340" strokeDasharray="2 9" strokeOpacity="0.13" />
          <circle cx="720" cy="450" r="470" strokeDasharray="1 12" strokeOpacity="0.08" />
          <ellipse
            cx="720"
            cy="450"
            rx="660"
            ry="250"
            strokeOpacity="0.10"
            transform="rotate(-14 720 450)"
          />
          <ellipse
            cx="720"
            cy="450"
            rx="660"
            ry="250"
            strokeOpacity="0.06"
            strokeDasharray="3 10"
            transform="rotate(18 720 450)"
          />
        </g>
        {/* Constellations nommees, filets et etiquettes discretes */}
        {NAMED_CONSTELLATIONS.map((c) => (
          <g key={c.name}>
            <path
              d={c.points.map(([x, y], j) => `${j === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ')}
              stroke={c.labelColor}
              strokeOpacity="0.5"
              strokeWidth="0.9"
              fill="none"
            />
            {c.points.map(([x, y], j) => (
              <circle key={j} cx={x} cy={y} r="2.6" fill="#ffeec0" fillOpacity="0.9" />
            ))}
            <text
              x={c.labelAt[0]}
              y={c.labelAt[1]}
              fontSize="11"
              letterSpacing="3"
              fill={c.labelColor}
              fillOpacity="0.55"
              fontFamily="Georgia, serif"
            >
              {c.name}
            </text>
          </g>
        ))}
        {/* Constellations en filets */}
        <g stroke="#fde68a" strokeOpacity="0.20" strokeWidth="0.7">
          {CONSTELLATIONS.map((points, i) => (
            <path
              key={`constellation-${i}`}
              d={points.map(([x, y], j) => `${j === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ')}
            />
          ))}
        </g>
        <g className="celestial-stars-far">{renderStars(farStars, 'far')}</g>
        <g className="celestial-stars-mid">{renderStars(midStars, 'mid')}</g>
        <g className="celestial-stars-near">
          {nearStars.map((star, i) => (
            <g key={`near-${i}`} opacity={star.opacity}>
              <circle
                cx={star.x}
                cy={star.y}
                r={star.r}
                fill={star.warm ? '#fef3c7' : '#eef2ff'}
              />
              <path
                d={`M ${star.x - star.r * 4} ${star.y} L ${star.x + star.r * 4} ${star.y} M ${star.x} ${star.y - star.r * 4} L ${star.x} ${star.y + star.r * 4}`}
                stroke={star.warm ? '#fde68a' : '#c7d2fe'}
                strokeOpacity="0.35"
                strokeWidth="0.6"
              />
            </g>
          ))}
          {CONSTELLATIONS.flat().map(([x, y], i) => (
            <circle key={`anchor-${i}`} cx={x} cy={y} r="1.9" fill="#fef3c7" fillOpacity="0.65" />
          ))}
        </g>
      </svg>

      {/* Vignette douce pour concentrer le regard au centre */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_52%,rgba(3,5,12,0.55)_100%)]" />
    </div>
  );
});

CelestialVaultBackground.displayName = 'CelestialVaultBackground';
