// Screenshot staging helper for automated capture
import { setSeed } from './random.js';
import { getSmoothTrackPoints, getTrackTangent } from './track.js';

export function applyShotStaging(gameState) {
  const urlParams = new URLSearchParams(window.location.search);
  const shotName = urlParams.get('shot');
  const seedParam = urlParams.get('seed');

  if (seedParam) {
    setSeed(parseInt(seedParam, 10) || 1337);
  }

  if (!shotName) return;

  const points = getSmoothTrackPoints();
  const n = points.length;

  switch (shotName) {
    case 'start': {
      gameState.state = 'countdown';
      gameState.countdownStep = 1; // 3 red lights on

      const p = points[0];
      const angle = getTrackTangent(0);
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const fx = Math.cos(angle);
      const fy = Math.sin(angle);

      // Player on start line
      gameState.playerCar.x = p.x;
      gameState.playerCar.y = p.y;
      gameState.playerCar.angle = angle;

      // 2-wide grid behind the line (behind = moving opposite to heading or +x), rows ~80 px apart, lateral offsets +/- 35 px
      gameState.rivals.forEach((r, idx) => {
        const row = Math.floor(idx / 2) + 1;
        const col = idx % 2;
        const lateral = col === 0 ? 35 : -35;
        const longitudinal = row * 80;
        r.x = p.x - fx * longitudinal + nx * lateral;
        r.y = p.y - fy * longitudinal + ny * lateral;
        r.angle = angle;
      });
      break;
    }

    case 'play': {
      gameState.state = 'racing';
      // S-curves centreline - player mid-pack (P3/6: 2 rivals ahead, 3 rivals behind)
      const idx = 80;
      const p = points[idx];
      const angle = getTrackTangent(idx);

      gameState.playerCar.x = p.x;
      gameState.playerCar.y = p.y;
      gameState.playerCar.angle = angle;
      gameState.playerCar.speed = 500;
      gameState.playerCar.distanceAlongTrack = idx;
      gameState.playerCar.lastClosestIdx = idx;
      gameState.playerCar.lap = 1;

      const offsets = [20, 40, -20, -40, -60];
      gameState.rivals.forEach((r, idxOffset) => {
        const offset = offsets[idxOffset];
        const rIdx = (idx + offset + n) % n;
        const rp = points[rIdx];
        const rAngle = getTrackTangent(rIdx);
        r.x = rp.x;
        r.y = rp.y;
        r.angle = rAngle;
        r.speed = 480;
        r.distanceAlongTrack = idx + offset;
        r.lastClosestIdx = rIdx;
        r.lap = 1;
      });
      break;
    }

    case 'drift': {
      gameState.state = 'racing';
      // Hairpin curve
      const idx = 160;
      const p = points[idx];
      const angle = getTrackTangent(idx);
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const fx = Math.cos(angle);
      const fy = Math.sin(angle);

      gameState.playerCar.x = p.x;
      gameState.playerCar.y = p.y;
      gameState.playerCar.angle = angle + 0.3;
      gameState.playerCar.speed = 450;
      gameState.playerCar.isDrifting = true;

      if (gameState.particleSys) {
        gameState.particleSys.addSmoke(p.x, p.y, -100, -100);
        gameState.particleSys.addSmoke(p.x - fx * 20 + nx * 15, p.y - fy * 20 + ny * 15, -100, -100);
        gameState.particleSys.addSmoke(p.x - fx * 20 - nx * 15, p.y - fy * 20 - ny * 15, -100, -100);

        const rearX = p.x - fx * 24;
        const rearY = p.y - fy * 24;
        gameState.particleSys.addSkidMark(rearX + nx * 16, rearY + ny * 16, angle + 0.3);
        gameState.particleSys.addSkidMark(rearX - nx * 16, rearY - ny * 16, angle + 0.3);
      }

      gameState.rivals.forEach((r, idxOffset) => {
        const rIdx = (idx - 15 - idxOffset * 15 + n) % n;
        const rp = points[rIdx];
        const rAngle = getTrackTangent(rIdx);
        const rNx = -Math.sin(rAngle);
        const rNy = Math.cos(rAngle);
        const lateral = (idxOffset % 2 === 0) ? -25 : 25;
        r.x = rp.x + rNx * lateral;
        r.y = rp.y + rNy * lateral;
        r.angle = rAngle;
        r.speed = 400;
      });
      break;
    }

    case 'finish': {
      gameState.state = 'finished';
      gameState.raceTime = 74.25;
      gameState.bestLap = 23.80;
      gameState.playerCar.lap = 3;
      gameState.playerCar.finished = true;
      gameState.playerCar.position = 1;

      const p = points[0];
      const angle = getTrackTangent(0);
      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const fx = Math.cos(angle);
      const fy = Math.sin(angle);

      gameState.playerCar.x = p.x;
      gameState.playerCar.y = p.y;
      gameState.playerCar.angle = angle;

      gameState.rivals.forEach((r, idx) => {
        r.lap = 3;
        r.finished = true;
        r.position = idx + 2;
        const longitudinal = (idx + 1) * 60;
        const lateral = (idx % 2 === 0) ? 30 : -30;
        r.x = p.x - fx * longitudinal + nx * lateral;
        r.y = p.y - fy * longitudinal + ny * lateral;
        r.angle = angle;
      });

      if (gameState.particleSys) {
        gameState.particleSys.addConfetti(p.x, p.y);
        gameState.particleSys.addConfetti(p.x - 50, p.y + 30);
      }
      break;
    }
  }
}
