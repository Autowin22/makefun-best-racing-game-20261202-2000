// Main game loop and state machine for Meridian Rush

import { CONFIG } from './config.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { ParticleSystem } from './particles.js';
import { createCar, updateCar } from './physics.js';
import { updateAI } from './ai.js';
import { renderGame } from './render.js';
import { applyShotStaging } from './shots.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    
    this.particleSys = new ParticleSystem();
    this.state = 'title'; // title, countdown, racing, finished, paused
    this.countdownTimer = 0;
    this.countdownStep = 0;
    this.raceTime = 0;
    this.bestLap = null;
    this.currentLapStartTime = 0;

    this.playerCar = createCar(true, { ...CONFIG.COLORS.PLAYER, x: 1500, y: 1615 });
    this.rivals = CONFIG.COLORS.RIVALS.map((rc, idx) => {
      const gridSlot = idx + 1;
      const row = Math.floor(gridSlot / 2);
      const col = gridSlot % 2;
      const rx = 1500 + row * 80;
      const ry = col === 0 ? 1615 : 1685;
      const rival = createCar(false, { ...rc, x: rx, y: ry });
      rival.skillBonus = idx * 0.02; // slight skill variance
      return rival;
    });

    this.lastTime = performance.now();
  }

  init() {
    Input.init(this.canvas);
    AudioSys.init();

    // Apply screenshot staging if requested via URL
    applyShotStaging(this);

    requestAnimationFrame((t) => this.loop(t));
  }

  resetRace() {
    this.playerCar = createCar(true, { ...CONFIG.COLORS.PLAYER, x: 1500, y: 1615 });

    this.rivals = CONFIG.COLORS.RIVALS.map((rc, idx) => {
      const gridSlot = idx + 1;
      const row = Math.floor(gridSlot / 2);
      const col = gridSlot % 2;
      const rx = 1500 + row * 80;
      const ry = col === 0 ? 1615 : 1685;
      const rival = createCar(false, { ...rc, x: rx, y: ry });
      rival.skillBonus = idx * 0.02;
      return rival;
    });

    this.particleSys.clear();
    this.raceTime = 0;
    this.currentLapStartTime = 0;
    this.bestLap = null;
    this.state = 'countdown';
    this.countdownTimer = 0;
    this.countdownStep = 0;
    AudioSys.playBeep(false);
  }

  startCountdown() {
    this.state = 'countdown';
    this.countdownTimer = 0;
    this.countdownStep = 1; // First red light
    AudioSys.playBeep(false);
  }

  update(dt) {
    const triggers = Input.consumeFrameTriggers();

    if (triggers.m) {
      AudioSys.toggleMute();
    }

    if (this.state === 'title') {
      if (Input.enter || triggers.clicked) {
        AudioSys.startEngine();
        this.startCountdown();
      }
      return;
    }

    if (this.state === 'countdown') {
      this.countdownTimer += dt;
      if (this.countdownTimer >= 1.0) {
        this.countdownTimer = 0;
        this.countdownStep++;
        if (this.countdownStep <= 3) {
          AudioSys.playBeep(false);
        } else if (this.countdownStep === 4) {
          AudioSys.playBeep(true); // GO!
        } else {
          this.state = 'racing';
          this.currentLapStartTime = 0;
        }
      }
      return;
    }

    if (Input.p || triggers.p) {
      if (this.state === 'racing') {
        this.state = 'paused';
      } else if (this.state === 'paused') {
        this.state = 'racing';
      }
    }

    if (this.state === 'paused') return;

    if (this.state === 'finished') {
      if (triggers.r || triggers.clicked || Input.enter) {
        this.resetRace();
      }
      return;
    }

    if (triggers.r) {
      this.resetRace();
      return;
    }

    // Racing state update
    this.raceTime += dt;

    const allCars = [this.playerCar, ...this.rivals];

    // Update player
    updateCar(this.playerCar, Input, dt, allCars);
    AudioSys.updateEngine(this.playerCar.speed, CONFIG.CAR.MAX_SPEED);

    // Particle spawns for player
    if (Math.abs(this.playerCar.speed) > 50) {
      if (this.playerCar.offTrack) {
        this.particleSys.addDust(this.playerCar.x, this.playerCar.y);
      } else if (this.playerCar.isDrifting) {
        this.particleSys.addSmoke(this.playerCar.x, this.playerCar.y, this.playerCar.vx, this.playerCar.vy);
        this.particleSys.addSkidMark(this.playerCar.x, this.playerCar.y, this.playerCar.angle);
      }
    }

    // Update rivals
    for (const rival of this.rivals) {
      updateAI(rival, dt, allCars, this.raceTime);
      if (rival.offTrack && Math.abs(rival.speed) > 50) {
        this.particleSys.addDust(rival.x, rival.y);
      }
    }

    // Update particles
    this.particleSys.update(dt);

    // Calculate race positions based on lap and distance along track
    allCars.sort((a, b) => {
      if (b.lap !== a.lap) return b.lap - a.lap;
      return b.distanceAlongTrack - a.distanceAlongTrack;
    });

    allCars.forEach((c, idx) => {
      c.position = idx + 1;
    });

    // Check lap completion & Best lap tracking for player
    if (this.playerCar.lap >= CONFIG.LAP_COUNT && !this.playerCar.finished) {
      this.playerCar.finished = true;
      this.state = 'finished';
      AudioSys.playFanfare();
      this.particleSys.addConfetti(this.playerCar.x, this.playerCar.y);
    }

    // Track best lap
    const lapDuration = this.raceTime - this.currentLapStartTime;
    if (this.playerCar.lap > 0 && lapDuration > 5) {
      if (!this.bestLap || lapDuration < this.bestLap) {
        this.bestLap = lapDuration;
      }
    }
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    renderGame(this.ctx, {
      state: this.state,
      countdownStep: this.countdownStep,
      playerCar: this.playerCar,
      rivals: this.rivals,
      raceTime: this.raceTime,
      bestLap: this.bestLap,
      particleSys: this.particleSys
    });
  }

  loop(timestamp) {
    const dt = Math.min(0.1, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    this.update(dt);
    this.draw();

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.init();
});
