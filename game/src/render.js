// Canvas rendering engine for Meridian Rush

import { CONFIG } from './config.js';
import { TRACK, getSmoothTrackPoints } from './track.js';

export function renderGame(ctx, gameState) {
  const { width, height } = ctx.canvas;
  ctx.save();

  // 1. Screen-space background (Grass colour, never sky gradient)
  ctx.fillStyle = CONFIG.COLORS.GRASS;
  ctx.fillRect(0, 0, width, height);

  // Camera follow player car
  const player = gameState.playerCar;
  let camX = player.x;
  let camY = player.y;

  // Clamp camera to world bounds with slight lead in driving direction
  const leadX = Math.cos(player.angle) * 120;
  const leadY = Math.sin(player.angle) * 120;
  camX += leadX;
  camY += leadY;

  let targetCamX = width / 2 - camX;
  let targetCamY = height / 2 - camY;
  targetCamX = Math.min(0, Math.max(width - CONFIG.WORLD_WIDTH, targetCamX));
  targetCamY = Math.min(0, Math.max(height - CONFIG.WORLD_HEIGHT, targetCamY));

  ctx.save();
  ctx.translate(targetCamX, targetCamY);

  // 2. World Infield / Grass background
  ctx.fillStyle = CONFIG.COLORS.GRASS;
  ctx.fillRect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);

  // Draw some procedural scenery (trees & grandstands around track)
  drawScenery(ctx);

  // 3. Skid Marks
  if (gameState.particleSys && gameState.particleSys.skidMarks) {
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (const skid of gameState.particleSys.skidMarks) {
      ctx.strokeStyle = `rgba(10, 10, 10, ${skid.alpha * 0.6})`;
      ctx.beginPath();
      ctx.moveTo(skid.x - Math.cos(skid.angle) * 15, skid.y - Math.sin(skid.angle) * 15);
      ctx.lineTo(skid.x + Math.cos(skid.angle) * 15, skid.y + Math.sin(skid.angle) * 15);
      ctx.stroke();
    }
  }

  // 4. Track Asphalt, Runoff & Curbs
  drawTrack(ctx);

  // 5. Particles (Smoke, Dust, Confetti)
  if (gameState.particleSys) {
    for (const p of gameState.particleSys.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.type === 'smoke' || p.type === 'dust') {
        ctx.fillStyle = p.color + p.alpha + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size/2, -p.size/4, p.size, p.size/2);
      }
      ctx.restore();
    }
  }

  // 6. Cars (Rivals and Player)
  const allCars = [player, ...gameState.rivals];
  // Sort by Y for simple depth sorting
  allCars.sort((a, b) => a.y - b.y);

  for (const car of allCars) {
    drawCar(ctx, car);
  }

  ctx.restore(); // Restore camera translation

  // 7. HUD (Head-Up Display)
  renderHUD(ctx, gameState);

  // 8. Overlays (Countdown, Pause, Results, Title)
  renderOverlays(ctx, gameState);

  ctx.restore();
}

function drawTrack(ctx) {
  const points = getSmoothTrackPoints();
  const halfW = TRACK.width / 2;

  // Runoff area
  ctx.lineWidth = TRACK.width + 50;
  ctx.strokeStyle = CONFIG.COLORS.RUNOFF;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
  ctx.stroke();

  // Outer red-white curbs
  ctx.lineWidth = TRACK.width + 16;
  ctx.strokeStyle = CONFIG.COLORS.CURB_RED;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
  ctx.stroke();

  // Main Asphalt
  ctx.lineWidth = TRACK.width;
  ctx.strokeStyle = CONFIG.COLORS.ASPHALT;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
  ctx.stroke();

  // Centreline dashed line
  ctx.lineWidth = 4;
  ctx.setLineDash([20, 20]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]); // Reset line dash

  // Checkered Start / Finish Line
  const startP = points[0];
  const nextP = points[5];
  const angle = Math.atan2(nextP.y - startP.y, nextP.x - startP.x) + Math.PI / 2;
  
  ctx.save();
  ctx.translate(startP.x, startP.y);
  ctx.rotate(angle);
  const squares = 10;
  const sqWidth = TRACK.width / squares;
  for (let i = 0; i < squares; i++) {
    ctx.fillStyle = i % 2 === 0 ? CONFIG.COLORS.CHECKER_DARK : CONFIG.COLORS.CHECKER_LIGHT;
    ctx.fillRect(-TRACK.width/2 + i * sqWidth, -8, sqWidth, 16);
  }
  ctx.restore();
}

