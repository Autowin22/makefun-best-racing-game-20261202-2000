// Rival AI driver logic
// Pure logic, no DOM access.

import { CONFIG } from './config.js';
import { getSmoothTrackPoints } from './track.js';
import { updateCheckpoints } from './physics.js';

export function updateAI(car, dt, allCars, raceProgress) {
  if (car.finished) return;

  const points = getSmoothTrackPoints();
  const totalPoints = points.length;

  // Target lookahead distance along track based on speed
  const targetIndex = (Math.floor(car.distanceAlongTrack) + 15) % totalPoints;
  const targetPoint = points[targetIndex % totalPoints];

  // Calculate desired heading towards target point
  const dx = targetPoint.x - car.x;
  const dy = targetPoint.y - car.y;
  const targetAngle = Math.atan2(dy, dx);

  // Steer towards target angle smoothly
  let angleDiff = targetAngle - car.angle;
  // Normalize angle diff to [-PI, PI]
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

  const steerInput = Math.max(-1, Math.min(1, angleDiff * 3.0));

  // Throttle / Braking logic for AI
  let throttleInput = 0.85; // Default cruising throttle

  // Slow down if heading difference is large (sharp corner)
  if (Math.abs(angleDiff) > 0.6) {
    throttleInput = 0.4;
  } else if (Math.abs(angleDiff) > 1.0) {
    throttleInput = -0.2; // Brake
  }

  // Rubber-banding: adjust max speed slightly based on distance to player if needed
  let targetMaxSpeed = CONFIG.CAR.MAX_SPEED * (0.82 + (car.skillBonus || 0.1));

  if (car.speed < targetMaxSpeed && throttleInput > 0) {
    car.speed += CONFIG.CAR.ACCEL * throttleInput * dt;
  } else if (throttleInput < 0) {
    car.speed = Math.max(0, car.speed - CONFIG.CAR.BRAKE * dt);
  } else {
    car.speed = Math.max(0, car.speed - CONFIG.CAR.FRICTION * 0.5 * dt);
  }

  car.speed = Math.min(targetMaxSpeed, car.speed);

  // Steering application
  if (Math.abs(car.speed) > 5) {
    const steerFactor = steerInput * CONFIG.CAR.STEER_SPEED * dt * 1.2;
    car.angle += steerFactor;
  }

  // Velocity update
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const targetVx = forwardX * car.speed;
  const targetVy = forwardY * car.speed;

  car.vx += (targetVx - car.vx) * Math.min(1.0, 0.85 * dt * 10);
  car.vy += (targetVy - car.vy) * Math.min(1.0, 0.85 * dt * 10);

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  updateCheckpoints(car);
}
