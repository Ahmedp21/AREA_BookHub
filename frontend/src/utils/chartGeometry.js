/**
 * Builds a smooth monotone cubic SVG path through `points` (Fritsch-Carlson)
 * so flat segments at 0 never dip below the baseline or overshoot extrema.
 */
export function buildSmoothSvgPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  const n = points.length;
  const slopes = new Array(n - 1);
  for (let i = 0; i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x;
    slopes[i] = dx !== 0 ? (points[i + 1].y - points[i].y) / dx : 0;
  }

  const tangents = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    const s0 = slopes[i - 1];
    const s1 = slopes[i];
    if (s0 === 0 || s1 === 0 || (s0 > 0) !== (s1 > 0)) {
      tangents[i] = 0;
    } else {
      tangents[i] = (2 * s0 * s1) / (s0 + s1);
    }
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const dx = p2.x - p1.x;
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    const cp1x = p1.x + dx / 3;
    const cp1y = Math.min(maxY, Math.max(minY, p1.y + (tangents[i] * dx) / 3));
    const cp2x = p2.x - dx / 3;
    const cp2y = Math.min(maxY, Math.max(minY, p2.y - (tangents[i + 1] * dx) / 3));
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}
