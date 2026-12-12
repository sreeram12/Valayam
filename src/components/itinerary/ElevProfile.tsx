import type { ClimbProfile } from '../../engine/elevation';
import type { PlannedRoute } from '../../types';

/**
 * Elevation along the loop as a small filled profile: real heights along
 * its streets when loaded, else just the stops' heights. Decorative: the
 * numbers are in the line above it. Dots mark the stops (estimate only).
 */
export default function ElevProfile({ route, profile }: { route: PlannedRoute; profile: ClimbProfile | null }) {
  if (!route.stops.length) return null;
  let cum = 0;
  const prof = profile
    ? profile.dists.map((x, index) => ({ x, y: profile.elevs[index]! }))
    : [route.start, ...route.stops, route.start].map((point, index) => {
        if (index > 0) cum += route.legs[index - 1] ? route.legs[index - 1]!.dist : 0;
        return { x: cum, y: point.elev || 0 };
      });
  if (profile) cum = prof[prof.length - 1]?.x ?? 0;
  const maxY = Math.max(...prof.map((q) => q.y));
  const minY = Math.min(...prof.map((q) => q.y));
  // Keep a gentle loop looking gentle: at least 40 m of vertical range.
  const span = Math.max(40, maxY - minY);
  const W = 320;
  const H = 56;
  const maxX = Math.max(0.001, cum);
  const xy = prof.map((q) => [4 + (q.x / maxX) * (W - 8), 6 + ((maxY - q.y) / span) * (H - 14)] as const);
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className="elev-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`4,${H} ${line} ${W - 4},${H}`} className="elev-area" />
      <polyline points={line} className="elev-line" />
      {profile ? null : xy.slice(1, -1).map(([x, y], index) => (
        <circle key={index} cx={x} cy={y} r="3" className="elev-dot" />
      ))}
    </svg>
  );
}
