// Meridian Loop track definition and geometry utilities
// Pure logic, no DOM access.

export const TRACK = {
  width: 140, // Track width in pixels
  
  // Define centreline waypoints for Meridian Loop (closed circuit)
  // Designed to fit in 3000 x 2000 world
  waypoints: [
    { x: 1500, y: 1650 }, // 0: Start / Finish straight (bottom, heading left)
    { x: 900,  y: 1650 }, // 1: Approach to Turn 1
    { x: 500,  y: 1550 }, // 2: Turn 1 sweep left
    { x: 350,  y: 1200 }, // 3: Up the left straight
    { x: 350,  y: 800  }, // 4: S-curves entry (left side)
    { x: 550,  y: 600  }, // 5: S-curves middle (chicane 1)
    { x: 450,  y: 400  }, // 6: S-curves middle (chicane 2)
    { x: 700,  y: 250  }, // 7: Top hairpin approach
    { x: 1100, y: 200  }, // 8: Hairpin curve top
    { x: 1500, y: 250  }, // 9: Hairpin exit (top right)
    { x: 1900, y: 400  }, // 10: Sweeping right curve
    { x: 2200, y: 650  }, // 11: Back straight descent
    { x: 2400, y: 1000 }, // 12: Fast right sweep
    { x: 2400, y: 1350 }, // 13: Final corner approach
    { x: 2100, y: 1600 }, // 14: Final sweeping corner back to straight
    { x: 1800, y: 1650 }  // 15: Re-joining start straight
  ],

  // Checkpoints / Sector gates (indices along track or distinct line segments)
  // Each checkpoint has {x, y, radius or line segment, index}
  checkpoints: [
    { x: 1500, y: 1650, index: 0, isStart: true },  // Start/Finish line
    { x: 400,  y: 1000, index: 1, isStart: false }, // Sector 1: Left straight
    { x: 800,  y: 220,  index: 2, isStart: false }, // Sector 2: Top hairpin
    { x: 2200, y: 800,  index: 3, isStart: false }  // Sector 3: Back straight
  ]
};

// Generate high-resolution smoothed centreline points for rendering and collision
let cachedSmoothPoints = null;
let cachedTotalLength = 0;
let cachedDistances = null;

export function getSmoothTrackPoints() {
  if (cachedSmoothPoints) return cachedSmoothPoints;

  const raw = TRACK.waypoints;
  const smooth = [];
  const stepsPerSegment = 20;

  for (let i = 0; i < raw.length; i++) {
    const p0 = raw[(i - 1 + raw.length) % raw.length];
    const p1 = raw[i];
    const p2 = raw[(i + 1) % raw.length];
    const p3 = raw[(i + 2) % raw.length];

    // Catmull-Rom spline interpolation
    for (let t = 0; t < stepsPerSegment; t++) {
      const u = t / stepsPerSegment;
      const tt = u * u;
      const ttt = tt * u;

      const q1 = -ttt + 2 * tt - u;
      const q2 = 3 * ttt - 5 * tt + 2;
      const q3 = -3 * ttt + 4 * tt + u;
      const q4 = ttt - tt;

      const x = 0.5 * (p0.x * q1 + p1.x * q2 + p2.x * q3 + p3.x * q4);
      const y = 0.5 * (p0.y * q1 + p1.y * q2 + p2.y * q3 + p3.y * q4);
      smooth.push({ x, y });
    }
  }

  cachedSmoothPoints = smooth;
  
  // Calculate distances
  cachedDistances = [0];
  cachedTotalLength = 0;
  for (let i = 0; i < smooth.length; i++) {
    const p1 = smooth[i];
    const p2 = smooth[(i + 1) % smooth.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const d = Math.hypot(dx, dy);
    cachedTotalLength += d;
    if (i < smooth.length - 1) {
      cachedDistances.push(cachedTotalLength);
    }
  }

  return smooth;
}

export function getTotalTrackLength() {
  getSmoothTrackPoints();
  return cachedTotalLength;
}

// Find closest point on track centreline to given (x, y)
export function getClosestTrackPoint(x, y) {
  const points = getSmoothTrackPoints();
  let minDistSq = Infinity;
  let closestIdx = 0;
  let closestPoint = points[0];

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const distSq = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (distSq < minDistSq) {
      minDistSq = distSq;
      closestIdx = i;
      closestPoint = p;
    }
  }

  return {
    point: closestPoint,
    distance: Math.sqrt(minDistSq),
    index: closestIdx,
    progress: closestIdx / points.length
  };
}

// Check if position (x, y) is off-track
// Returns { offTrack: boolean, distance: number, depth: number }
export function checkOffTrack(x, y) {
  const info = getClosestTrackPoint(x, y);
  const halfWidth = TRACK.width / 2;
  const dist = info.distance;
  
  if (dist > halfWidth) {
    return {
      offTrack: true,
      distance: dist,
      depth: dist - halfWidth
    };
  }
  return {
    offTrack: false,
    distance: dist,
    depth: 0
  };
}

// Get track tangent (heading direction) at smooth point index
export function getTrackTangent(index) {
  const points = getSmoothTrackPoints();
  const n = points.length;
  const p1 = points[(index - 1 + n) % n];
  const p2 = points[(index + 1) % n];
  const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  return angle;
}
