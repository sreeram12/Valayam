import type { PlannedRoute } from '../../types';

/** Elevation along the loop, from the dataset's place elevations. */
export default function ElevProfile({ route }: { route: PlannedRoute }) {
  if (!route.stops.length) return null;
  const points = [route.start, ...route.stops, route.start];
  let cum = 0;
  const prof = points.map((point, index) => {
    if (index > 0) cum += route.legs[index - 1] ? route.legs[index - 1]!.dist * 1.35 : 0;
    return { x: cum, y: point.elev || 0 };
  });
  const maxY = Math.max(...prof.map((q) => q.y), 10);
  const minY = Math.min(...prof.map((q) => q.y));
  const W = 640;
  const H = 110;
  const maxX = Math.max(1, cum);
  const coords = prof.map((q) => ({
    x: 20 + (q.x / maxX) * (W - 40),
    y: 10 + ((maxY - q.y) / (maxY - minY || 1)) * (H - 36),
    elev: q.y,
  }));
  return (
    <>
      <h4>
        +{route.elevGain} m · {route.maxGrade.toFixed(1)}% max
      </h4>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Elevation profile">
        <polyline
          points={coords.map((coord) => `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`).join(' ')}
          fill="none"
          stroke="#0e7c66"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {coords.map((coord, index) => (
          <g key={index}>
            <circle cx={coord.x} cy={coord.y} r="4" fill="#0e7c66" />
            <text x={coord.x} y={H - 4} fontSize="9" textAnchor="middle" fill="currentColor">
              {coord.elev}m
            </text>
          </g>
        ))}
      </svg>
    </>
  );
}
