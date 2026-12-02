// Car physics, collision detection, and lap/checkpoint management
// Pure logic, no DOM access.

import { CONFIG } from './config.js';
import { checkOffTrack, getSmoothTrackPoints, getClosestTrackPoint, getTrackTangent } from './track.js';

export function createCar(isPlayer = false, configOverride = {}) {
  const x = configOverride.x !== undefined ? configOverride.x : 1500;
  const y = configOverride.y !== undefined ? configOverride.y : 1650;
  const closest = getClosestTrackPoint(x, y);
  const angle = getTrackTangent(closest.index);

  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: angle,
    speed: 0,
    angularVelocity: 0,
    driftTimer: 0,
    isDrifting: false,
    offTrack: false,
    lap: 0,
    checkpointIndex: 0,
    nextCheckpoint: 1,
    finished: false,
    finishTime: 0,
    position: 1, // 1st to 6th
    distanceAlongTrack: 0,
    isPlayer: isPlayer,
    ...configOverride,
    angle: configOverride.angle !== undefined ? configOverride.angle : angle
  };
}

export function updateCar(car, input, dt, allCars) {
  if (car.finished) return;

  const smoothPoints = getSmoothTrackPoints();
  const totalPoints = smoothPoints.length;

  // Input handling
  let throttle = 0; // -1 to 1
  let steering = 0; // -1 to 1
  let handbrake = false;

  if (car.isPlayer && input) {
    if (input.up) throttle += 1;
    if (input.down) throttle -= 1;
    if (input.left) steering -= 1;
    if (input.right) steering += 1;
    handbrake = input.space;
  }

  // Off-track check
  const trackCheck = checkOffTrack(car.x, car.y);
  car.offTrack = trackCheck.offTrack;

  // Effective grip and max speed based on track condition
  let maxSpeed = CONFIG.CAR.MAX_SPEED;
  let grip = CONFIG.CAR.GRIP_ASPHALT;
  let accelRate = CONFIG.CAR.ACCEL;
  let brakeRate = CONFIG.CAR.BRAKE;
  let friction = CONFIG.CAR.FRICTION;

  if (car.offTrack) {
    maxSpeed = CONFIG.CAR.OFFTRACK_MAX_SPEED;
    grip = 0.35;
    friction = CONFIG.CAR.OFFTRACK_DRAG;
  }

  if (handbrake && car.speed > 100) {
    car.isDrifting = true;
    grip = CONFIG.CAR.GRIP_DRIFT;
  } else {
    car.isDrifting = false;
  }

  // Acceleration / Braking
  if (throttle > 0) {
    car.speed += accelRate * throttle * dt;
  } else if (throttle < 0) {
    if (car.speed > 10) {
      car.speed -= brakeRate * dt; // Braking
    } else {
      car.speed -= CONFIG.CAR.REVERSE_SPEED * 0.5 * dt; // Reverse
    }
  } else {
    // Natural friction drag
    if (car.speed > 0) {
      car.speed = Math.max(0, car.speed - friction * dt);
    } else if (car.speed < 0) {
      car.speed = Math.min(0, car.speed + friction * dt);
    }
  }

  // Clamp speed
  car.speed = Math.max(-CONFIG.CAR.REVERSE_SPEED, Math.min(maxSpeed, car.speed));

  // Steering (effective only when moving or reversing)
  if (Math.abs(car.speed) > 5) {
    const speedFactor = Math.min(1.0, Math.abs(car.speed) / 300);
    const steerFactor = steering * CONFIG.CAR.STEER_SPEED * speedFactor * (car.speed < 0 ? -1 : 1) * dt;
    car.angle += steerFactor;
  }

  // Velocity decomposition & grip (arcade drift model)
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);

  const targetVx = forwardX * car.speed;
  const targetVy = forwardY * car.speed;

  // Interpolate actual velocity towards target velocity based on grip
  car.vx += (targetVx - car.vx) * Math.min(1.0, grip * dt * 10);
  car.vy += (targetVy - car.vy) * Math.min(1.0, grip * dt * 10);

  // Update position
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Car-to-car collisions (soft bounce)
  if (allCars) {
    for (const other of allCars) {
      if (other === car) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const dist = Math.hypot(dx, dy);
      const minDist = CONFIG.CAR.WIDTH * 1.2;

      if (dist < minDist && dist > 0.001) {
        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;

        // Separate cars
        car.x -= nx * overlap * 0.5;
        car.y -= ny * overlap * 0.5;
        other.x += nx * overlap * 0.5;
        other.y += ny * overlap * 0.5;

        // Elastic momentum exchange / velocity dampening
        const relVx = car.vx - other.vx;
        const relVy = car.vy - other.vy;
        const normalVel = relVx * nx + relVy * ny;

        if (normalVel < 0) {
          const impulse = -(1.0 + 0.3) * normalVel * 0.5;
          car.vx += nx * impulse;
          car.vy += ny * impulse;
          other.vx -= nx * impulse;
          other.vy -= ny * impulse;

          car.speed *= 0.92;
          other.speed *= 0.92;
        }
      }
    }
  }

  // Checkpoint & Lap progression logic (Anti-cut)
  updateCheckpoints(car);
}

export function updateCheckpoints(car) {
  const points = getSmoothTrackPoints();
  const totalPoints = points.length;

  // Find closest point index
  let minDistSq = Infinity;
  let closestIdx = 0;
  for (let i = 0; i < totalPoints; i += 2) { // Sample every 2nd point for speed
    const p = points[i];
    const dSq = (p.x - car.x) * (p.x - car.x) + (p.y - car.y) * (p.y - car.y);
    if (dSq < minDistSq) {
      minDistSq = dSq;
      closestIdx = i;
    }
  }

  const progressRatio = closestIdx / totalPoints;

  if (car.checkpointIndex === undefined) {
    car.checkpointIndex = 0;
    car.nextCheckpoint = 1;
  }

  // Sequential gate machine:
  // Gate 0: Start/Finish (~0.0 / 1.0)
  // Gate 1: ~0.25
  // Gate 2: ~0.50
  // Gate 3: ~0.75

  if (car.checkpointIndex === 0) {
    if (progressRatio >= 0.15 && progressRatio < 0.38) {
      car.checkpointIndex = 1;
      car.nextCheckpoint = 2;
    }
  } else if (car.checkpointIndex === 1) {
    if (progressRatio >= 0.40 && progressRatio < 0.63) {
      car.checkpointIndex = 2;
      car.nextCheckpoint = 3;
    }
  } else if (car.checkpointIndex === 2) {
    if (progressRatio >= 0.65 && progressRatio < 0.88) {
      car.checkpointIndex = 3;
      car.nextCheckpoint = 0;
    }
  } else if (car.checkpointIndex === 3) {
    if (progressRatio < 0.15 || progressRatio > 0.85) {
      car.lap++;
      car.checkpointIndex = 0;
      car.nextCheckpoint = 1;
    }
  }

  // Cumulative distance along track for sorting positions
  if (car.lastClosestIdx !== undefined) {
    let diff = closestIdx - car.lastClosestIdx;
    if (diff < -totalPoints / 2) diff += totalPoints; // wrapped forward
    if (diff > totalPoints / 2) diff -= totalPoints; // wrapped backward
    car.distanceAlongTrack += diff;
  } else {
    car.distanceAlongTrack = closestIdx;
  }
  car.lastClosestIdx = closestIdx;
}