function drawScenery(ctx) {
  // Draw grandstands and trees around track bounds
  ctx.fillStyle = '#222920';
  const treePositions = [
    {x: 1500, y: 1900}, {x: 1200, y: 1900}, {x: 800, y: 1850},
    {x: 200, y: 1400}, {x: 200, y: 1000}, {x: 200, y: 600},
    {x: 900, y: 100}, {x: 1300, y: 100}, {x: 2100, y: 400},
    {x: 2600, y: 800}, {x: 2600, y: 1200}, {x: 2300, y: 1800}
  ];

  for (const t of treePositions) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a5a40';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222920';
  }
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  const w = CONFIG.CAR.WIDTH;
  const l = CONFIG.CAR.LENGTH;

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(-l/2 + 4, -w/2 + 4, l, w);

  // Wheels
  ctx.fillStyle = '#111111';
  ctx.fillRect(-l/3, -w/2 - 6, 18, 8);
  ctx.fillRect(l/4, -w/2 - 6, 18, 8);
  ctx.fillRect(-l/3, w/2 - 2, 18, 8);
  ctx.fillRect(l/4, w/2 - 2, 18, 8);

  // Body color & silhouette distinction
  const fallback = CONFIG.COLORS.RIVALS[0];
  const colors = car.isPlayer ? CONFIG.COLORS.PLAYER : {
    body: car.body || fallback.body,
    roof: car.roof || fallback.roof,
    spoiler: car.spoiler || fallback.spoiler,
    number: car.number || fallback.number,
    num: car.num !== undefined ? car.num : fallback.num
  };
  
  ctx.fillStyle = colors.body;
  ctx.beginPath();
  ctx.roundRect(-l/2, -w/2, l, w, 8);
  ctx.fill();

  // Cockpit / Roof
  ctx.fillStyle = colors.roof;
  ctx.beginPath();
  ctx.roundRect(-l/6, -w/3, l/2, (w/3)*2, 4);
  ctx.fill();

  // Windshield
  ctx.fillStyle = '#1d3557';
  ctx.fillRect(l/12, -w/3 + 2, l/6, w - 4);

  // Rear spoiler
  ctx.fillStyle = colors.spoiler;
  ctx.fillRect(-l/2 - 2, -w/2 - 2, 8, w + 4);

  // Roof number
  ctx.fillStyle = colors.number;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillText(colors.num || '#', 0, 0);
  ctx.restore();

  ctx.restore();
}

function renderHUD(ctx, gameState) {
  const player = gameState.playerCar;

  // Top-Left: Lap counter + Position
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(20, 20, 220, 90);
  ctx.strokeStyle = '#ff7b54';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 220, 90);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(3, player.lap + 1)} / ${CONFIG.LAP_COUNT}`, 35, 55);

  ctx.fillStyle = '#ff7b54';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`POS: P${player.position || 1} / 6`, 35, 90);

  // Top-Right: Speed (km/h) + Timer + Best Lap
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(ctx.canvas.width - 320, 20, 300, 110);
  ctx.strokeStyle = '#ff7b54';
  ctx.strokeRect(ctx.canvas.width - 320, 20, 300, 110);

  const speedKmh = Math.round(Math.abs(player.speed) * 0.6); // scale to realistic km/h
  ctx.fillStyle = '#e9c46a';
  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${speedKmh} km/h`, ctx.canvas.width - 40, 65);

  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.fillText(`TIME: ${formatTime(gameState.raceTime || 0)}`, ctx.canvas.width - 40, 95);
  ctx.fillText(`BEST: ${gameState.bestLap ? formatTime(gameState.bestLap) : '--.--'}`, ctx.canvas.width - 40, 118);

  // Bottom-Left: Control hints
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(20, ctx.canvas.height - 90, 340, 70);
  ctx.fillStyle = '#adb5bd';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('W/Up: Accel | S/Down: Brake/Rev', 35, ctx.canvas.height - 60);
  ctx.fillText('A/D/Left/Right: Steer | Space: Drift', 35, ctx.canvas.height - 35);

  // Bottom-Right: Minimap
  renderMinimap(ctx, gameState);
}

function renderMinimap(ctx, gameState) {
  const mapX = ctx.canvas.width - 240;
  const mapY = ctx.canvas.height - 240;
  const mapSize = 220;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(mapX, mapY, mapSize, mapSize);
  ctx.strokeStyle = '#ff7b54';
  ctx.lineWidth = 2;
  ctx.strokeRect(mapX, mapY, mapSize, mapSize);

  // Draw scaled track outline on minimap
  const points = getSmoothTrackPoints();
  ctx.strokeStyle = '#55555d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  const scale = (mapSize - 40) / CONFIG.WORLD_WIDTH;
  const offsetX = mapX + 20;
  const offsetY = mapY + 20;

  for (let i = 0; i < points.length; i++) {
    const px = offsetX + points[i].x * scale * (CONFIG.WORLD_WIDTH / CONFIG.WORLD_WIDTH);
    const py = offsetY + points[i].y * scale * (CONFIG.WORLD_HEIGHT / CONFIG.WORLD_HEIGHT);
    // Adjust scaling properly to fit 3000x2000 into mapSize
    const sx = mapX + 20 + (points[i].x / CONFIG.WORLD_WIDTH) * (mapSize - 40);
    const sy = mapY + 20 + (points[i].y / CONFIG.WORLD_HEIGHT) * (mapSize - 40);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.stroke();

  // Draw cars on minimap
  const allCars = [gameState.playerCar, ...gameState.rivals];
  for (const car of allCars) {
    const cx = mapX + 20 + (car.x / CONFIG.WORLD_WIDTH) * (mapSize - 40);
    const cy = mapY + 20 + (car.y / CONFIG.WORLD_HEIGHT) * (mapSize - 40);
    ctx.fillStyle = car.isPlayer ? '#e63946' : (car.body || CONFIG.COLORS.RIVALS[0].body || '#ffffff');
    ctx.beginPath();
    ctx.arc(cx, cy, car.isPlayer ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderOverlays(ctx, gameState) {
  const { width, height } = ctx.canvas;

  if (gameState.state === 'title') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#ff7b54';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MERIDIAN RUSH', width / 2, height / 2 - 80);

    ctx.fillStyle = '#edf2f4';
    ctx.font = '28px sans-serif';
    ctx.fillText('SUNSET GRAND PRIX', width / 2, height / 2 - 30);

    ctx.fillStyle = '#e9c46a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press ENTER or Click to Race', width / 2, height / 2 + 40);

    ctx.fillStyle = '#adb5bd';
    ctx.font = '16px sans-serif';
    ctx.fillText('Controls: W/S or Arrow Keys to Drive | Space for Drift | M to Mute', width / 2, height / 2 + 100);
  } else if (gameState.state === 'countdown') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, 0, width, height);

    // Draw 3 red countdown lights at top center
    const lightX = width / 2 - 90;
    const lightY = 120;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = gameState.countdownStep > i ? '#d90429' : '#333333';
      ctx.beginPath();
      ctx.arc(lightX + i * 90, lightY, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 80px sans-serif';
    ctx.textAlign = 'center';
    const text = gameState.countdownStep > 0 ? `${4 - gameState.countdownStep}` : 'GO!';
    ctx.fillText(text, width / 2, height / 2);
  } else if (gameState.state === 'paused') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', width / 2, height / 2 - 20);

    ctx.fillStyle = '#e9c46a';
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P to Resume', width / 2, height / 2 + 30);
  } else if (gameState.state === 'finished') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#ff7b54';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAND PRIX FINISHED', width / 2, height / 2 - 120);

    const player = gameState.playerCar;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(`YOUR PLACE: P${player.position || 1} / 6`, width / 2, height / 2 - 50);

    ctx.font = '24px sans-serif';
    ctx.fillText(`Total Time: ${formatTime(gameState.raceTime || 0)}`, width / 2, height / 2 + 10);
    ctx.fillText(`Best Lap: ${gameState.bestLap ? formatTime(gameState.bestLap) : '--.--'}`, width / 2, height / 2 + 50);

    ctx.fillStyle = '#e9c46a';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press R or Click to Race Again', width / 2, height / 2 + 120);
  }
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${ms < 10 ? '0' : ''}${ms}`;
}
